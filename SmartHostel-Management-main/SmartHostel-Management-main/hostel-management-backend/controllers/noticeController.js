// controllers/noticeController.js
const db = require('../config/db');

// Get all notices with optional search and category filters
exports.getNotices = async (req, res) => {
  const { search, category } = req.query;
  
  let sql = `
    SELECT n.*, u.name AS creator_name 
    FROM notice_board n 
    JOIN users u ON n.created_by = u.id
  `;
  const params = [];
  const conditions = [];

  if (category && ['general', 'hostel', 'fee', 'emergency', 'events'].includes(category)) {
    conditions.push('n.category = ?');
    params.push(category);
  }

  if (search) {
    conditions.push('(n.title LIKE ? OR n.content LIKE ?)');
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm);
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  // Pinned notices appear first, then sorted by newest
  sql += ' ORDER BY n.is_pinned DESC, n.created_at DESC';

  try {
    const [rows] = await db.query(sql, params);
    return res.json(rows);
  } catch (error) {
    console.error('❌ Get Notices Error:', error);
    return res.status(500).json({ message: 'Internal server error fetching notices' });
  }
};

// Create a new notice (Admin)
exports.createNotice = async (req, res) => {
  const { title, content, category, isPinned, attachmentUrl } = req.body;
  const adminId = req.user.id;

  if (!title || !content) {
    return res.status(400).json({ message: 'Please provide both title and content' });
  }

  try {
    const sql = `
      INSERT INTO notice_board (title, content, category, is_pinned, attachment_url, created_by) 
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    const pinnedVal = isPinned ? 1 : 0;
    const [result] = await db.query(sql, [
      title, 
      content, 
      category || 'general', 
      pinnedVal, 
      attachmentUrl || null, 
      adminId
    ]);
    const noticeId = result.insertId;

    // Push notification to all students
    const [students] = await db.query('SELECT id FROM users WHERE role = "student"');
    const briefTitle = title.length > 35 ? title.substring(0, 35) + '...' : title;
    
    for (const student of students) {
      await db.query(
        'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
        [
          student.id, 
          'New Announcement 📢', 
          `Notice published: "${briefTitle}"`, 
          'notice'
        ]
      );
    }

    return res.status(201).json({ message: 'Notice posted successfully', noticeId });
  } catch (error) {
    console.error('❌ Create Notice Error:', error);
    return res.status(500).json({ message: 'Server error publishing announcement' });
  }
};

// Pin/Unpin a notice (Admin)
exports.togglePin = async (req, res) => {
  const { id } = req.params;

  try {
    const [notice] = await db.query('SELECT is_pinned FROM notice_board WHERE id = ?', [id]);
    if (notice.length === 0) {
      return res.status(404).json({ message: 'Notice not found' });
    }

    const newPinState = notice[0].is_pinned ? 0 : 1;
    await db.query('UPDATE notice_board SET is_pinned = ? WHERE id = ?', [newPinState, id]);

    return res.json({ message: `Notice ${newPinState ? 'pinned' : 'unpinned'} successfully` });
  } catch (error) {
    console.error('❌ Toggle Notice Pin Error:', error);
    return res.status(500).json({ message: 'Server error modifying notice' });
  }
};

// Delete a notice (Admin)
exports.deleteNotice = async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await db.query('DELETE FROM notice_board WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Notice not found' });
    }
    return res.json({ message: 'Notice deleted successfully' });
  } catch (error) {
    console.error('❌ Delete Notice Error:', error);
    return res.status(500).json({ message: 'Server error removing notice' });
  }
};
