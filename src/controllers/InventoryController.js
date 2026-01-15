const Business = require('../models/Business');
const Product = require('../models/Product');
const InventoryBatch = require('../models/InventoryBatch');

/**
 * InventoryController - Handles inventory-related requests
 * 
 * Responsibility: Validation + coordinating Models
 */
class InventoryController {
    /**
     * Add inventory (stock inward)
     * 
     * POST /inventory/inward
     * Body: { business_id, product_id, batch_no, quantity, purchase_date, expiry_date?, cost_price }
     */
    async addInventory(req, res) {
        try {
            const {
                business_id,
                product_id,
                batch_no,
                quantity,
                purchase_date,
                expiry_date,
                cost_price
            } = req.body;

            // Validation: Check required fields
            if (!business_id || !product_id || !batch_no || !quantity || !purchase_date || cost_price === undefined) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields: business_id, product_id, batch_no, quantity, purchase_date, cost_price'
                });
            }

            // Validation: Check quantity is positive
            if (quantity <= 0) {
                return res.status(400).json({
                    success: false,
                    error: 'Quantity must be greater than 0'
                });
            }

            // Validation: Check cost_price is non-negative
            if (cost_price < 0) {
                return res.status(400).json({
                    success: false,
                    error: 'Cost price must be non-negative'
                });
            }

            // Validate business exists
            const business = await Business.findById(business_id);
            if (!business) {
                return res.status(400).json({
                    success: false,
                    error: `Business with ID '${business_id}' not found`
                });
            }

            // Validate product exists
            const product = await Product.findById(product_id);
            if (!product) {
                return res.status(400).json({
                    success: false,
                    error: `Product with ID '${product_id}' not found`
                });
            }

            // Check for duplicate batch
            const exists = await InventoryBatch.exists(business_id, product_id, batch_no);
            if (exists) {
                return res.status(400).json({
                    success: false,
                    error: `Batch '${batch_no}' already exists for this business-product combination`
                });
            }

            // Create batch (via Model)
            const batch = await InventoryBatch.create({
                business_id,
                product_id,
                batch_no,
                quantity,
                purchase_date,
                expiry_date,
                cost_price
            });

            // Return response
            res.status(201).json({
                success: true,
                message: 'Inventory added successfully',
                data: {
                    batch_id: batch.id,
                    batch_no: batch.batch_no,
                    quantity: batch.quantity,
                    purchase_date: batch.purchase_date,
                    expiry_date: batch.expiry_date,
                    cost_price: batch.cost_price
                }
            });
        } catch (error) {
            console.error('Error adding inventory:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Get stock summary
     * 
     * GET /inventory/summary?business_id=xxx&product_id=xxx
     */
    async getStockSummary(req, res) {
        try {
            const { business_id, product_id } = req.query;

            // Validation: Check required query parameters
            if (!business_id || !product_id) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required query parameters: business_id, product_id'
                });
            }

            // Validate business exists
            const business = await Business.findById(business_id);
            if (!business) {
                return res.status(400).json({
                    success: false,
                    error: `Business with ID '${business_id}' not found`
                });
            }

            // Validate product exists
            const product = await Product.findById(product_id);
            if (!product) {
                return res.status(400).json({
                    success: false,
                    error: `Product with ID '${product_id}' not found`
                });
            }

            // Get batches (via Model)
            const batches = await InventoryBatch.findByProduct(business_id, product_id);

            // Calculate summary
            const totalQuantity = batches.reduce((sum, b) => sum + b.quantity, 0);
            const availableQuantity = batches
                .filter(b => !b.is_expired)
                .reduce((sum, b) => sum + b.quantity, 0);
            const expiredQuantity = batches
                .filter(b => b.is_expired)
                .reduce((sum, b) => sum + b.quantity, 0);

            // Return response
            res.json({
                success: true,
                data: {
                    business_id: business_id,
                    product_id: product_id,
                    total_quantity: totalQuantity,
                    available_quantity: availableQuantity,
                    expired_quantity: expiredQuantity,
                    batch_count: batches.length,
                    batches: batches
                }
            });
        } catch (error) {
            console.error('Error fetching stock summary:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }
}

module.exports = new InventoryController();
