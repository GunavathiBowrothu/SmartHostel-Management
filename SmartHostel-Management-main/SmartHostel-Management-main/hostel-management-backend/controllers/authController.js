// controllers/authController.js
const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Email regex pattern for validation
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

exports.registerUser = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Please enter all fields' });
  }

  const trimmedName = name.trim();
  const trimmedEmail = email.trim().toLowerCase();

  if (!EMAIL_REGEX.test(trimmedEmail)) {
    return res.status(400).json({ message: 'Please provide a valid email address' });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters long' });
  }

  try {
    const [userExists] = await db.query('SELECT id FROM users WHERE email = ?', [trimmedEmail]);
    if (userExists.length > 0) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Save the user (role defaults to 'student')
    await db.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [trimmedName, trimmedEmail, hashedPassword, 'student']
    );

    return res.status(201).json({ message: 'User registered successfully' });
  } catch (error) {
    console.error('📝 Register Error:', error);
    return res.status(500).json({ message: 'Internal server error during registration' });
  }
};

exports.loginUser = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Please enter all fields' });
  }

  const trimmedEmail = email.trim().toLowerCase();

  try {
    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [trimmedEmail]);
    if (users.length === 0) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const payload = {
      user: {
        id: user.id,
        role: user.role
      }
    };

    // Return token wrapping in Promise to avoid nested callback boilerplate
    const token = await new Promise((resolve, reject) => {
      jwt.sign(
        payload,
        process.env.JWT_SECRET,
        { expiresIn: '5h' },
        (err, generatedToken) => {
          if (err) reject(err);
          else resolve(generatedToken);
        }
      );
    });

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('🔑 Login Error:', error);
    return res.status(500).json({ message: 'Internal server error during login' });
  }
};

exports.getProfile = async (req, res) => {
  const userId = req.user.id;
  try {
    const [rows] = await db.query(
      'SELECT id, name, email, role, phone, emergency_contact, created_at FROM users WHERE id = ?',
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json(rows[0]);
  } catch (error) {
    console.error('👤 Get Profile Error:', error);
    return res.status(500).json({ message: 'Server error retrieving profile' });
  }
};

exports.updateProfile = async (req, res) => {
  const userId = req.user.id;
  const { name, phone, emergencyContact, currentPassword, newPassword } = req.body;

  if (!name) {
    return res.status(400).json({ message: 'Name field is required' });
  }

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // 1. Fetch current user record
    const [userRows] = await connection.query('SELECT * FROM users WHERE id = ? FOR UPDATE', [userId]);
    if (userRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'User not found' });
    }
    const user = userRows[0];

    // 2. Handle password change if requested
    let hashedPassword = user.password;
    if (newPassword) {
      if (!currentPassword) {
        await connection.rollback();
        return res.status(400).json({ message: 'Please provide current password to authorize password change' });
      }

      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        await connection.rollback();
        return res.status(400).json({ message: 'Incorrect current password' });
      }

      if (newPassword.length < 6) {
        await connection.rollback();
        return res.status(400).json({ message: 'New password must be at least 6 characters long' });
      }

      const salt = await bcrypt.genSalt(10);
      hashedPassword = await bcrypt.hash(newPassword, salt);
    }

    // 3. Update profile details
    await connection.query(
      'UPDATE users SET name = ?, phone = ?, emergency_contact = ?, password = ? WHERE id = ?',
      [name.trim(), phone ? phone.trim() : null, emergencyContact ? emergencyContact.trim() : null, hashedPassword, userId]
    );

    // 4. Activity log
    await connection.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [userId, 'Update Profile', 'Updated personal profile details']
    );

    await connection.commit();
    return res.json({ 
      message: 'Profile updated successfully',
      user: {
        id: user.id,
        name: name.trim(),
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('👤 Update Profile Error:', error);
    return res.status(500).json({ message: 'Server error updating profile' });
  } finally {
    if (connection) connection.release();
  }
};