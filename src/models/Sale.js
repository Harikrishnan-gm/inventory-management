const { query } = require('../config/database');

/**
 * Sale Model - Handles sale entity data access
 */
class Sale {
    /**
     * Create sale record
     */
    static async create(client, data) {
        const result = await client.query(
            `INSERT INTO sales (sale_number, business_id, product_id, total_quantity, sale_date)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
       RETURNING *`,
            [data.sale_number, data.business_id, data.product_id, data.total_quantity]
        );
        return result.rows[0];
    }

    /**
     * Create sale item (deduction record)
     */
    static async createItem(client, saleId, batchId, quantity) {
        await client.query(
            `INSERT INTO sale_items (sale_id, batch_id, quantity)
       VALUES ($1, $2, $3)`,
            [saleId, batchId, quantity]
        );
    }

    /**
     * Find sale by ID with details
     */
    static async findByIdWithDetails(saleId) {
        const result = await query(
            `SELECT 
        s.id, s.sale_number, s.business_id, s.product_id,
        s.total_quantity, s.sale_date,
        b.name as business_name, b.inventory_out_mode,
        p.product_code, p.name as product_name
      FROM sales s
      JOIN businesses b ON s.business_id = b.id
      JOIN products p ON s.product_id = p.id
      WHERE s.id = $1`,
            [saleId]
        );
        return result.rows[0] || null;
    }

    /**
     * Find sale items
     */
    static async findItems(saleId) {
        const result = await query(
            `SELECT si.quantity, ib.batch_no
      FROM sale_items si
      JOIN inventory_batches ib ON si.batch_id = ib.id
      WHERE si.sale_id = $1
      ORDER BY si.created_at`,
            [saleId]
        );
        return result.rows;
    }
}

module.exports = Sale;
