const SaleService = require('../services/SaleService');

/**
 * SaleController - Handles sale-related requests
 * 
 * Responsibility: Validation + calling SaleService
 */
class SaleController {
    /**
     * Create a sale
     * 
     * POST /sales
     * Body: { business_id, product_id, quantity, batch_no? }
     */
    async createSale(req, res) {
        try {
            const { business_id, product_id, quantity, batch_no } = req.body;

            // Validation: Check required fields
            if (!business_id || !product_id || !quantity) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields: business_id, product_id, quantity'
                });
            }

            // Validation: Check quantity is positive
            if (quantity <= 0) {
                return res.status(400).json({
                    success: false,
                    error: 'Quantity must be greater than 0'
                });
            }

            // Validation: Check quantity is an integer
            if (!Number.isInteger(quantity)) {
                return res.status(400).json({
                    success: false,
                    error: 'Quantity must be an integer'
                });
            }

            // Prepare options (batch_no for BATCH mode)
            const options = batch_no ? { batch_no } : {};

            // Create sale (via Service - handles business logic)
            const sale = await SaleService.createSale(business_id, product_id, quantity, options);

            // Return response
            res.status(201).json({
                success: true,
                message: 'Sale created successfully',
                data: sale
            });
        } catch (error) {
            console.error('Error creating sale:', error);

            // Determine appropriate status code
            const statusCode = error.message.includes('not found') ||
                error.message.includes('Insufficient') ||
                error.message.includes('required') ? 400 : 500;

            res.status(statusCode).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Get sale details by ID
     * 
     * GET /sales/:sale_id
     */
    async getSaleById(req, res) {
        try {
            const { sale_id } = req.params;

            // Get sale (via Service)
            const sale = await SaleService.getSaleById(sale_id);

            if (!sale) {
                return res.status(404).json({
                    success: false,
                    error: `Sale with ID '${sale_id}' not found`
                });
            }

            // Return response
            res.json({
                success: true,
                data: sale
            });
        } catch (error) {
            console.error('Error fetching sale:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }
}

module.exports = new SaleController();
