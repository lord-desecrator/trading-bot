import { RestClientV5 } from 'bybit-api';

export interface BybitConnectorOptions {
	apiKey?: string;
	apiSecret?: string;
	testnet?: boolean;
	accountType?: 'UNIFIED' | 'CONTRACT' | 'SPOT';
}

export class BybitConnector {
	private client: RestClientV5;

	constructor(opts: BybitConnectorOptions = {}) {
		this.client = new RestClientV5({
			key: opts.apiKey,
			secret: opts.apiSecret,
			testnet: !!opts.testnet,
			// unified account is default for linear futures
		});
	}

	async getKlines(symbol: string, interval: 'D' | '60' | '240', start?: number, end?: number) {
		const params: any = { category: 'linear', symbol, interval, limit: 1000 };
		if (typeof start === 'number') params.start = start;
		if (typeof end === 'number') params.end = end;
		const res = await this.client.getKline(params);
		return res.result?.list ?? [];
	}
}
