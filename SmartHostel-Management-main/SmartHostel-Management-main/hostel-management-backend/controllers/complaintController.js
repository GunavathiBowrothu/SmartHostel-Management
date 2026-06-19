// controllers/complaintController.js
const db = require('../config/db');

// Raise a new complaint (Student)
exports.raiseComplaint = async (req, res) => {
  const { title, description, category } = req.body;
  const studentId = req.user.id;

  if (!title || !description || !category) {
    return res.status(400).json({ message: 'Please provide title, description, and category' });
  }

  // Handle uploaded image file
  let imageUrl = null;
  if (req.file) {
    imageUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
  }

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // 1. Auto-fetch the student\'s active room and bed allocation
    const [allocation] = await connection.query(
      'SELECT room_id, id AS bed_id FROM beds WHERE student_id = ?',
      [studentId]
    );

    const roomId = allocation.length > 0 ? allocation[0].room_id : null;
    const bedId = allocation.length > 0 ? allocation[0].bed_id : null;

    // 2. Insert complaint record
    const [result] = await connection.query(
      `INSERT INTO complaints (student_id, room_id, bed_id, title, description, category, image_url, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, 'open')`,
      [studentId, roomId, bedId, title, description, category, imageUrl]
    );
    const complaintId = result.insertId;

    // 3. Create initial entry in complaint updates history
    await connection.query(
      `INSERT INTO complaint_updates (complaint_id, updated_by, status, notes) 
       VALUES (?, ?, 'open', 'Complaint submitted successfully')`,
      [complaintId, studentId]
    );

    // 4. Log activity
    await connection.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [studentId, 'Raise Complaint', `Submitted Complaint ID ${complaintId} under category ${category}`]
    );

    await connection.commit();
    return res.status(201).json({ 
      message: 'Complaint raised successfully', 
      complaintId 
    });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('❌ Raise Complaint Transaction Error:', error);
    return res.status(500).json({ message: 'Server error raising complaint' });
  } finally {
    if (connection) connection.release();
  }
};

// Get all complaints (Admin)
exports.getAllComplaints = async (req, res) => {
  try {
    const sql = `
      SELECT c.*, u.name AS student_name, u.email AS student_email, r.room_number, b.bed_code 
      FROM complaints c 
      JOIN users u ON c.student_id = u.id 
      LEFT JOIN rooms r ON c.room_id = r.id 
      LEFT JOIN beds b ON c.bed_id = b.id 
      ORDER BY c.created_at DESC
    `;
    const [rows] = await db.query(sql);
    return res.json(rows);
  } catch (error) {
    console.error('❌ Get All Complaints Error:', error);
    return res.status(500).json({ message: 'Internal server error fetching complaints' });
  }
};

// Get logged-in student\'s complaints (Student)
exports.getMyComplaints = async (req, res) => {
  const studentId = req.user.id;
  try {
    const sql = `
      SELECT c.*, r.room_number, b.bed_code 
      FROM complaints c 
      LEFT JOIN rooms r ON c.room_id = r.id 
      LEFT JOIN beds b ON c.bed_id = b.id 
      WHERE c.student_id = ? 
      ORDER BY c.created_at DESC
    `;
    const [rows] = await db.query(sql, [studentId]);
    return res.json(rows);
  } catch (error) {
    console.error('❌ Get My Complaints Error:', error);
    return res.status(500).json({ message: 'Internal server error fetching your complaints' });
  }
};

// Update complaint status & assign staff (Admin)
exports.updateComplaintStatus = async (req, res) => {
  const { id } = req.params;
  const { status, assignedStaff, notes } = req.body;
  const adminId = req.user.id;

  if (!status || !['open', 'assigned', 'in_progress', 'resolved', 'closed'].includes(status)) {
    return res.status(400).json({ message: 'Please provide a valid status: open, assigned, in_progress, resolved, closed' });
  }

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // 1. Lock and retrieve the complaint
    const [complaintCheck] = await connection.query(
      'SELECT student_id, title FROM complaints WHERE id = ? FOR UPDATE',
      [id]
    );
    if (complaintCheck.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Complaint not found' });
    }

    const { student_id, title } = complaintCheck[0];

    // 2. Update status and assigned staff
    const updateSql = `
      UPDATE complaints 
      SET status = ?, assigned_staff = ? 
      WHERE id = ?
    `;
    await connection.query(updateSql, [status, assignedStaff || null, id]);

    // 3. Log history update
    await connection.query(
      `INSERT INTO complaint_updates (complaint_id, updated_by, status, notes) 
       VALUES (?, ?, ?, ?)`,
      [id, adminId, status, notes || `Status updated to ${status}`]
    );

    // 4. Push student notification
    const notificationMsg = `Your complaint "${title}" status has been updated to "${status.replace('_', ' ')}"${
      assignedStaff ? ` and assigned to ${assignedStaff}` : ''
    }.`;
    
    await connection.query(
      'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
      [student_id, 'Complaint Update 📝', notificationMsg, 'complaint']
    );

    // 5. Activity logging
    await connection.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [adminId, 'Update Complaint', `Updated Complaint ID ${id} status to ${status}`]
    );

    await connection.commit();
    return res.json({ message: 'Complaint updated successfully' });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('❌ Update Complaint Status Transaction Error:', error);
    return res.status(500).json({ message: 'Server error updating complaint' });
  } finally {
    if (connection) connection.release();
  }
};

// Get timeline updates history for a specific complaint
exports.getComplaintUpdates = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  const userRole = req.user.role;

  try {
    // Security check: Verify the complaint belongs to the student (unless request is admin)
    const [complaintCheck] = await db.query('SELECT student_id FROM complaints WHERE id = ?', [id]);
    if (complaintCheck.length === 0) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    if (userRole !== 'admin' && complaintCheck[0].student_id !== userId) {
      return res.status(403).json({ message: 'Access denied: You do not own this complaint' });
    }

    const sql = `
      SELECT cu.*, u.name AS updater_name, u.role AS updater_role 
      FROM complaint_updates cu 
      JOIN users u ON cu.updated_by = u.id 
      WHERE cu.complaint_id = ? 
      ORDER BY cu.created_at ASC
    `;
    const [updates] = await db.query(sql, [id]);
    return res.json(updates);
  } catch (error) {
    console.error('❌ Get Complaint Updates Error:', error);
    return res.status(500).json({ message: 'Internal server error fetching complaint history' });
  }
};
