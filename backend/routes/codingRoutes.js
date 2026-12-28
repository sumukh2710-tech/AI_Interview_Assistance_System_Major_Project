const express = require('express');
const { authenticate, requireDatabase } = require('../middleware/auth');
const { codeExecLimiter } = require('../middleware/rateLimit');
const codingController = require('../controllers/codingController');

const router = express.Router();

router.use(requireDatabase, authenticate);
router.get('/problems', codingController.listProblems);
router.get('/problems/:id', codingController.getProblemById);
router.post('/run', codeExecLimiter, codingController.runCode);
router.post('/submit', codeExecLimiter, codingController.submitCode);
router.get('/submissions', codingController.getMySubmissions);

module.exports = router;
