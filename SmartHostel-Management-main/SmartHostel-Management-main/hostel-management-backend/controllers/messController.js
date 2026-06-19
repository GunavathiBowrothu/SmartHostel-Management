// controllers/messController.js
const db = require('../config/db');

// Get the weekly mess menu
exports.getMenu = async (req, res) => {
  try {
    const sql = `
      SELECT * FROM mess_menu 
      ORDER BY FIELD(day_of_week, 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')
    `;
    const [rows] = await db.query(sql);
    return res.json(rows);
  } catch (error) {
    console.error('❌ Get Mess Menu Error:', error);
    return res.status(500).json({ message: 'Internal server error fetching mess menu' });
  }
};

// Update mess menu for a day (Admin)
exports.updateMenu = async (req, res) => {
  const { dayOfWeek, breakfast, lunch, snacks, dinner } = req.body;

  if (!dayOfWeek || !breakfast || !lunch || !snacks || !dinner) {
    return res.status(400).json({ message: 'Please provide dayOfWeek, breakfast, lunch, snacks, and dinner' });
  }

  try {
    const sql = `
      INSERT INTO mess_menu (day_of_week, breakfast, lunch, snacks, dinner) 
      VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE breakfast = ?, lunch = ?, snacks = ?, dinner = ?
    `;
    await db.query(sql, [dayOfWeek, breakfast, lunch, snacks, dinner, breakfast, lunch, snacks, dinner]);

    // Push notification to all students
    const [students] = await db.query('SELECT id FROM users WHERE role = "student"');
    for (const student of students) {
      await db.query(
        'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
        [student.id, 'Mess Menu Updated 🍽️', `The mess menu for ${dayOfWeek} has been updated. Check it out!`, 'mess']
      );
    }

    return res.json({ message: `Mess menu for ${dayOfWeek} updated successfully` });
  } catch (error) {
    console.error('❌ Update Mess Menu Error:', error);
    return res.status(500).json({ message: 'Server error updating mess menu' });
  }
};

// Submit rating and feedback (Student)
exports.submitFeedback = async (req, res) => {
  const { mealType, rating, comments } = req.body;
  const studentId = req.user.id;

  if (!mealType || rating === undefined || rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'Please provide mealType (breakfast, lunch, snacks, dinner) and rating (1 to 5)' });
  }

  try {
    const sql = `
      INSERT INTO mess_feedback (student_id, meal_type, rating, comments) 
      VALUES (?, ?, ?, ?)
    `;
    await db.query(sql, [studentId, mealType, rating, comments || null]);
    return res.status(201).json({ message: 'Thank you for your feedback!' });
  } catch (error) {
    console.error('❌ Submit Mess Feedback Error:', error);
    return res.status(500).json({ message: 'Server error submitting feedback' });
  }
};

// Get feedback analytics (Admin)
exports.getFeedbackAnalytics = async (req, res) => {
  try {
    // 1. Get average rating by meal type
    const summarySql = `
      SELECT meal_type, ROUND(AVG(rating), 2) AS avg_rating, COUNT(*) AS total_feedbacks 
      FROM mess_feedback 
      GROUP BY meal_type
    `;
    const [summary] = await db.query(summarySql);

    // 2. Get list of recent feedback comments
    const listSql = `
      SELECT mf.*, u.name AS student_name 
      FROM mess_feedback mf 
      JOIN users u ON mf.student_id = u.id 
      ORDER BY mf.created_at DESC 
      LIMIT 100
    `;
    const [feedbacks] = await db.query(listSql);

    return res.json({
      summary,
      feedbacks
    });
  } catch (error) {
    console.error('❌ Get Mess Analytics Error:', error);
    return res.status(500).json({ message: 'Internal server error compiling food analytics' });
  }
};
