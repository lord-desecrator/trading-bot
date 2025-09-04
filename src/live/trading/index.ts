import 'dotenv/config';
import { BybitConnector } from '../../connectors/bybit';

async function main() {
	const apiKey = process.env.BYBIT_API_KEY || '';
	const apiSecret = process.env.BYBIT_API_SECRET || '';
	const testnet = (process.env.BYBIT_TESTNET || 'false') === 'true';
	if (!apiKey || !apiSecret) {
		console.log('Missing BYBIT_API_KEY/BYBIT_API_SECRET');
		return;
	}
	const bybit = new BybitConnector({ apiKey, apiSecret, testnet });
	const klines = await bybit.getKlines('BTCUSDT', 'D');
	console.log('Fetched klines:', klines.length);
}

if (require.main === module) {
	main().catch(console.error);
}
