const express = require('express');
const { authenticate, requireRole, requireDatabase } = require('../middleware/auth');
const adminController = require('../controllers/adminController');

const router = express.Router();

// Strictly enforce admin role on ALL admin routes
router.use(requireDatabase, authenticate, requireRole('admin'));

router.get('/overview', adminController.getOverview);
router.get('/candidates', adminController.listCandidates);
router.patch('/candidates/:id/toggle-status', adminController.toggleCandidateStatus);
router.get('/resumes', adminController.listResumeAnalyses);

router.get('/aptitude/questions', adminController.listAptitudeQuestions);
router.post('/aptitude/questions', adminController.createAptitudeQuestion);
router.put('/aptitude/questions/:id', adminController.updateAptitudeQuestion);
router.delete('/aptitude/questions/:id', adminController.deleteAptitudeQuestion);

router.get('/coding/problems', adminController.listCodingProblems);
router.post('/coding/problems', adminController.createCodingProblem);
router.put('/coding/problems/:id', adminController.updateCodingProblem);
router.delete('/coding/problems/:id', adminController.deleteCodingProblem);
router.get('/coding/submissions', adminController.listCodingSubmissions);

router.get('/interviews', adminController.listInterviews);
router.get('/settings', adminController.getSettings);
router.put('/settings', adminController.updateSettings);

module.exports = router;
