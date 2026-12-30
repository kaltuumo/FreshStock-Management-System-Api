
const express = require('express');
const router = express.Router();

const upload = require('../middlewares/upload');

const {
  createUser,
  getUsers,
  updateUser,
  deleteUser,
  loginUser,
} = require('../controllers/usersController');

router.post('/create-user', upload.single('avatar'), createUser);

router.get('/all-users', getUsers);

router.put('/update-user/:id', upload.single('avatar'), updateUser);

router.delete('/delete-user/:id', deleteUser);

router.post('/login', loginUser);

module.exports = router;
