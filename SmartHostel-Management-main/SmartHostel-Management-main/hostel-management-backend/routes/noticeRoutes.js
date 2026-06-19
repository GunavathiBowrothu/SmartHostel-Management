// routes/noticeRoutes.js
const express = require('express');
const router = express.Router();
const noticeController = require('../controllers/noticeController');
const { protect, isAdmin } = require('../middleware/authMiddleware');

// Fetch notices (available to all authenticated users)
router.get('/', protect, noticeController.getNotices);

// Admin notice management routes
router.post('/', protect, isAdmin, noticeController.createNotice);
router.put('/:id/pin', protect, isAdmin, noticeController.togglePin);
router.delete('/:id', protect, isAdmin, noticeController.deleteNotice);

module.exports = router;
