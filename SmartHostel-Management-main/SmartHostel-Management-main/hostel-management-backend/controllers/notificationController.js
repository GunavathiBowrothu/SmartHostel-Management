// controllers/notificationController.js
const db = require('../config/db');

// Get all notifications for the logged-in user
exports.getMyNotifications = async (req, res) => {
  const userId = req.user.id;
  try {
    const sql = 'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC';
    const [rows] = await db.query(sql, [userId]);
    return res.json(rows);
  } catch (error) {
    console.error('❌ Get Notifications Error:', error);
    return res.status(500).json({ message: 'Internal server error fetching notifications' });
  }
};

// Mark a single notification as read
exports.markAsRead = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const [result] = await db.query(
      'UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?',
      [id, userId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    return res.json({ message: 'Notification marked as read' });
  } catch (error) {
    console.error('❌ Mark Notification Read Error:', error);
    return res.status(500).json({ message: 'Server error updating notification status' });
  }
};

// Mark all user notifications as read
exports.markAllAsRead = async (req, res) => {
  const userId = req.user.id;

  try {
    await db.query(
      'UPDATE notifications SET is_read = TRUE WHERE user_id = ?',
      [userId]
    );
    return res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    console.error('❌ Mark All Read Error:', error);
    return res.status(500).json({ message: 'Server error updating all notifications' });
  }
};
