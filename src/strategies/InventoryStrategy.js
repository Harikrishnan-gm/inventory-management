/**
 * InventoryStrategy - Base class for all inventory deduction strategies
 * 
 * This abstract class defines the contract that all inventory strategies must follow.
 * It provides common helper methods for fetching batches and allocating quantities.
 * 
 * Design Pattern: Strategy Pattern
 * Purpose: Makes it easy to add new inventory strategies (e.g., LIFO) without modifying existing code
 * 
 * @abstract
 */
class InventoryStrategy {
  /**
   * Select batches for deduction based on the specific strategy logic
   * 
   * MUST be implemented by each concrete strategy (FIFO, FEFO, BATCH)
   * 
   * @param {Object} client - PostgreSQL transaction client (ensures atomic operations)
   * @param {string} businessId - UUID of the business making the sale
   * @param {string} productId - UUID of the product being sold
   * @param {number} quantity - Total quantity to deduct from inventory
   * @param {Object} options - Strategy-specific options (e.g., batchNo for BATCH mode)
   * @returns {Promise<Array>} Array of deduction objects: [{batchId, batchNo, quantity}]
   * @throws {Error} If not implemented by child class
   */
  async selectBatches(client, businessId, productId, quantity, options = {}) {
    throw new Error('selectBatches method must be implemented by strategy');
  }

  /**
   * Fetch available inventory batches with database row-level locking
   * 
   * Uses PostgreSQL's FOR UPDATE to lock selected rows during the transaction.
   * This prevents race conditions when multiple sales happen simultaneously.
   * 
   * @param {Object} client - Database transaction client
   * @param {string} businessId - Business UUID
   * @param {string} productId - Product UUID
   * @param {string} orderBy - SQL ORDER BY clause (defines strategy priority)
   * @param {string} whereClause - Additional WHERE conditions (e.g., expiry date filter)
   * @returns {Promise<Array>} Array of batch records with quantity > 0
   * @protected
   */
  async fetchAvailableBatches(client, businessId, productId, orderBy, whereClause = '') {
    const query = `
      SELECT id, batch_no, quantity, purchase_date, expiry_date, cost_price
      FROM inventory_batches
      WHERE business_id = $1 
        AND product_id = $2 
        AND quantity > 0
        ${whereClause}
      ORDER BY ${orderBy}
      FOR UPDATE  -- Lock rows to prevent concurrent modifications
    `;

    const result = await client.query(query, [businessId, productId]);
    return result.rows;
  }

  /**
   * Allocate requested quantity across multiple batches
   * 
   * This method handles partial batch consumption:
   * - If a batch has 10 units and we need 15, it takes all 10 and continues to the next batch
   * - Ensures we never take more than available in each batch
   * 
   * @param {Array} batches - Available batches (must be pre-sorted by strategy)
   * @param {number} requestedQuantity - Total quantity to allocate
   * @returns {Array} Deduction plan: [{batchId, batchNo, quantity}]
   * @throws {Error} If insufficient total stock across all batches
   * @protected
   */
  allocateQuantity(batches, requestedQuantity) {
    const deductions = [];
    let remainingQuantity = requestedQuantity;

    // Iterate through batches in the order provided by the strategy
    for (const batch of batches) {
      if (remainingQuantity <= 0) break;

      // Take either what's left in the batch or what we still need (whichever is smaller)
      const deductQuantity = Math.min(batch.quantity, remainingQuantity);

      deductions.push({
        batchId: batch.id,
        batchNo: batch.batch_no,
        quantity: deductQuantity
      });

      remainingQuantity -= deductQuantity;
    }

    // If we still need more after checking all batches, we don't have enough stock
    if (remainingQuantity > 0) {
      const availableQuantity = requestedQuantity - remainingQuantity;
      throw new Error(
        `Insufficient stock. Required: ${requestedQuantity}, Available: ${availableQuantity}`
      );
    }

    return deductions;
  }
}

module.exports = InventoryStrategy;
