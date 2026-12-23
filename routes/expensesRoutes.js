const express = require('express');
const expensesController = require('../controllers/expensesController');
const router = express.Router();

router.post('/create-expense', expensesController.createExpense);
router.get('/all-expenses', expensesController.getExpenses);
router.put('/update-expense/:id', expensesController.updateExpense);
router.delete('/delete-expense/:id', expensesController.deleteExpense);

module.exports = router;
