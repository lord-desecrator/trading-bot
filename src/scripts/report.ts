import fs from 'fs';
import path from 'path';
import { BacktestEngine } from '../backtest/engine';
import dayjs from 'dayjs';

function generateHtml(data: any): string {
	return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"/><title>Backtest Report</title>
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
<style>body{font-family:ui-sans-serif,system-ui,Arial;padding:20px;} canvas{max-width:100%;}</style></head>
<body>
<h2>Equity Curve vs BTC</h2>
<canvas id="equity"></canvas>
<script>
const data = ${JSON.stringify(data)};
const labels = data.equityCurve.map(p=>p.date);
const eq = data.equityCurve.map(p=>p.value);
const btc = data.benchmarkCurve.map(p=>p.value);
new Chart(document.getElementById('equity'), { type:'line', data:{ labels, datasets:[
 { label:'Strategy', data:eq, borderColor:'#2563eb', borderWidth:1, fill:false },
 { label:'BTC', data:btc, borderColor:'#16a34a', borderWidth:1, fill:false }
]}, options:{ responsive:true, interaction:{mode:'index',intersect:false}, scales:{ y:{ ticks:{ callback:(v)=>Intl.NumberFormat('en',{notation:'compact'}).format(v) } } } } });
</script>
</body></html>`;
}

async function run() {
	const symbols = ['BTCUSDT','ETHUSDT','BNBUSDT','XRPUSDT','ADAUSDT','DOGEUSDT','SOLUSDT','TRXUSDT','DOTUSDT','LINKUSDT'];
	const dataDir = process.env.DATA_DIR || './data';
	const engine = new BacktestEngine(dataDir, symbols, {});
	const res = engine.run('2021-01-01', dayjs().format('YYYY-MM-DD'));
	const outDir = path.resolve(process.cwd(), 'reports');
	if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
	fs.writeFileSync(path.join(outDir, 'backtest.json'), JSON.stringify(res, null, 2));
	fs.writeFileSync(path.join(outDir, 'backtest.html'), generateHtml(res));
	console.log('Report written to reports/backtest.html');
}

if (require.main === module) {
	run().catch(e=>{ console.error(e); process.exit(1); });
}
