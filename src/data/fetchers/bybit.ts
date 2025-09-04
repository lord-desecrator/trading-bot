import dayjs from 'dayjs';
import { BybitConnector } from '../../connectors/bybit';
import { bybitKlinesToCandles } from '../processors/candles';
import type { Candle } from '../../types';

export class BybitDataFetcher {
	private bybit: BybitConnector;
	constructor(testnet = false) {
		this.bybit = new BybitConnector({ testnet });
	}

	// Fetch all daily klines between two timestamps (ms) with pagination
	async fetchDailyCandles(symbol: string, startMs: number, endMs: number): Promise<Candle[]> {
		let cursor = startMs;
		const all: Candle[] = [];
		while (cursor < endMs) {
			const res = await this.bybit.getKlines(symbol, 'D', cursor, endMs);
			const candles = bybitKlinesToCandles(res);
			if (candles.length === 0) break;
			for (const c of candles) {
				if (c.time >= startMs && c.time <= endMs) all.push(c);
			}
			const last = candles[candles.length - 1];
			const next = last ? last.time + 1 : cursor + 24 * 60 * 60 * 1000;
			if (next <= cursor) break;
			cursor = next;
			await new Promise((r) => setTimeout(r, 200));
		}
		return all;
	}

	async fetchSince2021(symbol: string): Promise<Candle[]> {
		const start = dayjs('2021-01-01').valueOf();
		const end = dayjs().valueOf();
		return this.fetchDailyCandles(symbol, start, end);
	}
}
