export interface Candle {
	time: number;
	open: number;
	high: number;
	low: number;
	close: number;
	volume: number;
}

export interface Instrument {
	symbol: string;
}

export interface EquityPoint {
	date: string;
	value: number;
	return: number;
}

export interface BacktestResults {
	equityCurve: EquityPoint[];
}
