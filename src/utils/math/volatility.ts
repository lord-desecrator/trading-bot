export class VolatilityEstimator {
	private centerOfMass = 60;
	private delta = this.centerOfMass / (1 + this.centerOfMass);

	calculateVolatility(returns: number[]): number {
		if (returns.length === 0) return 0;
		let weightedVariance = 0;
		let sumWeights = 0;
		const mean = this.ewma(returns);
		for (let i = 0; i < returns.length; i++) {
			const weight = (1 - this.delta) * Math.pow(this.delta, i);
			const deviation = returns[returns.length - 1 - i] - mean;
			weightedVariance += weight * deviation * deviation;
			sumWeights += weight;
		}
		return Math.sqrt((weightedVariance / sumWeights) * 261);
	}

	private ewma(returns: number[]): number {
		let weightedSum = 0;
		let sumWeights = 0;
		for (let i = 0; i < returns.length; i++) {
			const weight = (1 - this.delta) * Math.pow(this.delta, i);
			weightedSum += weight * returns[returns.length - 1 - i];
			sumWeights += weight;
		}
		return sumWeights === 0 ? 0 : weightedSum / sumWeights;
	}
}
