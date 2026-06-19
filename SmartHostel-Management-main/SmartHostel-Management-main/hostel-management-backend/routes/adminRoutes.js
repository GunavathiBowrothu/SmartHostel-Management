// routes/adminRoutes.js
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { protect, isAdmin } = require('../middleware/authMiddleware');

// All analytics, student, and warden operations require administrative authorization
router.get('/analytics', protect, isAdmin, adminController.getDashboardAnalytics);
router.get('/students', protect, isAdmin, adminController.getAllStudents);
router.get('/wardens', protect, isAdmin, adminController.getAllWardens);
router.post('/wardens', protect, isAdmin, adminController.createWarden);
router.delete('/wardens/:id', protect, isAdmin, adminController.deleteWarden);

module.exports = router;
