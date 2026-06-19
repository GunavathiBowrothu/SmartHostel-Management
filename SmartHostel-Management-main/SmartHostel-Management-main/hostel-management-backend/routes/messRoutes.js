// routes/messRoutes.js
const express = require('express');
const router = express.Router();
const messController = require('../controllers/messController');
const { protect, isAdmin } = require('../middleware/authMiddleware');

// Menu retrieval (students and admins can access)
router.get('/menu', protect, messController.getMenu);

// Admin-only: update weekly mess menu
router.put('/menu', protect, isAdmin, messController.updateMenu);

// Student-only: submit food feedback
router.post('/feedback', protect, messController.submitFeedback);

// Admin-only: retrieve feedback ratings and comments analytics
router.get('/feedback/analytics', protect, isAdmin, messController.getFeedbackAnalytics);

module.exports = router;
