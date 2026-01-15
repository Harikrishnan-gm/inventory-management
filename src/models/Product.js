const { query } = require('../config/database');

/**
 * Product Model - Handles product entity data access
 */
class Product {
    /**
     * Find product by ID
     */
    static async findById(id) {
        const result = await query(
            'SELECT * FROM products WHERE id = $1',
            [id]
        );
        return result.rows[0] || null;
    }

    /**
     * Find product within transaction
     */
    static async findByIdInTransaction(client, id) {
        const result = await client.query(
            'SELECT * FROM products WHERE id = $1',
            [id]
        );
        return result.rows[0] || null;
    }
}

module.exports = Product;
