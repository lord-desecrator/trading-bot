import type { EquityPoint, PerformanceMetrics } from '../types';

export function calculatePerformance(equity: EquityPoint[]): PerformanceMetrics {
	if (equity.length < 2) return { sharpeRatio: 0, maxDrawdown: 0, totalReturn: 0, annualizedReturn: 0, volatility: 0 };
	const returns = equity.map(p => p.return);
	const mean = avg(returns);
	const stdev = std(returns);
	const sharpe = stdev === 0 ? 0 : (mean * 261) / (stdev * Math.sqrt(261));
	const totalReturn = (equity[equity.length-1].value / equity[0].value) - 1;
	const years = Math.max(1/261, (equity.length)/261);
	const annualizedReturn = Math.pow(1 + totalReturn, 1/years) - 1;
	const volatility = stdev * Math.sqrt(261);
	const maxDrawdown = calcMaxDrawdown(equity.map(p=>p.value));
	return { sharpeRatio: sharpe, maxDrawdown, totalReturn, annualizedReturn, volatility };
}

function avg(arr: number[]): number { return arr.reduce((a,b)=>a+b,0)/arr.length; }
function std(arr: number[]): number { const m=avg(arr); return Math.sqrt(arr.reduce((s,x)=>s+(x-m)*(x-m),0)/arr.length); }
function calcMaxDrawdown(values: number[]): number {
	let peak = values[0];
	let maxDd = 0;
	for (const v of values) {
		if (v > peak) peak = v;
		const dd = peak > 0 ? (peak - v) / peak : 0;
		if (dd > maxDd) maxDd = dd;
	}
	return maxDd;
}
