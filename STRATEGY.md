Here's a detailed implementation guide for the Time Series Momentum (TSMOM) strategy in TypeScript/Node.js:

# Time Series Momentum (TSMOM) Strategy Implementation Guide

## Overview
This document provides instructions for implementing the TSMOM strategy from Moskowitz, Ooi, and Pedersen (2012) for both backtesting and live trading.

## Strategy Logic

### Core Concept
- **Signal**: Sign of past 12-month excess return
- **Position**: Long if positive, short if negative
- **Sizing**: Volatility-targeted (40% annualized volatility)
- **Holding**: 1-month period

### Mathematical Formulation
```typescript
// For each instrument s at time t
position_size = sign(r_{t-12,t}^s) * (40% / σ_t^s)
return = position_size * r_{t,t+1}^s
```

## Data Requirements

### Required Data Structure
```typescript
interface InstrumentData {
  symbol: string;
  prices: {
    date: Date;
    close: number;
    volume?: number; // for liquidity analysis
  }[];
  assetClass: 'commodity' | 'equity' | 'bond' | 'currency';
  volatilityHistory: number[]; // daily volatility estimates
}

interface PositionData {
  date: Date;
  netSpeculatorPosition?: number; // from CFTC data if available
  openInterest?: number;
}
```

### Data Sources
- **Price Data**: Bloomberg, Datastream, or crypto/futures APIs
- **Volatility Data**: Historical daily returns for calculation
- **Position Data**: CFTC reports (for analysis, not required for core strategy)

## Implementation Architecture

### Project Structure
```
src/
├── data/
│   ├── fetchers/          # Data acquisition
│   ├── processors/        # Data cleaning and normalization
│   └── storage/          # Database interfaces
├── strategies/
│   └── tsmom/           # TSMOM implementation
├── risk/
│   └── volatility/      # Volatility estimation
├── backtest/
│   └── engine/         # Backtesting framework
├── live/
│   └── trading/        # Live trading execution
└── utils/
    └── math/           # Mathematical utilities
```

## Core Implementation

### 1. Volatility Estimation Module
```typescript
class VolatilityEstimator {
  private delta: number;
  private centerOfMass: number = 60; // days
  
  constructor() {
    this.delta = this.centerOfMass / (1 + this.centerOfMass);
  }
  
  calculateVolatility(dailyReturns: number[]): number {
    // Exponentially weighted variance calculation
    let weightedVariance = 0;
    let sumWeights = 0;
    const meanReturn = this.calculateEWMA(dailyReturns);
    
    for (let i = 0; i < dailyReturns.length; i++) {
      const weight = (1 - this.delta) * Math.pow(this.delta, i);
      const deviation = dailyReturns[dailyReturns.length - 1 - i] - meanReturn;
      weightedVariance += weight * Math.pow(deviation, 2);
      sumWeights += weight;
    }
    
    // Annualize the volatility (261 trading days)
    return Math.sqrt(weightedVariance / sumWeights * 261);
  }
  
  private calculateEWMA(returns: number[]): number {
    // Exponentially weighted moving average
    let weightedSum = 0;
    let sumWeights = 0;
    
    for (let i = 0; i < returns.length; i++) {
      const weight = (1 - this.delta) * Math.pow(this.delta, i);
      weightedSum += weight * returns[returns.length - 1 - i];
      sumWeights += weight;
    }
    
    return weightedSum / sumWeights;
  }
}
```

