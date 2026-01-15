const InventoryStrategy = require('./InventoryStrategy');

/**
 * FIFO Strategy - First In First Out
 * 
 * Business Logic:
 * - Deducts stock from the OLDEST batches first
 * - Sorting: purchase_date ASC (earliest purchase date = highest priority)
 * - Use Case: Prevents inventory aging, reduces spoilage risk
 * 
 * Example:
 * Batches: [BATCH-01: 10 units (Jan 1), BATCH-02: 20 units (Jan 5)]
 * Sale: 15 units
 * Result: Deduct 10 from BATCH-01, 5 from BATCH-02
 * 
 * @extends InventoryStrategy
 */
class FIFOStrategy extends InventoryStrategy {
  /**
   * Select batches using FIFO logic (oldest first)
   * 
   * @param {Object} client - Database transaction client
   * @param {string} businessId - Business UUID
   * @param {string} productId - Product UUID  
   * @param {number} quantity - Quantity to deduct
   * @param {Object} options - Not used in FIFO mode
   * @returns {Promise<Array>} Deduction plan sorted by purchase date
   * @throws {Error} If no inventory available or insufficient stock
   */
  async selectBatches(client, businessId, productId, quantity, options = {}) {
    console.log(`[FIFO] Selecting batches for product ${productId}, quantity: ${quantity}`);

    // Fetch all available batches, sorted by purchase date (oldest first)
    // Secondary sort by created_at ensures consistent ordering if purchase dates are same
    const batches = await this.fetchAvailableBatches(
      client,
      businessId,
      productId,
      'purchase_date ASC, created_at ASC'
    );

    // Validate that we have inventory available
    if (batches.length === 0) {
      throw new Error('No inventory available for this product');
    }

    // Use parent class method to allocate quantity across batches in order
    const deductions = this.allocateQuantity(batches, quantity);

    // Log the deduction plan for debugging/audit purposes
    console.log(`[FIFO] Selected ${deductions.length} batch(es):`,
      deductions.map(d => `${d.batchNo}(${d.quantity})`).join(', ')
    );

    return deductions;
  }
}

module.exports = FIFOStrategy;
