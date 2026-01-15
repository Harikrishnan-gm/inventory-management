const express = require('express');
const router = express.Router();
const BusinessController = require('../controllers/BusinessController');

/**
 * Business Routes - Thin routing layer
 * 
 * Responsibility: Route requests to controller ONLY
 * All validation and logic is in the controller
 */

// Configure inventory strategy
router.post('/:business_id/inventory-config', (req, res) => {
    BusinessController.configureInventoryStrategy(req, res);
});

// Get business details
router.get('/:business_id', (req, res) => {
    BusinessController.getBusinessById(req, res);
});

module.exports = router;
