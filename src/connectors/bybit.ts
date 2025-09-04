import { RestClientV5 } from 'bybit-api';

export interface BybitConnectorOptions {
	apiKey: string;
	apiSecret: string;
	testnet?: boolean;
	accountType?: 'UNIFIED' | 'CONTRACT' | 'SPOT';
}

export class BybitConnector {
	private client: RestClientV5;

	constructor(opts: BybitConnectorOptions) {
		this.client = new RestClientV5({
			key: opts.apiKey,
			secret: opts.apiSecret,
			testnet: !!opts.testnet,
			// unified account is default for linear futures
		});
	}

	async getKlines(symbol: string, interval: 'D' | '60' | '240', start?: number, end?: number) {
		const res = await this.client.getKline({
			category: 'linear',
			symbol,
			interval,
			start,
			end,
			limit: 1000,
		});
		return res.result?.list ?? [];
	}
}
