import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { FileStorage } from '../data/storage/fs';
import { BybitDataFetcher } from '../data/fetchers/bybit';

const symbols = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'XRPUSDT', 'ADAUSDT', 'DOGEUSDT', 'SOLUSDT', 'TRXUSDT', 'DOTUSDT', 'LINKUSDT'];

async function run() {
	const dataDir = process.env.DATA_DIR || path.resolve(process.cwd(), 'data');
	if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
	const storage = new FileStorage(dataDir);
	const fetcher = new BybitDataFetcher((process.env.BYBIT_TESTNET || 'false') === 'true');

	for (const s of symbols) {
		console.log(`Fetching ${s}...`);
		const candles = await fetcher.fetchSince2021(s);
		console.log(`${s}: got ${candles.length} candles`);
		storage.writeCandles(s, candles);
	}
}

if (require.main === module) {
	run().catch((e) => {
		console.error(e);
		process.exit(1);
	});
}
