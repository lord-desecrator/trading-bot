import dayjs from 'dayjs';
import fs from 'fs';
import path from 'path';
import { Candle, BacktestResults } from '../../types';
import { TSMOMStrategy } from '../../strategies/tsmom';

export class BacktestEngine {
	constructor(private dataDir: string, private symbols: string[]) {}

	loadCandles(symbol: string): Candle[] {
		const file = path.join(this.dataDir, `${symbol}.json`);
		if (!fs.existsSync(file)) return [];
		return JSON.parse(fs.readFileSync(file, 'utf8')) as Candle[];
	}

	run(startISO: string, endISO: string): BacktestResults {
		const start = dayjs(startISO);
		const end = dayjs(endISO);
		const strategy = new TSMOMStrategy();
		let equity = 1_000_000;
		const equityCurve: BacktestResults['equityCurve'] = [];
		const candlesBySymbol = new Map<string, Candle[]>();
		this.symbols.forEach((s) => candlesBySymbol.set(s, this.loadCandles(s)));

		for (let d = start; d.isBefore(end); d = d.add(1, 'day')) {
			let dailyRet = 0;
			for (const s of this.symbols) {
				const candles = (candlesBySymbol.get(s) || []).filter(c => dayjs(c.time).isBefore(d.add(1,'day')));
				if (candles.length < 300) continue;
				const { position } = strategy.calculateSignal(candles);
				const last = candles[candles.length - 1];
				const prev = candles[candles.length - 2];
				const r = prev.close > 0 ? (last.close - prev.close) / prev.close : 0;
				dailyRet += position * r;
			}
			equity *= 1 + dailyRet;
			equityCurve.push({ date: d.format('YYYY-MM-DD'), value: equity, return: dailyRet });
		}
		return { equityCurve };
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
