// routes/roomRoutes.js
const express = require('express');
const router = express.Router();
const roomController = require('../controllers/roomController');
const { protect, isAdmin } = require('../middleware/authMiddleware');

// Fetch rooms listing (students and admins can read)
router.get('/', protect, roomController.getAllRooms);
router.get('/:roomNumber/layout', protect, roomController.getRoomLayout);

// Student booking route
router.post('/book', protect, roomController.studentBookBed);

// Admin-only modification routes
router.post('/allocate', protect, isAdmin, roomController.allocateBed);
router.post('/transfer', protect, isAdmin, roomController.transferStudent);
router.post('/release', protect, isAdmin, roomController.releaseBed);
router.post('/lock', protect, isAdmin, roomController.lockBed);

module.exports = router;
