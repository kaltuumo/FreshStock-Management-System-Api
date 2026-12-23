const express = require('express');
const stockInController = require('../controllers/stockInController');
const router = express.Router();

router.post('/create-stockin', stockInController.createStockIn);
router.get('/all-stockin', stockInController.getStockIns);
router.put('/update-stockin/:id', stockInController.updateStockIn);
router.delete('/delete-stockin/:id', stockInController.deleteStockIn);
router.get('/statistics', stockInController.getStockInStatistics);

module.exports = router;
