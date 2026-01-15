const { query } = require('../config/database');

/**
 * InventoryBatch Model - Handles inventory batch data access
 */
class InventoryBatch {
    /**
     * Create new batch
     */
    static async create(data) {
        const result = await query(
            `INSERT INTO inventory_batches 
        (business_id, product_id, batch_no, quantity, initial_quantity, 
         purchase_date, expiry_date, cost_price)
      VALUES ($1, $2, $3, $4, $4, $5, $6, $7)
      RETURNING *`,
            [data.business_id, data.product_id, data.batch_no, data.quantity,
            data.purchase_date, data.expiry_date, data.cost_price]
        );
        return result.rows[0];
    }

    /**
     * Check if batch exists
     */
    static async exists(businessId, productId, batchNo) {
        const result = await query(
            `SELECT id FROM inventory_batches 
       WHERE business_id = $1 AND product_id = $2 AND batch_no = $3`,
            [businessId, productId, batchNo]
        );
        return result.rows.length > 0;
    }

    /**
     * Get all batches for a product
     */
    static async findByProduct(businessId, productId) {
        const result = await query(
            `SELECT 
        id, batch_no, quantity, initial_quantity, 
        purchase_date, expiry_date, cost_price, created_at,
        CASE 
          WHEN expiry_date IS NOT NULL AND expiry_date < CURRENT_DATE THEN true
          ELSE false
        END as is_expired
      FROM inventory_batches
      WHERE business_id = $1 AND product_id = $2
      ORDER BY purchase_date ASC`,
            [businessId, productId]
        );
        return result.rows;
    }

    /**
     * Decrement batch quantity (during sale)
     */
    static async decrementQuantity(client, batchId, quantity) {
        const result = await client.query(
            `UPDATE inventory_batches
       SET quantity = quantity - $1
       WHERE id = $2 AND quantity >= $1
       RETURNING quantity`,
            [quantity, batchId]
        );
        return result.rows[0] || null;
    }
}

module.exports = InventoryBatch;
