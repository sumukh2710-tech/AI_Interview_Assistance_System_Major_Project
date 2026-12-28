const express = require('express');
const { authenticate, requireDatabase } = require('../middleware/auth');
const authController = require('../controllers/authController');

const router = express.Router();

router.use(requireDatabase);
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/firebase-sync', authenticate, authController.syncFirebaseUser);
router.get('/me', authenticate, authController.getMe);
router.put('/profile', authenticate, authController.updateProfile);

module.exports = router;
