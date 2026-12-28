const express = require('express');
const { authenticate, requireDatabase } = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimit');
const interviewController = require('../controllers/interviewController');

const router = express.Router();

router.use(requireDatabase, authenticate);
router.post('/start', aiLimiter, interviewController.startSession);
router.post('/:sessionId/answer', aiLimiter, interviewController.submitAnswer);
router.post('/:sessionId/finish', aiLimiter, interviewController.finishSession);
router.get('/history', interviewController.getSessionHistory);
router.get('/:sessionId', interviewController.getSessionDetail);

module.exports = router;
