import fs from 'fs';
import path from 'path';
import type { Candle } from '../../types';

export class FileStorage {
	constructor(private baseDir: string) {}

	ensureDir(): void {
		if (!fs.existsSync(this.baseDir)) fs.mkdirSync(this.baseDir, { recursive: true });
	}

	writeCandles(symbol: string, candles: Candle[]): void {
		this.ensureDir();
		const file = path.join(this.baseDir, `${symbol}.json`);
		fs.writeFileSync(file, JSON.stringify(candles, null, 2));
	}

	readCandles(symbol: string): Candle[] {
		const file = path.join(this.baseDir, `${symbol}.json`);
		if (!fs.existsSync(file)) return [];
		return JSON.parse(fs.readFileSync(file, 'utf8')) as Candle[];
	}
}
