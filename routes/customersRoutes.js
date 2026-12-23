const express = require('express');
const customersController = require('../controllers/customersController');
const router = express.Router();

router.post('/create-customer', customersController.createCustomer);
router.get('/all-customers', customersController.getCustomers);
router.put('/update-customer/:id', customersController.updateCustomer);
router.delete('/delete-customer/:id', customersController.deleteCustomer);

module.exports = router;
