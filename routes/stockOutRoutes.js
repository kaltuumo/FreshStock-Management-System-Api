const express = require('express');
const stockOutController = require('../controllers/stockOutController');
const router = express.Router();

router.post('/create-stockout', stockOutController.createStockOut);
router.get('/all-stockout', stockOutController.getStockOuts);
router.get('/get-pending', stockOutController.getPendingStockOuts);
router.put('/update-stockout/:id', stockOutController.updateStockOut);
router.delete('/delete-stockout/:id', stockOutController.deleteStockOut);
router.get('/statistics', stockOutController.getStockOutStatistics);

module.exports = router;
