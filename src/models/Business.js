const { query } = require('../config/database');

/**
 * Business Model - Handles business entity data access
 * 
 * Responsibility: Database operations only (no validation or business logic)
 */
class Business {
    /**
     * Find business by ID
     */
    static async findById(id) {
        const result = await query(
            'SELECT * FROM businesses WHERE id = $1',
            [id]
        );
        return result.rows[0] || null;
    }

    /**
     * Update inventory strategy
     */
    static async updateInventoryMode(id, inventoryOutMode) {
        const result = await query(
            `UPDATE businesses 
       SET inventory_out_mode = $1 
       WHERE id = $2 
       RETURNING *`,
            [inventoryOutMode, id]
        );
        return result.rows[0] || null;
    }

    /**
     * Find business with row-level lock (for transactions)
     */
    static async findByIdForUpdate(client, id) {
        const result = await client.query(
            'SELECT * FROM businesses WHERE id = $1 FOR UPDATE',
            [id]
        );
        return result.rows[0] || null;
    }
}

module.exports = Business;
