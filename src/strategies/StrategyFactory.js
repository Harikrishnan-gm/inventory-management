const FIFOStrategy = require('./FIFOStrategy');
const FEFOStrategy = require('./FEFOStrategy');
const BATCHStrategy = require('./BATCHStrategy');

/**
 * Factory for creating inventory strategy instances
 * Makes it easy to add new strategies in the future (e.g., LIFO)
 */
class StrategyFactory {
  /**
   * Get strategy instance based on mode
   * @param {string} mode - Strategy mode (FIFO, FEFO, BATCH)
   * @returns {InventoryStrategy} Strategy instance
   */
  static getStrategy(mode) {
    switch (mode) {
      case 'FIFO':
        return new FIFOStrategy();
      
      case 'FEFO':
        return new FEFOStrategy();
      
      case 'BATCH':
        return new BATCHStrategy();
      
      default:
        throw new Error(`Invalid inventory strategy: ${mode}. Valid options: FIFO, FEFO, BATCH`);
    }
  }

  /**
   * Get list of supported strategies
   * @returns {Array<string>} Array of strategy names
   */
  static getSupportedStrategies() {
    return ['FIFO', 'FEFO', 'BATCH'];
  }
}

module.exports = StrategyFactory;
