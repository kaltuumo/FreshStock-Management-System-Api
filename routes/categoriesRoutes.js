const express = require('express');
const categoriesController = require('../controllers/categoriesController');
const router = express.Router();

router.post('/create-category', categoriesController.createCategory);
router.get('/all-categories', categoriesController.getCategories);
router.put('/update-category/:id', categoriesController.updateCategory);
router.delete('/delete-category/:id', categoriesController.deleteCategory);

module.exports = router;