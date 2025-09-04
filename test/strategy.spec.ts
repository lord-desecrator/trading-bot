import { describe, it, expect } from 'vitest';
import { TSMOMStrategy } from '../src/strategies/tsmom';
import type { Candle } from '../src/types';

function genTrend(len:number, start=100, drift=0.001): Candle[] {
	const arr: Candle[] = [];
	let p = start;
	for (let i=0;i<len;i++) { const prev=p; p = prev*(1+drift); arr.push({ time:i, open:prev, high:Math.max(prev,p), low:Math.min(prev,p), close:p, volume:1 }); }
	return arr;
}

describe('TSMOMStrategy', () => {
	it('generates positive signal in uptrend', () => {
		const strat = new TSMOMStrategy();
		const candles = genTrend(400, 100, 0.002);
		const { signal, position } = strat.calculateSignal(candles);
		expect(signal).toBe(1);
		expect(position).toBeGreaterThan(0);
	});
});
