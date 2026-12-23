const express = require('express');
const usersController = require('../controllers/usersController');
const router = express.Router();

router.post('/create-user', usersController.createUser);
router.post('/login', usersController.loginUser);
router.get('/all-users', usersController.getUsers);
router.put('/update-user/:id', usersController.updateUser);
router.delete('/delete-user/:id', usersController.deleteUser);

module.exports = router;