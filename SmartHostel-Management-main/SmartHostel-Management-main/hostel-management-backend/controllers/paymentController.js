// controllers/paymentController.js
const db = require('../config/db');

exports.getAllPayments = async (req, res) => {
  try {
    const sql = `
      SELECT p.id, p.room_type, p.amount, p.upi_ref_id, p.status, p.created_at, p.screenshot_url, u.name as student_name 
      FROM payments p 
      JOIN users u ON p.user_id = u.id 
      ORDER BY p.created_at DESC
    `;
    const [payments] = await db.query(sql);
    return res.json(payments);
  } catch (error) {
    console.error('💳 Get All Payments Error:', error);
    return res.status(500).json({ message: 'Internal server error fetching payments' });
  }
};

exports.getMyPayments = async (req, res) => {
  const userId = req.user.id;
  try {
    const sql = 'SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC';
    const [payments] = await db.query(sql, [userId]);
    return res.json(payments);
  } catch (error) {
    console.error('💳 Get My Payments Error:', error);
    return res.status(500).json({ message: 'Internal server error fetching user payments' });
  }
};

exports.getPaymentById = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  const userRole = req.user.role;

  try {
    const sql = `
      SELECT p.id, p.user_id, p.room_type, p.amount, p.upi_ref_id, p.status, p.created_at, p.screenshot_url, u.name as student_name 
      FROM payments p 
      JOIN users u ON p.user_id = u.id 
      WHERE p.id = ?
    `;
    const [payments] = await db.query(sql, [id]);

    if (payments.length === 0) {
      return res.status(404).json({ message: 'Receipt/Payment not found' });
    }

    const payment = payments[0];

    // Security Gate: Ensure users can only access their own receipts unless they are admins
    if (userRole !== 'admin' && payment.user_id !== userId) {
      return res.status(403).json({ message: 'Access denied to this payment details' });
    }

    return res.json(payment);
  } catch (error) {
    console.error('💳 Get Payment By ID Error:', error);
    return res.status(500).json({ message: 'Internal server error fetching receipt details' });
  }
};

exports.submitPayment = async (req, res) => {
  const { roomType, amount, upiRefId } = req.body;
  const userId = req.user.id;

  if (!req.file) {
    return res.status(400).json({ message: 'Please upload a screenshot of the payment' });
  }

  const screenshotUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;

  if (!roomType || !amount || !upiRefId) {
    return res.status(400).json({ message: 'Please provide all payment details: roomType, amount, and UPI Reference ID' });
  }

  const trimmedUpiRef = upiRefId.trim();

  // Validate UPI Transaction Reference ID (standard is usually 12 numeric digits)
  if (!/^\d{12}$/.test(trimmedUpiRef)) {
    return res.status(400).json({ message: 'Invalid UPI Transaction ID. It must be exactly a 12-digit number.' });
  }

  // Acquire a dedicated connection for Transaction flow control
  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // Verify duplicate transaction ref id under transactional safety
    const [duplicateCheck] = await connection.query(
      'SELECT id FROM payments WHERE upi_ref_id = ? FOR UPDATE',
      [trimmedUpiRef]
    );

    if (duplicateCheck.length > 0) {
      await connection.rollback();
      return res.status(400).json({ message: 'This UPI Reference ID has already been submitted' });
    }

    // Insert payment record
    const sql = 'INSERT INTO payments (user_id, room_type, amount, upi_ref_id, screenshot_url, status) VALUES (?, ?, ?, ?, ?, ?)';
    const [result] = await connection.query(sql, [userId, roomType, amount, trimmedUpiRef, screenshotUrl, 'pending']);
    const paymentId = result.insertId;

    // Log to payment history
    await connection.query(
      'INSERT INTO payment_history (payment_id, user_id, action, amount, status, notes) VALUES (?, ?, ?, ?, ?, ?)',
      [paymentId, userId, 'Submission', amount, 'pending', 'Fee screenshot submitted, awaiting warden verification']
    );

    // Create activity log
    await connection.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [userId, 'Fee Submission', `Submitted fee receipt for room type: ${roomType}, amount: ₹${amount}`]
    );

    await connection.commit();
    return res.status(201).json({ message: 'Payment submitted successfully. Awaiting admin verification.' });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    console.error('💸 Submit Payment Transaction Error:', error);
    return res.status(500).json({ message: 'Server error processing payment submission' });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

