// routes/paymentRoutes.js
const express = require('express');
const router = express.Router();
const { 
  submitPayment, 
  getAllPayments, 
  updatePaymentStatus,
  getMyPayments,
  getPaymentById
} = require('../controllers/paymentController');
const { protect, isAdmin } = require('../middleware/authMiddleware');
const upload = require('../config/upload');

// Student-specific payments history
router.get('/my', protect, getMyPayments);

// Individual receipt details
router.get('/:id', protect, getPaymentById);

// Fee submission
router.post('/submit', protect, upload, submitPayment);

// Admin operations
router.get('/', protect, isAdmin, getAllPayments); 
router.put('/:id/status', protect, isAdmin, updatePaymentStatus);

module.exports = router;