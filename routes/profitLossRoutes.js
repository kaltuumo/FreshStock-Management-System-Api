const express = require('express');
const profitLossController = require('../controllers/profitLossController');
const router = express.Router();

router.post('/create-profitloss', profitLossController.createProfitLoss);
router.get('/all-profitloss', profitLossController.getProfitLosses);
router.get('/calculate-live', profitLossController.calculateLiveProfitLoss);
router.put('/update-profitloss/:id', profitLossController.updateProfitLoss);
router.delete('/delete-profitloss/:id', profitLossController.deleteProfitLoss);

module.exports = router;