### 2. TSMOM Strategy Class
```typescript
class TSMOMStrategy {
  private lookbackMonths: number = 12;
  private targetVolatility: number = 0.4; // 40% annualized
  private volatilityEstimator: VolatilityEstimator;
  
  constructor() {
    this.volatilityEstimator = new VolatilityEstimator();
  }
  
  calculateSignal(instrument: InstrumentData, currentDate: Date): {
    position: number;
    signal: number;
    volatility: number;
  } {
    // Get past 12 months of returns
    const pastReturns = this.getPastReturns(instrument, currentDate, this.lookbackMonths);
    
    if (pastReturns.length < this.lookbackMonths * 21) { // ~21 trading days/month
      return { position: 0, signal: 0, volatility: 0 };
    }
    
    // Calculate cumulative return
    const cumulativeReturn = pastReturns.reduce((acc, ret) => acc * (1 + ret), 1) - 1;
    
    // Get recent volatility estimate
    const recentDailyReturns = this.getRecentDailyReturns(instrument, currentDate, 60);
    const volatility = this.volatilityEstimator.calculateVolatility(recentDailyReturns);
    
    // Calculate position size
    const signal = Math.sign(cumulativeReturn);
    const positionSize = signal * (this.targetVolatility / volatility);
    
    return {
      position: positionSize,
      signal: signal,
      volatility: volatility
    };
  }
  
  private getPastReturns(instrument: InstrumentData, currentDate: Date, months: number): number[] {
    // Implementation to get returns for specified period
    // Filter prices for the lookback period and calculate returns
    return []; // Return array of daily returns
  }
  
  private getRecentDailyReturns(instrument: InstrumentData, currentDate: Date, days: number): number[] {
    // Get recent returns for volatility calculation
    return []; // Return array of daily returns
  }
}
```

### 3. Portfolio Construction
```typescript
class TSMOMPortfolio {
  private instruments: InstrumentData[];
  private strategy: TSMOMStrategy;
  
  constructor(instruments: InstrumentData[]) {
    this.instruments = instruments;
    this.strategy = new TSMOMStrategy();
  }
  
  calculatePortfolioWeights(currentDate: Date): Map<string, number> {
    const weights = new Map<string, number>();
    let totalWeight = 0;
    
    for (const instrument of this.instruments) {
      const { position } = this.strategy.calculateSignal(instrument, currentDate);
      weights.set(instrument.symbol, position);
      totalWeight += Math.abs(position);
    }
    
    // Normalize if desired (optional)
    if (totalWeight > 0) {
      for (const [symbol, weight] of weights) {
        weights.set(symbol, weight / totalWeight);
      }
    }
    
    return weights;
  }
}
```

## Backtesting Implementation

### Backtest Engine
```typescript
class BacktestEngine {
  private instruments: InstrumentData[];
  private portfolio: TSMOMPortfolio;
  private initialCapital: number;
  private transactionCost: number;
  
  constructor(instruments: InstrumentData[], initialCapital: number = 1000000) {
    this.instruments = instruments;
    this.portfolio = new TSMOMPortfolio(instruments);
    this.initialCapital = initialCapital;
    this.transactionCost = 0.001; // 0.1% transaction cost
  }
  
  async runBacktest(startDate: Date, endDate: Date): Promise<BacktestResults> {
    const results: BacktestResults = {
      equityCurve: [],
      trades: [],
      performanceMetrics: {}
    };
    
    let currentCapital = this.initialCapital;
    let currentPositions = new Map<string, number>();
    
    // Iterate through each trading day
    for (let date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
      if (this.isTradingDay(date)) {
        // Rebalance monthly (or at desired frequency)
        if (this.shouldRebalance(date)) {
          const newWeights = this.portfolio.calculatePortfolioWeights(date);
          const trades = this.calculateTrades(currentPositions, newWeights, currentCapital);
          
          // Execute trades with transaction costs
          const tradeCost = this.executeTrades(trades, date);
          currentCapital -= tradeCost;
          currentPositions = newWeights;
        }
        
        // Update portfolio value
        const dailyReturn = this.calculateDailyReturn(currentPositions, date);
        currentCapital *= (1 + dailyReturn);
        
        results.equityCurve.push({
          date: new Date(date),
          value: currentCapital,
          return: dailyReturn
        });
      }
    }
    
    results.performanceMetrics = this.calculatePerformanceMetrics(results.equityCurve);
    return results;
  }
  
  private shouldRebalance(date: Date): boolean {
    // Rebalance monthly on first trading day
    return date.getDate() === 1 && this.isTradingDay(date);
  }
  
  private calculateTrades(
    currentPositions: Map<string, number>,
    newWeights: Map<string, number>,
    capital: number
  ): Trade[] {
    const trades: Trade[] = [];
    
    for (const [symbol, newWeight] of newWeights) {
      const currentWeight = currentPositions.get(symbol) || 0;
      const tradeSize = (newWeight - currentWeight) * capital;
      
      if (Math.abs(tradeSize) > 0) {
        trades.push({
          symbol,
          size: tradeSize,
          type: tradeSize > 0 ? 'buy' : 'sell'
        });
      }
    }
    
    return trades;
  }
  
  private executeTrades(trades: Trade[], date: Date): number {
    let totalCost = 0;
    
    for (const trade of trades) {
      const cost = Math.abs(trade.size) * this.transactionCost;
      totalCost += cost;
      
      // Here you would interface with your exchange/broker API
      console.log(`Executing ${trade.type} ${trade.symbol} for $${trade.size.toFixed(2)}`);
    }
    
    return totalCost;
  }
  
  private calculateDailyReturn(positions: Map<string, number>, date: Date): number {
    let totalReturn = 0;
    
    for (const [symbol, weight] of positions) {
      const instrument = this.instruments.find(i => i.symbol === symbol);
      if (instrument) {
        const dailyReturn = this.getDailyReturn(instrument, date);
        totalReturn += weight * dailyReturn;
      }
    }
    
    return totalReturn;
  }
  
  private getDailyReturn(instrument: InstrumentData, date: Date): number {
    // Get daily return for specific date
    return 0; // Implement based on your data structure
  }
  
  private isTradingDay(date: Date): boolean {
    // Check if date is a trading day
    return true; // Implement trading calendar logic
  }
  
  private calculatePerformanceMetrics(equityCurve: EquityPoint[]): PerformanceMetrics {
    // Calculate Sharpe ratio, max drawdown, etc.
    return {
      sharpeRatio: 0,
      maxDrawdown: 0,
      totalReturn: 0,
      annualizedReturn: 0
    };
  }
}
```

