const express = require('express');
const salesController = require('../controllers/salesController');
const router = express.Router();

router.post('/create-sale', salesController.createSale);
router.get('/all-sales', salesController.getSales);
router.get('/sale/:id', salesController.getSaleById);
router.put('/update-sale/:id', salesController.updateSale);
router.delete('/delete-sale/:id', salesController.deleteSale);

module.exports = router;