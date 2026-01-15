const Business = require('../models/Business');
const StrategyFactory = require('../strategies/StrategyFactory');

/**
 * BusinessController - Handles business-related requests
 * 
 * Responsibility: Validation + Response formatting
 * - Validate request data
 * - Call models/services
 * - Format responses
 */
class BusinessController {
    /**
     * Configure inventory strategy for a business
     * 
     * POST /business/:business_id/inventory-config
     * Body: { out_mode: "FIFO" | "FEFO" | "BATCH" }
     */
    async configureInventoryStrategy(req, res) {
        try {
            const { business_id } = req.params;
            const { out_mode } = req.body;

            // Validation: Check if out_mode is provided
            if (!out_mode) {
                return res.status(400).json({
                    success: false,
                    error: 'out_mode is required'
                });
            }

            // Validation: Check if out_mode is valid
            const validModes = StrategyFactory.getSupportedStrategies();
            if (!validModes.includes(out_mode)) {
                return res.status(400).json({
                    success: false,
                    error: `Invalid out_mode. Must be one of: ${validModes.join(', ')}`
                });
            }

            // Update business (via Model)
            const business = await Business.updateInventoryMode(business_id, out_mode);

            if (!business) {
                return res.status(404).json({
                    success: false,
                    error: `Business with ID '${business_id}' not found`
                });
            }

            // Format and return response
            res.json({
                success: true,
                data: {
                    business_id: business.id,
                    business_name: business.name,
                    out_mode: business.inventory_out_mode
                }
            });
        } catch (error) {
            console.error('Error configuring inventory strategy:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * Get business details
     * 
     * GET /business/:business_id
     */
    async getBusinessById(req, res) {
        try {
            const { business_id } = req.params;

            // Fetch business (via Model)
            const business = await Business.findById(business_id);

            if (!business) {
                return res.status(404).json({
                    success: false,
                    error: `Business with ID '${business_id}' not found`
                });
            }

            // Return response
            res.json({
                success: true,
                data: business
            });
        } catch (error) {
            console.error('Error fetching business:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }
}

module.exports = new BusinessController();
