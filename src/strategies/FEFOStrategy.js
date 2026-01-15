const InventoryStrategy = require('./InventoryStrategy');

/**
 * FEFO Strategy - First Expiry First Out
 * 
 * Business Logic:
 * - Deducts stock from batches EXPIRING SOONEST
 * - Automatically EXCLUDES expired batches (expiry_date < today)
 * - Sorting: expiry_date ASC (earliest expiry = highest priority)
 * - Use Case: Minimizes wastage for perishable goods (food, medicine, etc.)
 * 
 * Example:
 * Batches: 
 *   - BATCH-A: 10 units (expires Mar 1)
 *   - BATCH-B: 15 units (expires Jun 1)
 *   - BATCH-C: 5 units (expires Dec 31 last year) ← EXPIRED, will be excluded
 * Sale: 12 units
 * Result: Deduct 10 from BATCH-A, 2 from BATCH-B (BATCH-C ignored)
 * 
 * @extends InventoryStrategy
 */
class FEFOStrategy extends InventoryStrategy {
  /**
   * Select batches using FEFO logic (earliest expiry first)
   * 
   * Important: This method automatically filters out expired batches.
   * If all batches are expired, it will throw an error.
   * 
   * @param {Object} client - Database transaction client
   * @param {string} businessId - Business UUID
   * @param {string} productId - Product UUID
   * @param {number} quantity - Quantity to deduct
   * @param {Object} options - Not used in FEFO mode
   * @returns {Promise<Array>} Deduction plan sorted by expiry date
   * @throws {Error} If no non-expired inventory available
   */
  async selectBatches(client, businessId, productId, quantity, options = {}) {
    console.log(`[FEFO] Selecting batches for product ${productId}, quantity: ${quantity}`);

    // Fetch batches with the following rules:
    // 1. Only include batches where expiry_date > TODAY (or expiry_date is NULL)
    // 2. Sort by expiry_date ASC (use soonest expiring batches first)
    // 3. NULLS LAST: Products without expiry date go to the end
    const batches = await this.fetchAvailableBatches(
      client,
      businessId,
      productId,
      'expiry_date ASC NULLS LAST, purchase_date ASC',
      'AND (expiry_date IS NULL OR expiry_date > CURRENT_DATE)' // Critical: Exclude expired batches
    );

    // Check if we have any valid (non-expired) inventory
    if (batches.length === 0) {
      throw new Error('No non-expired inventory available for this product');
    }

    // Use parent class method to allocate quantity across non-expired batches
    const deductions = this.allocateQuantity(batches, quantity);

    // Log the deduction plan showing which batches are being used
    console.log(`[FEFO] Selected ${deductions.length} batch(es):`,
      deductions.map(d => `${d.batchNo}(${d.quantity})`).join(', ')
    );

    return deductions;
  }
}

module.exports = FEFOStrategy;