## Live Trading Implementation

### Trading Interface
```typescript
class LiveTradingEngine {
  private portfolio: TSMOMPortfolio;
  private exchange: ExchangeInterface;
  private isLive: boolean = false;
  
  constructor(instruments: InstrumentData[], exchange: ExchangeInterface) {
    this.portfolio = new TSMOMPortfolio(instruments);
    this.exchange = exchange;
  }
  
  async startTrading(): Promise<void> {
    this.isLive = true;
    
    while (this.isLive) {
      try {
        await this.executeTradingCycle();
        // Wait for next trading interval (e.g., 1 hour)
        await this.delay(60 * 60 * 1000);
      } catch (error) {
        console.error('Trading error:', error);
        // Implement error handling and circuit breakers
      }
    }
  }
  
  private async executeTradingCycle(): Promise<void> {
    const currentDate = new Date();
    
    if (this.shouldRebalance(currentDate)) {
      const weights = this.portfolio.calculatePortfolioWeights(currentDate);
      await this.rebalancePortfolio(weights);
    }
    
    // Monitor positions and risk
    await this.monitorPositions();
  }
  
  private async rebalancePortfolio(weights: Map<string, number>): Promise<void> {
    const currentPositions = await this.exchange.getCurrentPositions();
    const trades = this.calculateRebalanceTrades(currentPositions, weights);
    
    for (const trade of trades) {
      try {
        await this.exchange.executeOrder(trade);
        console.log(`Executed trade: ${trade.symbol} ${trade.side} ${trade.quantity}`);
      } catch (error) {
        console.error(`Failed to execute trade for ${trade.symbol}:`, error);
      }
    }
  }
  
  private calculateRebalanceTrades(
    currentPositions: Position[],
    targetWeights: Map<string, number>
  ): TradeOrder[] {
    // Calculate required trades to reach target weights
    return []; // Implement trade calculation logic
  }
  
  private async monitorPositions(): Promise<void> {
    // Implement position monitoring, stop losses, risk checks
    const positions = await this.exchange.getCurrentPositions();
    const risk = await this.calculatePortfolioRisk(positions);
    
    if (risk.exceedsLimits()) {
      // Implement risk mitigation strategies
      await this.reduceRiskExposure();
    }
  }
  
  private async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  stopTrading(): void {
    this.isLive = false;
  }
}
```

## Risk Management

