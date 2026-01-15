const express = require('express');
const router = express.Router();
const SaleController = require('../controllers/SaleController');

/**
 * Sale Routes - Thin routing layer
 * 
 * Responsibility: Route requests to controller ONLY
 * All validation and logic is in the controller
 */

// Create sale
router.post('/', (req, res) => {
    SaleController.createSale(req, res);
});

// Get sale by ID
router.get('/:sale_id', (req, res) => {
    SaleController.getSaleById(req, res);
});

module.exports = router;
