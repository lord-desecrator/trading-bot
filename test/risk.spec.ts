import { describe, it, expect } from 'vitest';
import { RiskManager } from '../src/risk/manager';

describe('RiskManager', () => {
	it('caps leverage and concentration', () => {
		const rm = new RiskManager({ maxLeverage: 1, maxConcentration: 0.3 });
		const raw = new Map<string, number>([['A', 1], ['B', 1], ['C', 1]]);
		const out = rm.applyLimits(raw);
		let totalAbs = 0; for (const v of out.values()) totalAbs += Math.abs(v);
		expect(totalAbs).toBeLessThanOrEqual(1.00001);
		for (const v of out.values()) expect(Math.abs(v)).toBeLessThanOrEqual(0.30001);
	});
});
