import { Candle } from '../../types';
import { VolatilityEstimator } from '../../utils/math/volatility';

export class TSMOMStrategy {
	private lookbackMonths = 12; // months
	private targetVolatility = 0.4; // annualized
	private volatilityEstimator = new VolatilityEstimator();

	public calculateSignal(candles: Candle[]) {
		const dailyReturns = this.getDailyReturns(candles);
		const needed = this.lookbackMonths * 21;
		const pastReturns = dailyReturns.slice(-needed);
		if (pastReturns.length < needed) return { position: 0, signal: 0, volatility: 0 };

		const cumulative = pastReturns.reduce((acc, r) => acc * (1 + r), 1) - 1;
		const recent = dailyReturns.slice(-60);
		const volatility = recent.length ? this.volatilityEstimator.calculateVolatility(recent) : 0;
		const signal = Math.sign(cumulative);
		const position = volatility > 0 ? signal * (this.targetVolatility / volatility) : 0;
		return { position, signal, volatility };
	}

	private getDailyReturns(candles: Candle[]): number[] {
		const returns: number[] = [];
		for (let i = 1; i < candles.length; i++) {
			const prev = candles[i - 1].close;
			const curr = candles[i].close;
			if (prev > 0) returns.push((curr - prev) / prev);
		}
		return returns;
	}
}
