const express = require('express');
const router = express.Router();
const InventoryController = require('../controllers/InventoryController');

/**
 * Inventory Routes - Thin routing layer
 * 
 * Responsibility: Route requests to controller ONLY
 * All validation and logic is in the controller
 */

// Add inventory (stock inward)
router.post('/inward', (req, res) => {
    InventoryController.addInventory(req, res);
});

// Get stock summary
router.get('/summary', (req, res) => {
    InventoryController.getStockSummary(req, res);
});

module.exports = router;