exports.updatePaymentStatus = async (req, res) => {
  const { status, notes } = req.body;
  const { id } = req.params;
  const adminId = req.user.id;

  if (!status || !['completed', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status provided. Options: completed, rejected' });
  }

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    const [paymentCheck] = await connection.query(
      'SELECT id, user_id, amount, room_type, status FROM payments WHERE id = ? FOR UPDATE',
      [id]
    );

    if (paymentCheck.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Payment record not found' });
    }

    const payment = paymentCheck[0];
    if (payment.status !== 'pending') {
      await connection.rollback();
      return res.status(400).json({ message: `This transaction has already been verified and is in status: ${payment.status}` });
    }

    // 1. Update payments status
    const sql = 'UPDATE payments SET status = ? WHERE id = ?';
    await connection.query(sql, [status, id]);

    // 2. Log to payment history
    await connection.query(
      'INSERT INTO payment_history (payment_id, user_id, action, amount, status, notes) VALUES (?, ?, ?, ?, ?, ?)',
      [id, payment.user_id, status === 'completed' ? 'Approval' : 'Rejection', payment.amount, status, notes || (status === 'completed' ? 'Transaction verified successfully.' : 'Rejected due to validation mismatch.')]
    );

    // 3. Auto-allocate bed if status is 'completed'
    if (status === 'completed') {
      // Check if student already has a bed
      const [existingBed] = await connection.query(
        'SELECT id FROM beds WHERE student_id = ?',
        [payment.user_id]
      );

      if (existingBed.length === 0) {
        // Find a vacant bed matching the room type (room_type is e.g. 5-sharing or 4-sharing)
        const [vacantBedCheck] = await connection.query(
          `SELECT b.id, b.bed_code, r.room_number 
           FROM beds b 
           JOIN rooms r ON b.room_id = r.id 
           WHERE b.status = 'vacant' AND r.room_type = ? 
           LIMIT 1 FOR UPDATE`,
          [payment.room_type]
        );

        if (vacantBedCheck.length > 0) {
          const targetBed = vacantBedCheck[0];

          // Allocate bed
          await connection.query(
            'UPDATE beds SET status = ?, student_id = ? WHERE id = ?',
            ['occupied', payment.user_id, targetBed.id]
          );

          // Push bed allocation notification
          await connection.query(
            'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
            [
              payment.user_id, 
              'Room Allocated 🎉', 
              `Your payment of ₹${payment.amount} has been verified! You have been automatically assigned Bed ${targetBed.bed_code} in Room ${targetBed.room_number}.`,
              'allocation'
            ]
          );

          // Activity log for auto allocation
          await connection.query(
            'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
            [adminId, 'Auto Bed Allocation', `Automatically allocated Bed ID ${targetBed.id} (Room ${targetBed.room_number}) to Student ID ${payment.user_id} upon fee approval`]
          );
        } else {
          // No beds available in category
          await connection.query(
            'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
            [
              payment.user_id, 
              'Fee Approved 💳', 
              `Your fee payment of ₹${payment.amount} was approved, but no vacant beds are currently available in the requested ${payment.room_type} room category. Please contact the warden.`,
              'allocation'
            ]
          );
        }
      } else {
        // Already has a bed
        await connection.query(
          'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
          [
            payment.user_id, 
            'Fee Approved 💳', 
            `Your payment of ₹${payment.amount} was approved. Your active room allocation remains unchanged.`,
            'payment'
          ]
        );
      }
    } else if (status === 'rejected') {
      // Push rejection notification
      await connection.query(
        'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
        [
          payment.user_id, 
          'Fee Rejected ❌', 
          `Your payment submission of ₹${payment.amount} was rejected. Reason: ${notes || 'Invalid transaction screenshot or UPI ID.'}`,
          'payment'
        ]
      );
    }

    // 4. Log admin action
    await connection.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [adminId, 'Verify Payment', `Verified payment ID ${id} as ${status}`]
    );

    await connection.commit();
    return res.json({ message: `Payment status updated to ${status}` });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    console.error('💸 Update Payment Status Transaction Error:', error);
    return res.status(500).json({ message: 'Server error updating payment status' });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};