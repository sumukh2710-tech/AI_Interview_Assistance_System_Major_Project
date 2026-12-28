const express = require('express');
const { authenticate, requireDatabase } = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimit');
const reportController = require('../controllers/reportController');

const router = express.Router();

router.use(requireDatabase, authenticate);
router.post('/generate', aiLimiter, reportController.generateReport);
router.get('/latest', reportController.getLatestReport);
router.get('/history', reportController.getReportHistory);
router.get('/:reportId/pdf', reportController.downloadReportPdf);

module.exports = router;
