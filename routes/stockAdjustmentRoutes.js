const express = require('express');
const stockAdjustmentController = require('../controllers/stockAdjustmentController');
const router = express.Router();

router.post('/create-adjustment', stockAdjustmentController.createAdjustment);
router.get('/all-adjustments', stockAdjustmentController.getAdjustments);
router.get('/adjustment/:id', stockAdjustmentController.getAdjustmentById);
router.put('/update-adjustment/:id', stockAdjustmentController.updateAdjustment);
router.delete('/delete-adjustment/:id', stockAdjustmentController.deleteAdjustment);

module.exports = router;