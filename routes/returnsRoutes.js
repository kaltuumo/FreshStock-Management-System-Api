const express = require('express');
const returnsController = require('../controllers/returnsController');
const router = express.Router();

router.post('/create-return', returnsController.createReturn);
router.get('/all-returns', returnsController.getReturns);
router.get('/export-csv', returnsController.exportReturnsCsv);
router.put('/update-return/:id', returnsController.updateReturn);
router.delete('/delete-return/:id', returnsController.deleteReturn);

module.exports = router;