const { query } = require('../config/database');

/**
 * InventoryService - Handles inventory operations
 */
class InventoryService {
  async addInventory(data) {
    const {
      business_id,
      product_id,
      batch_no,
      quantity,
      purchase_date,
      expiry_date,
      cost_price
    } = data;

    // Validate business exists
    const businessCheck = await query(
      'SELECT id FROM businesses WHERE id = $1',
      [business_id]
    );

    if (businessCheck.rows.length === 0) {
      throw new Error(`Business with ID '${business_id}' not found`);
    }

    // Validate product exists
    const productCheck = await query(
      'SELECT id FROM products WHERE id = $1',
      [product_id]
    );

    if (productCheck.rows.length === 0) {
      throw new Error(`Product with ID '${product_id}' not found`);
    }

    // Check for duplicate batch
    const duplicateCheck = await query(
      `SELECT id FROM inventory_batches 
       WHERE business_id = $1 AND product_id = $2 AND batch_no = $3`,
      [business_id, product_id, batch_no]
    );

    if (duplicateCheck.rows.length > 0) {
      throw new Error(
        `Batch '${batch_no}' already exists for this business-product combination`
      );
    }

    // Insert inventory batch
    const insertQuery = `
      INSERT INTO inventory_batches 
        (business_id, product_id, batch_no, quantity, initial_quantity, 
         purchase_date, expiry_date, cost_price)
      VALUES ($1, $2, $3, $4, $4, $5, $6, $7)
      RETURNING *
    `;

    const result = await query(insertQuery, [
      business_id,
      product_id,
      batch_no,
      quantity,
      purchase_date,
      expiry_date,
      cost_price
    ]);

    return result.rows[0];
  }

  async getStockSummary(businessId, productId) {
    // Validate business
    const businessCheck = await query(
      'SELECT id FROM businesses WHERE id = $1',
      [businessId]
    );

    if (businessCheck.rows.length === 0) {
      throw new Error(`Business with ID '${businessId}' not found`);
    }

    // Validate product
    const productCheck = await query(
      'SELECT id FROM products WHERE id = $1',
      [productId]
    );

    if (productCheck.rows.length === 0) {
      throw new Error(`Product with ID '${productId}' not found`);
    }

    // Get all batches for the product
    const batchesQuery = `
      SELECT 
        id, batch_no, quantity, initial_quantity, 
        purchase_date, expiry_date, cost_price, created_at,
        CASE 
          WHEN expiry_date IS NOT NULL AND expiry_date < CURRENT_DATE THEN true
          ELSE false
        END as is_expired
      FROM inventory_batches
      WHERE business_id = $1 AND product_id = $2
      ORDER BY purchase_date ASC
    `;

    const batchesResult = await query(batchesQuery, [businessId, productId]);
    const batches = batchesResult.rows;

    // Calculate summary
    const totalQuantity = batches.reduce((sum, b) => sum + b.quantity, 0);
    const availableQuantity = batches
      .filter(b => !b.is_expired)
      .reduce((sum, b) => sum + b.quantity, 0);
    const expiredQuantity = batches
      .filter(b => b.is_expired)
      .reduce((sum, b) => sum + b.quantity, 0);

    return {
      business_id: businessId,
      product_id: productId,
      total_quantity: totalQuantity,
      available_quantity: availableQuantity,
      expired_quantity: expiredQuantity,
      batch_count: batches.length,
      batches: batches
    };
  }
}

module.exports = new InventoryService();
