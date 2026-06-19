// controllers/adminController.js
const db = require('../config/db');
const bcrypt = require('bcryptjs');

// Fetch administrative statistics and charts data
exports.getDashboardAnalytics = async (req, res) => {
  try {
    // 1. Core student and room counts
    const [[{ total_students }]] = await db.query('SELECT COUNT(*) AS total_students FROM users WHERE role = "student"');
    const [[{ total_rooms }]] = await db.query('SELECT COUNT(*) AS total_rooms FROM rooms');
    const [[{ total_beds }]] = await db.query('SELECT COUNT(*) AS total_beds FROM beds');
    
    // 2. Bed status breakdown
    const [[{ occupied_beds }]] = await db.query('SELECT COUNT(*) AS occupied_beds FROM beds WHERE status = "occupied"');
    const [[{ vacant_beds }]] = await db.query('SELECT COUNT(*) AS vacant_beds FROM beds WHERE status = "vacant"');
    const [[{ pending_beds }]] = await db.query('SELECT COUNT(*) AS pending_beds FROM beds WHERE status = "pending"');
    const [[{ maintenance_beds }]] = await db.query('SELECT COUNT(*) AS maintenance_beds FROM beds WHERE status = "maintenance"');

    // 3. Complaint counts
    const [[{ total_complaints }]] = await db.query('SELECT COUNT(*) AS total_complaints FROM complaints');
    const [[{ pending_complaints }]] = await db.query("SELECT COUNT(*) AS pending_complaints FROM complaints WHERE status IN ('open', 'assigned', 'in_progress')");
    const [[{ resolved_complaints }]] = await db.query("SELECT COUNT(*) AS resolved_complaints FROM complaints WHERE status IN ('resolved', 'closed')");

    // 4. Financial totals
    const [[{ total_fees_collected }]] = await db.query('SELECT COALESCE(SUM(amount), 0) AS total_fees_collected FROM payments WHERE status = "completed"');
    const [[{ total_fees_pending }]] = await db.query('SELECT COALESCE(SUM(amount), 0) AS total_fees_pending FROM payments WHERE status = "pending"');

    // 5. Occupancy rate
    const occupancyPercentage = total_beds > 0 ? Math.round((occupied_beds / total_beds) * 100) : 0;

    // 6. Complaints category breakdown
    const [complaintBreakdown] = await db.query(`
      SELECT category, COUNT(*) AS count 
      FROM complaints 
      GROUP BY category
    `);

    // 7. Monthly fee collection trends (last 6 months)
    const [monthlyFeeTrends] = await db.query(`
      SELECT DATE_FORMAT(created_at, '%b %Y') AS month, SUM(amount) AS collected 
      FROM payments 
      WHERE status = 'completed' 
      GROUP BY DATE_FORMAT(created_at, '%Y-%m'), DATE_FORMAT(created_at, '%b %Y') 
      ORDER BY MIN(created_at) ASC 
      LIMIT 6
    `);

    // 8. Recent registrations
    const [recentRegistrations] = await db.query(`
      SELECT id, name, email, created_at 
      FROM users 
      WHERE role = 'student' 
      ORDER BY created_at DESC 
      LIMIT 5
    `);

    return res.json({
      stats: {
        total_students,
        total_rooms,
        total_beds,
        occupied_beds,
        vacant_beds,
        pending_beds,
        maintenance_beds,
        total_complaints,
        pending_complaints,
        resolved_complaints,
        total_fees_collected,
        total_fees_pending,
        occupancy_percentage: occupancyPercentage
      },
      complaint_breakdown: complaintBreakdown,
      monthly_fee_trends: monthlyFeeTrends,
      recent_registrations: recentRegistrations
    });
  } catch (error) {
    console.error('❌ Get Dashboard Analytics Error:', error);
    return res.status(500).json({ message: 'Internal server error compiling analytics' });
  }
};

// List and search all students
exports.getAllStudents = async (req, res) => {
  const { search } = req.query;
  try {
    let sql = `
      SELECT u.id, u.name, u.email, u.created_at, 
             b.bed_code, r.room_number, r.room_type,
             (SELECT status FROM payments WHERE user_id = u.id ORDER BY created_at DESC LIMIT 1) AS fee_status
      FROM users u
      LEFT JOIN beds b ON u.id = b.student_id
      LEFT JOIN rooms r ON b.room_id = r.id
      WHERE u.role = 'student'
    `;
    const params = [];

    if (search) {
      sql += ' AND (u.name LIKE ? OR u.email LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }

    sql += ' ORDER BY u.name ASC';

    const [students] = await db.query(sql, params);
    return res.json(students);
  } catch (error) {
    console.error('❌ Get All Students Error:', error);
    return res.status(500).json({ message: 'Internal server error fetching students list' });
  }
};

// List all wardens (admins)
exports.getAllWardens = async (req, res) => {
  try {
    const [wardens] = await db.query(
      'SELECT id, name, email, created_at FROM users WHERE role = "admin" ORDER BY name ASC'
    );
    return res.json(wardens);
  } catch (error) {
    console.error('❌ Get All Wardens Error:', error);
    return res.status(500).json({ message: 'Internal server error fetching wardens list' });
  }
};

// Create a new warden account (Admin)
exports.createWarden = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Please enter all fields' });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters long' });
  }

  try {
    const [userExists] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (userExists.length > 0) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    await db.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name.trim(), email.trim().toLowerCase(), hashedPassword, 'admin']
    );

    // Log action
    await db.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'Create Warden', `Created administrative warden account for ${email}`]
    );

    return res.status(201).json({ message: 'Warden account created successfully' });
  } catch (error) {
    console.error('❌ Create Warden Error:', error);
    return res.status(500).json({ message: 'Server error creating warden account' });
  }
};

// Delete a warden account (Admin)
exports.deleteWarden = async (req, res) => {
  const { id } = req.params;

  // Prevent self-deletion
  if (parseInt(id) === req.user.id) {
    return res.status(400).json({ message: 'Action denied: Cannot delete your own active administrator account' });
  }

  try {
    const [result] = await db.query('DELETE FROM users WHERE id = ? AND role = "admin"', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Warden account not found' });
    }

    // Log action
    await db.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'Delete Warden', `Deleted administrative warden account ID ${id}`]
    );

    return res.json({ message: 'Warden account deleted successfully' });
  } catch (error) {
    console.error('❌ Delete Warden Error:', error);
    return res.status(500).json({ message: 'Server error removing warden account' });
  }
};
