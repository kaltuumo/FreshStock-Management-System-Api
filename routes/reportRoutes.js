const express = require('express');
const reportController = require('../controllers/reportController');
const router = express.Router();

router.post('/create-report', reportController.createReport);
router.get('/all-reports', reportController.getReports);
router.get('/summary', reportController.getSummaryReport);
router.put('/update-report/:id', reportController.updateReport);
router.delete('/delete-report/:id', reportController.deleteReport);

module.exports = router;
