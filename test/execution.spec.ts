import { describe, it, expect } from 'vitest';
import { BacktestEngine } from '../src/backtest/engine';
import type { Candle } from '../src/types';
import fs from 'fs';
import path from 'path';

function writeCandles(dir:string, symbol:string, candles:Candle[]) {
	if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive:true });
	fs.writeFileSync(path.join(dir, `${symbol}.json`), JSON.stringify(candles));
}

function genFlat(len:number, price=100): Candle[] {
	const arr: Candle[] = []; for (let i=0;i<len;i++) arr.push({ time:i, open:price, high:price, low:price, close:price, volume:0 }); return arr;
}

describe('Backtest execution', () => {
	it('applies fees on rebalance', () => {
		const dir = path.join(process.cwd(), 'tmpdata');
		writeCandles(dir, 'BTCUSDT', genFlat(400));
		writeCandles(dir, 'ETHUSDT', genFlat(400));
		const eng = new BacktestEngine(dir, ['BTCUSDT','ETHUSDT'], { initialCapital: 100000, feeRate: 0.01, slippageRate: 0 });
		const res = eng.run('2021-01-01','2022-01-01');
		expect((res.trades?.length ?? 0)).toBeGreaterThan(0);
		// after rebalancing with 1% fee, final equity should be below initial
		expect(res.equityCurve[res.equityCurve.length-1].value).toBeLessThan(100000);
	});
});
