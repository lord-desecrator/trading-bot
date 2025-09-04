import type { Candle } from '../../types';

// Bybit V5 kline list format: [ start, open, high, low, close, volume, turnover ] strings
export function bybitKlinesToCandles(list: any[]): Candle[] {
	return list
		.map((row: any) => {
			const [start, open, high, low, close, volume] = row;
			return {
				time: Number(start),
				open: Number(open),
				high: Number(high),
				low: Number(low),
				close: Number(close),
				volume: Number(volume),
			} as Candle;
		})
		.sort((a: Candle, b: Candle) => a.time - b.time);
}
