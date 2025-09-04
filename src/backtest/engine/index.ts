import dayjs from 'dayjs';
import fs from 'fs';
import path from 'path';
import type { Candle, BacktestResults, Trade } from '../../types';
import { TSMOMStrategy } from '../../strategies/tsmom';
import { RiskManager } from '../../risk/manager';
import { calculatePerformance } from '../../utils/performance';

export class BacktestEngine {
	constructor(private dataDir: string, private symbols: string[], private opts: { initialCapital?: number; feeRate?: number; slippageRate?: number; maxLeverage?: number; maxConcentration?: number } = {}) {}

	loadCandles(symbol: string): Candle[] {
		const file = path.join(this.dataDir, `${symbol}.json`);
		if (!fs.existsSync(file)) return [];
		return JSON.parse(fs.readFileSync(file, 'utf8')) as Candle[];
	}

	run(startISO: string, endISO: string): BacktestResults {
		const start = dayjs(startISO);
		const end = dayjs(endISO);
		const strategy = new TSMOMStrategy();
		const feeRate = this.opts.feeRate ?? 0.001; // 10 bps
		const slippageRate = this.opts.slippageRate ?? 0.0005; // 5 bps
		const maxLev = this.opts.maxLeverage ?? 3;
		const maxConc = this.opts.maxConcentration ?? 0.3;
		const risk = new RiskManager({ maxLeverage: maxLev, maxConcentration: maxConc });
		let equity = this.opts.initialCapital ?? 1_000_000;
		const equityCurve: BacktestResults['equityCurve'] = [];
		let weights = new Map<string, number>();
		let trades: Trade[] = [];
		const candlesBySymbol = new Map<string, Candle[]>();
		this.symbols.forEach((s) => candlesBySymbol.set(s, this.loadCandles(s)));
		const btcCandles = candlesBySymbol.get('BTCUSDT') || [];
		let btcEquity = equity;
		const benchmarkCurve: BacktestResults['equityCurve'] = [];

		for (let d = start; d.isBefore(end); d = d.add(1, 'day')) {
			// PnL from existing weights
			let dailyRet = 0;
			for (const s of this.symbols) {
				const candles = (candlesBySymbol.get(s) || []).filter(c => dayjs(c.time).isBefore(d.add(1,'day')));
				if (candles.length < 2) continue;
				const last = candles[candles.length - 1];
				const prev = candles[candles.length - 2];
				const r = prev.close > 0 ? (last.close - prev.close) / prev.close : 0;
				const w = weights.get(s) || 0;
				dailyRet += w * r;
			}
			equity *= 1 + dailyRet;
			equityCurve.push({ date: d.format('YYYY-MM-DD'), value: equity, return: dailyRet });

			// benchmark BTC buy & hold
			const btcUntil = btcCandles.filter(c => dayjs(c.time).isBefore(d.add(1,'day')));
			if (btcUntil.length >= 2) {
				const l = btcUntil[btcUntil.length-1];
				const p = btcUntil[btcUntil.length-2];
				const rb = p.close > 0 ? (l.close - p.close) / p.close : 0;
				btcEquity *= 1 + rb;
				benchmarkCurve.push({ date: d.format('YYYY-MM-DD'), value: btcEquity, return: rb });
			}

			// monthly rebalance at month start
			const isMonthStart = d.date() === 1;
			if (isMonthStart) {
				const raw = new Map<string, number>();
				for (const s of this.symbols) {
					const candles = (candlesBySymbol.get(s) || []).filter(c => dayjs(c.time).isBefore(d.add(1,'day')));
					if (candles.length < 300) { raw.set(s, 0); continue; }
					const { position } = strategy.calculateSignal(candles);
					raw.set(s, position);
				}
				// normalize to sum abs = 1
				let sumAbs = 0; for (const v of raw.values()) sumAbs += Math.abs(v);
				const norm = new Map<string, number>();
				for (const [k,v] of raw.entries()) norm.set(k, sumAbs > 0 ? v / sumAbs : 0);
				const target = risk.applyLimits(norm);

				// compute trades and deduct fees/slippage
				for (const s of this.symbols) {
					const cur = weights.get(s) || 0;
					const tgt = target.get(s) || 0;
					const dw = tgt - cur;
					if (Math.abs(dw) < 1e-9) continue;
					const notional = Math.abs(dw) * equity;
					const cost = notional * (feeRate + slippageRate);
					if (cost > 0) {
						equity -= cost;
						trades.push({ symbol: s, date: d.format('YYYY-MM-DD'), notional, side: dw > 0 ? 'buy' : 'sell', cost });
					}
				}
				weights = target;
			}
		}
		const performance = calculatePerformance(equityCurve);
		return { equityCurve, benchmarkCurve, trades, performance };
	}
}

if (require.main === module) {
	const symbols = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'XRPUSDT', 'ADAUSDT', 'DOGEUSDT', 'SOLUSDT', 'TRXUSDT', 'DOTUSDT', 'LINKUSDT'];
	const dataDir = process.env.DATA_DIR || './data';
	const engine = new BacktestEngine(dataDir, symbols);
	const res = engine.run('2021-01-01', dayjs().format('YYYY-MM-DD'));
	console.log('Equity points:', res.equityCurve.length);
	console.log('Final equity:', res.equityCurve[res.equityCurve.length-1]?.value);
}
