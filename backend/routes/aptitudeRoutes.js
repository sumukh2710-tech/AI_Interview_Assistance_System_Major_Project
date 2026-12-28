const express = require('express');
const { authenticate, requireDatabase } = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimit');
const aptitudeController = require('../controllers/aptitudeController');

const router = express.Router();

router.use(requireDatabase, authenticate);
router.get('/meta', aptitudeController.getMeta);
router.post('/attempts/start', aptitudeController.startAttempt);
router.post('/attempts/:attemptId/submit', aptitudeController.submitAttempt);
router.get('/attempts/history', aptitudeController.getAttemptHistory);
router.get('/questions/:questionId/explain', aiLimiter, aptitudeController.explainQuestion);

module.exports = router;
