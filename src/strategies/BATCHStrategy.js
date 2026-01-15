const InventoryStrategy = require('./InventoryStrategy');

/**
 * BATCH Strategy - Explicit Batch Selection
 * 
 * Business Logic:
 * - User MUST specify which batch to use (via batch_no parameter)
 * - Deducts ONLY from that specific batch
 * - Fails if batch doesn't exist or has insufficient quantity
 * - Use Case: Quality control, product recalls, specific lot tracking
 * 
 * Example:
 * Batches: [BATCH-A: 25 units, BATCH-B: 30 units]
 * Sale: 10 units from "BATCH-B"
 * Result: Deduct 10 from BATCH-B only (BATCH-A untouched)
 * 
 * @extends InventoryStrategy
 */
class BATCHStrategy extends InventoryStrategy {
  /**
   * Select a SPECIFIC batch by batch number
   * 
   * Unlike FIFO/FEFO which automatically select batches, this strategy
   * requires the user to explicitly choose which batch to use.
   * 
   * Validation:
   * 1. batch_no must be provided in options
   * 2. Batch must exist
   * 3. Batch must have sufficient quantity
   * 
   * @param {Object} client - Database transaction client
   * @param {string} businessId - Business UUID
   * @param {string} productId - Product UUID
   * @param {number} quantity - Quantity to deduct
   * @param {Object} options - MUST contain batch_no property
   * @param {string} options.batch_no - The specific batch number to use
   * @returns {Promise<Array>} Deduction plan with single batch
   * @throws {Error} If batch_no not provided, batch not found, or insufficient quantity
   */
  async selectBatches(client, businessId, productId, quantity, options = {}) {
    console.log(`[BATCH] Selecting specific batch for product ${productId}, quantity: ${quantity}`);

    // CRITICAL: Validate that batch_no is provided
    // This is required for BATCH mode - without it, we don't know which batch to use
    if (!options.batch_no) {
      throw new Error('batch_no is required for BATCH mode');
    }

    const batchNo = options.batch_no;

    // Query for the SPECIFIC batch by batch number
    // Note: We still use FOR UPDATE to lock this row during the transaction
    const query = `
      SELECT id, batch_no, quantity, purchase_date, expiry_date, cost_price
      FROM inventory_batches
      WHERE business_id = $1 
        AND product_id = $2 
        AND batch_no = $3
        AND quantity > 0
      FOR UPDATE  -- Lock this specific batch
    `;

    const result = await client.query(query, [businessId, productId, batchNo]);

    // Check if the batch exists and has available quantity
    if (result.rows.length === 0) {
      throw new Error(`Batch '${batchNo}' not found or has no available quantity`);
    }

    const batch = result.rows[0];

    // Validate that the batch has enough stock for this sale
    // Unlike FIFO/FEFO, we can't split across multiple batches in BATCH mode
    if (batch.quantity < quantity) {
      throw new Error(
        `Insufficient quantity in batch '${batchNo}'. Available: ${batch.quantity}, Requested: ${quantity}`
      );
    }

    // Return single-batch deduction plan
    const deductions = [{
      batchId: batch.id,
      batchNo: batch.batch_no,
      quantity: quantity
    }];

    console.log(`[BATCH] Selected batch: ${batchNo}(${quantity})`);

    return deductions;
  }
}

module.exports = BATCHStrategy;
