// routes/complaintRoutes.js
const express = require('express');
const router = express.Router();
const complaintController = require('../controllers/complaintController');
const { protect, isAdmin } = require('../middleware/authMiddleware');
const complaintUpload = require('../middleware/complaintUpload');

// List complaints: admins get all, students get their own
router.get('/', protect, isAdmin, complaintController.getAllComplaints);
router.get('/my', protect, complaintController.getMyComplaints);

// Raise a complaint (with image upload)
router.post('/', protect, complaintUpload, complaintController.raiseComplaint);

// Update complaint status & view timeline history
router.put('/:id/status', protect, isAdmin, complaintController.updateComplaintStatus);
router.get('/:id/updates', protect, complaintController.getComplaintUpdates);

module.exports = router;
