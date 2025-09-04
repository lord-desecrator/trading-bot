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

export interface Trade {
	symbol: string;
	date: string;
	notional: number;
	side: 'buy' | 'sell';
	cost: number;
}

export interface PerformanceMetrics {
	sharpeRatio: number;
	maxDrawdown: number;
	totalReturn: number;
	annualizedReturn: number;
	volatility: number;
}

export interface BacktestResults {
	equityCurve: EquityPoint[];
	benchmarkCurve?: EquityPoint[];
	trades?: Trade[];
	performance?: PerformanceMetrics;
}
