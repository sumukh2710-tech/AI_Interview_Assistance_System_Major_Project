const express = require('express');
const { authenticate, requireDatabase } = require('../middleware/auth');
const { uploadResume } = require('../middleware/upload');
const { aiLimiter } = require('../middleware/rateLimit');
const resumeController = require('../controllers/resumeController');

const router = express.Router();

router.use(requireDatabase, authenticate);
router.post('/analyze', aiLimiter, uploadResume.single('resume'), resumeController.uploadAndAnalyze);
router.post('/:resumeId/reanalyze', aiLimiter, resumeController.reanalyzeResume);
router.get('/latest', resumeController.getLatestAnalysis);
router.get('/history', resumeController.getAnalysisHistory);

module.exports = router;
