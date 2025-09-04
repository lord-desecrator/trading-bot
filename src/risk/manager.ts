export interface RiskConfig {
	maxLeverage: number; // e.g., 3
	maxConcentration: number; // e.g., 0.3 per asset
}

export class RiskManager {
	constructor(private config: RiskConfig) {}

	applyLimits(rawWeights: Map<string, number>): Map<string, number> {
		// scale to leverage and clip concentration
		let totalAbs = 0;
		for (const v of rawWeights.values()) totalAbs += Math.abs(v);
		const scaled = new Map<string, number>();
		const scale = totalAbs > this.config.maxLeverage && totalAbs > 0 ? this.config.maxLeverage / totalAbs : 1;
		for (const [k, v] of rawWeights.entries()) {
			let w = v * scale;
			const cap = this.config.maxConcentration * Math.sign(w);
			if (Math.abs(w) > this.config.maxConcentration) w = cap;
			scaled.set(k, w);
		}
		// renormalize to not exceed max leverage
		let totalAbs2 = 0;
		for (const v of scaled.values()) totalAbs2 += Math.abs(v);
		const scale2 = totalAbs2 > this.config.maxLeverage && totalAbs2 > 0 ? this.config.maxLeverage / totalAbs2 : 1;
		if (scale2 !== 1) {
			for (const [k, v] of scaled.entries()) scaled.set(k, v * scale2);
		}
		return scaled;
	}
}
