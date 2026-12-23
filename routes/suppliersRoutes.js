const express = require('express');
const suppliersController = require('../controllers/suppliersController');
const router = express.Router();

router.post('/create-supplier', suppliersController.createSupplier);
router.get('/all-suppliers', suppliersController.getSuppliers);
router.put('/update-supplier/:id', suppliersController.updateSupplier);
router.delete('/delete-supplier/:id', suppliersController.deleteSupplier);

module.exports = router;