### Risk Management Module
```typescript
class RiskManager {
  private maxLeverage: number = 3;
  private maxDrawdown: number = 0.2; // 20%
  private positionLimits: Map<string, number> = new Map();
  
  checkPortfolioRisk(positions: Map<string, number>, currentCapital: number): RiskAssessment {
    const totalExposure = Array.from(positions.values())
      .reduce((sum, size) => sum + Math.abs(size), 0);
    
    const leverage = totalExposure / currentCapital;
    const concentration = this.checkConcentration(positions);
    
    return {
      leverage: leverage,
      isLeverageWithinLimit: leverage <= this.maxLeverage,
      concentration: concentration,
      needsRebalancing: leverage > this.maxLeverage || concentration > 0.3
    };
  }
  
  private checkConcentration(positions: Map<string, number>): number {
    // Check if any position is too concentrated
    const values = Array.from(positions.values()).map(Math.abs);
    const maxPosition = Math.max(...values);
    const totalExposure = values.reduce((sum, val) => sum + val, 0);
    
    return totalExposure > 0 ? maxPosition / totalExposure : 0;
  }
}
```

## Testing and Validation

### Unit Tests
```typescript
describe('TSMOM Strategy', () => {
  it('should generate correct signals', () => {
    const mockData: InstrumentData = {
      symbol: 'SPY',
      assetClass: 'equity',
      prices: [...], // Mock price data with clear trends
      volatilityHistory: [...] // Mock volatility data
    };
    
    const strategy = new TSMOMStrategy();
    const signal = strategy.calculateSignal(mockData, new Date());
    
    expect(signal.signal).toBe(1); // Should be long in upward trend
    expect(signal.position).toBeGreaterThan(0);
  });
  
  it('should handle volatility scaling correctly', () => {
    // Test that high volatility instruments get smaller positions
  });
});
```

### Integration Tests
```typescript
describe('Live Trading Integration', () => {
  it('should execute trades correctly', async () => {
    const mockExchange = new MockExchange();
    const tradingEngine = new LiveTradingEngine([...], mockExchange);
    
    await tradingEngine.executeTradingCycle();
    
    expect(mockExchange.ordersExecuted).toBeGreaterThan(0);
  });
});
```

## Deployment Considerations

### Configuration
```typescript
interface TSMOMConfig {
  lookbackPeriod: number; // 12 months
  holdingPeriod: number; // 1 month
  targetVolatility: number; // 0.4 (40%)
  maxLeverage: number; // 3x
  transactionCost: number; // 0.001 (0.1%)
  rebalanceFrequency: 'daily' | 'weekly' | 'monthly';
  instruments: string[]; // List of symbols to trade
}
```

### Monitoring and Logging
```typescript
class MonitoringSystem {
  private logger: Logger;
  private metrics: MetricsCollector;
  
  logTrade(trade: Trade, performance: TradePerformance): void {
    this.logger.info('Trade executed', {
      symbol: trade.symbol,
      size: trade.size,
      performance: performance
    });
    
    this.metrics.recordTrade(trade, performance);
  }
  
  alertRiskBreach(risk: RiskAssessment): void {
    if (!risk.isLeverageWithinLimit) {
      this.logger.warn('Leverage limit breached', { leverage: risk.leverage });
      // Send alert email/SMS
    }
  }
}
```

## Performance Analysis

### Analytics Module
```typescript
class PerformanceAnalyzer {
  analyzeBacktestResults(results: BacktestResults): AnalysisReport {
    return {
      sharpeRatio: this.calculateSharpeRatio(results.equityCurve),
      sortinoRatio: this.calculateSortinoRatio(results.equityCurve),
      maxDrawdown: this.calculateMaxDrawdown(results.equityCurve),
      winRate: this.calculateWinRate(results.trades),
      profitFactor: this.calculateProfitFactor(results.trades),
      correlationAnalysis: this.analyzeCorrelations(results)
    };
  }
  
  compareToBenchmarks(results: BacktestResults, benchmarks: BenchmarkData[]): ComparisonReport {
    // Compare strategy performance against benchmarks
    return {
      outperformance: [...],
      correlation: [...],
      riskAdjustedComparison: [...]
    };
  }
}
```

This implementation provides a complete framework for both backtesting and live trading of the TSMOM strategy. The modular design allows for easy customization and extension while maintaining the core strategy logic from the original research paper.
