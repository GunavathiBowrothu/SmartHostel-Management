// config/setupDb.js
const db = require('./db');
const bcrypt = require('bcryptjs');

async function setupDatabase() {
  console.log('🔄 Initializing database schema check...');
  
  try {
    // 1. Create rooms table
    await db.query(`
      CREATE TABLE IF NOT EXISTS rooms (
        id INT AUTO_INCREMENT PRIMARY KEY,
        room_number VARCHAR(50) NOT NULL UNIQUE,
        room_type ENUM('4-sharing', '5-sharing') NOT NULL,
        monthly_fee DECIMAL(10,2) NOT NULL,
        status ENUM('active', 'maintenance', 'inactive') DEFAULT 'active'
      )
    `);
    console.log('✅ Rooms table verified');

    // 2. Create beds table
    await db.query(`
      CREATE TABLE IF NOT EXISTS beds (
        id INT AUTO_INCREMENT PRIMARY KEY,
        room_id INT NOT NULL,
        bed_code VARCHAR(10) NOT NULL,
        status ENUM('vacant', 'occupied', 'reserved', 'maintenance', 'pending') DEFAULT 'vacant',
        student_id INT NULL,
        FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
        FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE SET NULL,
        UNIQUE KEY unique_room_bed (room_id, bed_code),
        INDEX idx_beds_room_id (room_id),
        INDEX idx_beds_student_id (student_id)
      )
    `);
    console.log('✅ Beds table verified');

    // 2.5 Create room_assets table
    await db.query(`
      CREATE TABLE IF NOT EXISTS room_assets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        room_id INT NOT NULL,
        asset_type ENUM('bed', 'wardrobe', 'desk', 'washroom', 'door', 'window') NOT NULL,
        label VARCHAR(50) NOT NULL,
        x_coord INT NOT NULL,
        y_coord INT NOT NULL,
        width INT NOT NULL,
        height INT NOT NULL,
        bed_id INT NULL,
        FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
        FOREIGN KEY (bed_id) REFERENCES beds(id) ON DELETE SET NULL,
        INDEX idx_assets_room_id (room_id),
        INDEX idx_assets_bed_id (bed_id)
      )
    `);
    console.log('✅ Room assets table verified');

    // 3. Create complaints table
    await db.query(`
      CREATE TABLE IF NOT EXISTS complaints (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT NOT NULL,
        room_id INT NULL,
        bed_id INT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        category ENUM('room', 'mess', 'wifi', 'electrical', 'plumbing', 'other') NOT NULL,
        image_url VARCHAR(255) NULL,
        status ENUM('open', 'assigned', 'in_progress', 'resolved', 'closed') DEFAULT 'open',
        assigned_staff VARCHAR(255) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE SET NULL,
        FOREIGN KEY (bed_id) REFERENCES beds(id) ON DELETE SET NULL,
        INDEX idx_complaints_student (student_id),
        INDEX idx_complaints_room (room_id),
        INDEX idx_complaints_bed (bed_id)
      )
    `);
    console.log('✅ Complaints table verified');

    // 4. Create complaint_updates table
    await db.query(`
      CREATE TABLE IF NOT EXISTS complaint_updates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        complaint_id INT NOT NULL,
        updated_by INT NOT NULL,
        status ENUM('open', 'assigned', 'in_progress', 'resolved', 'closed') NOT NULL,
        notes TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
        FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_complaint_updates_comp (complaint_id)
      )
    `);
    console.log('✅ Complaint updates table verified');

    // 5. Create notifications table
    await db.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        is_read BOOLEAN DEFAULT FALSE,
        type VARCHAR(50) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_notifications_user (user_id)
      )
    `);
    console.log('✅ Notifications table verified');

    // 6. Create mess_menu table
    await db.query(`
      CREATE TABLE IF NOT EXISTS mess_menu (
        id INT AUTO_INCREMENT PRIMARY KEY,
        day_of_week ENUM('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday') NOT NULL UNIQUE,
        breakfast VARCHAR(255) NOT NULL,
        lunch VARCHAR(255) NOT NULL,
        snacks VARCHAR(255) NOT NULL,
        dinner VARCHAR(255) NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Mess menu table verified');

    // 7. Create mess_feedback table
    await db.query(`
      CREATE TABLE IF NOT EXISTS mess_feedback (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT NOT NULL,
        meal_type ENUM('breakfast', 'lunch', 'snacks', 'dinner') NOT NULL,
        rating INT NOT NULL,
        comments TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_mess_feedback_student (student_id)
      )
    `);
    console.log('✅ Mess feedback table verified');

    // 8. Create notice_board table
    await db.query(`
      CREATE TABLE IF NOT EXISTS notice_board (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        category ENUM('general', 'hostel', 'fee', 'emergency', 'events') DEFAULT 'general',
        is_pinned BOOLEAN DEFAULT FALSE,
        attachment_url VARCHAR(255) NULL,
        created_by INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_notice_board_by (created_by)
      )
    `);
    console.log('✅ Notice board table verified');

    // 9. Create payment_history table
    await db.query(`
      CREATE TABLE IF NOT EXISTS payment_history (
        id INT AUTO_INCREMENT PRIMARY KEY,
        payment_id INT NOT NULL,
        user_id INT NOT NULL,
        action VARCHAR(50) NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        status VARCHAR(50) NOT NULL,
        notes TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_payment_history_id (payment_id),
        INDEX idx_payment_history_user (user_id)
      )
    `);
    console.log('✅ Payment history table verified');

    // 10. Create activity_logs table
    await db.query(`
      CREATE TABLE IF NOT EXISTS activity_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NULL,
        action VARCHAR(255) NOT NULL,
        details TEXT NULL,
        ip_address VARCHAR(50) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_activity_logs_user (user_id)
      )
    `);
    console.log('✅ Activity logs table verified');

    // ---------------- SEED DATA ----------------

    // 1. Seed default Admin and Student
    const salt = await bcrypt.genSalt(10);
    let adminUserId = null;
    let studentUserId = null;

    // Check Admin
    const [adminCheck] = await db.query('SELECT id FROM users WHERE email = ?', ['admin@smarthostel.com']);
    if (adminCheck.length === 0) {
      const adminPass = await bcrypt.hash('adminpassword', salt);
      const [adminRes] = await db.query(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        ['System Warden Admin', 'admin@smarthostel.com', adminPass, 'admin']
      );
      adminUserId = adminRes.insertId;
      console.log('✅ Default admin seeded (admin@smarthostel.com / adminpassword)');
    } else {
      adminUserId = adminCheck[0].id;
    }

    // Check Student
    const [studentCheck] = await db.query('SELECT id FROM users WHERE email = ?', ['student@smarthostel.com']);
    if (studentCheck.length === 0) {
      const studentPass = await bcrypt.hash('studentpassword', salt);
      const [studentRes] = await db.query(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        ['John Doe', 'student@smarthostel.com', studentPass, 'student']
      );
      studentUserId = studentRes.insertId;
      console.log('✅ Default student seeded (student@smarthostel.com / studentpassword)');
    } else {
      studentUserId = studentCheck[0].id;
    }

    // 2. Seed Rooms & Beds
    const [roomsCheck] = await db.query('SELECT * FROM rooms');
    if (roomsCheck.length === 0) {
      console.log('🌱 Seeding rooms and beds...');
      const roomsData = [
        { room_number: '101', type: '4-sharing', fee: 5500.00 },
        { room_number: '102', type: '4-sharing', fee: 5500.00 },
        { room_number: '103', type: '4-sharing', fee: 5500.00 },
        { room_number: '104', type: '5-sharing', fee: 5000.00 },
        { room_number: '105', type: '5-sharing', fee: 5000.00 },
        { room_number: '201', type: '4-sharing', fee: 5500.00 },
        { room_number: '202', type: '4-sharing', fee: 5500.00 },
        { room_number: '203', type: '4-sharing', fee: 5500.00 },
        { room_number: '204', type: '5-sharing', fee: 5000.00 },
        { room_number: '205', type: '5-sharing', fee: 5000.00 }
      ];

      for (const r of roomsData) {
        const [rRes] = await db.query(
          'INSERT INTO rooms (room_number, room_type, monthly_fee) VALUES (?, ?, ?)',
          [r.room_number, r.type, r.fee]
        );
        const roomId = rRes.insertId;
        const numBeds = r.type === '4-sharing' ? 4 : 5;
        const bedLetters = ['A', 'B', 'C', 'D', 'E'];

        for (let i = 0; i < numBeds; i++) {
          let bedStatus = 'vacant';
          let assignedStudentId = null;

          // Let's allocate bed 101-A to our sample student
          if (r.room_number === '101' && bedLetters[i] === 'A') {
            bedStatus = 'occupied';
            assignedStudentId = studentUserId;
          }
          // Let's set bed 102-D as maintenance
          if (r.room_number === '102' && bedLetters[i] === 'D') {
            bedStatus = 'maintenance';
          }

          await db.query(
            'INSERT INTO beds (room_id, bed_code, status, student_id) VALUES (?, ?, ?, ?)',
            [roomId, bedLetters[i], bedStatus, assignedStudentId]
          );
        }
      }
      console.log('✅ Rooms and beds seeded');
    }

    // 3. Seed Mess Menu
    const [messCheck] = await db.query('SELECT * FROM mess_menu');
    if (messCheck.length === 0) {
      console.log('🌱 Seeding weekly mess menu...');
      const menu = [
        { day: 'Monday', bf: 'Idli, Sambar, Coconut Chutney', lunch: 'Rice, Dal Fry, Roti, Aloo Gobi, Curd', snacks: 'Samosa, Tea', dinner: 'Veg Pulao, Paneer Masala, Roti, Salad' },
        { day: 'Tuesday', bf: 'Puri Sabji, Tea', lunch: 'Rice, Rajma Chawal, Roti, Bhindi Bhurji, Butter Milk', snacks: 'Aloo Bonda, Coffee', dinner: 'Roti, Chicken Curry (Veg: Soya Chunks), Rice, Dal' },
        { day: 'Wednesday', bf: 'Aloo Paratha, Curd, Pickle', lunch: 'Rice, Egg Curry (Veg: Kadai Paneer), Roti, Mix Veg, Curd', snacks: 'Veg Cutlet, Tea', dinner: 'Jeera Rice, Yellow Dal, Roti, Baingan Bharta' },
        { day: 'Thursday', bf: 'Poha, Sev, Chutney', lunch: 'Rice, Chole Bhature, Aloo Beans, Curd', snacks: 'Onion Pakoda, Tea', dinner: 'Roti, Kadhai Paneer, Rice, Sambar' },
        { day: 'Friday', bf: 'Bread Butter/Jam, Omelette', lunch: 'Rice, Dal Tadka, Roti, Gobi Matar, Butter Milk', snacks: 'Sandwich, Tea', dinner: 'Biryani (Veg/Chicken), Raita, Gulab Jamun' },
        { day: 'Saturday', bf: 'Rava Upma, Coconut Chutney', lunch: 'Rice, Dal, Roti, Cabbage Sabji, Curd', snacks: 'Biscuits, Tea', dinner: 'Roti, Mix Veg, Rice, Rasam' },
        { day: 'Sunday', bf: 'Masala Dosa, Sambar', lunch: 'Special Veg Thali (Paneer, Dal Makhani, Rice, Butter Roti)', snacks: 'Kachori, Coffee', dinner: 'Roti, Aloo Dum, Rice, Dal, Ice Cream' }
      ];

      for (const m of menu) {
        await db.query(
          'INSERT INTO mess_menu (day_of_week, breakfast, lunch, snacks, dinner) VALUES (?, ?, ?, ?, ?)',
          [m.day, m.bf, m.lunch, m.snacks, m.dinner]
        );
      }
      console.log('✅ Mess menu seeded');
    }

    // 4. Seed Notice Board
    const [noticeCheck] = await db.query('SELECT * FROM notice_board');
    if (noticeCheck.length === 0) {
      console.log('🌱 Seeding notice board notices...');
      const notices = [
        { title: 'Welcome to SmartHostel Portal!', content: 'All residents are requested to register on the portal and verify their details. You can submit fee screenshots, file complaints, and view the mess menu here.', category: 'general', is_pinned: 1 },
        { title: 'Mess Timings & Code of Conduct', content: 'Breakfast: 7:30 AM - 9:00 AM\nLunch: 12:30 PM - 2:00 PM\nSnacks: 5:00 PM - 6:00 PM\nDinner: 8:00 PM - 9:30 PM\nPlease maintain hygiene and do not waste food.', category: 'hostel', is_pinned: 0 },
        { title: 'Fee Clearence Notice - Term 2', content: 'All term fees must be submitted and approved by June 30th to avoid a late fee of ₹500. Upload your receipts in the fee portal.', category: 'fee', is_pinned: 1 },
        { title: 'Emergency Contact Numbers Updated', content: 'Hostel Warden: +91 98765 43210\nSecurity Gate: +91 98765 43211\nLocal Clinic: +91 98765 43212', category: 'emergency', is_pinned: 0 }
      ];

      for (const n of notices) {
        await db.query(
          'INSERT INTO notice_board (title, content, category, is_pinned, created_by) VALUES (?, ?, ?, ?, ?)',
          [n.title, n.content, n.category, n.is_pinned, adminUserId]
        );
      }
      console.log('✅ Notices seeded');
    }

    // 5. Seed sample complaints
    const [complaintsCheck] = await db.query('SELECT * FROM complaints');
    if (complaintsCheck.length === 0) {
      console.log('🌱 Seeding complaints...');
      await db.query(
        `INSERT INTO complaints (student_id, room_id, bed_id, title, description, category, status, assigned_staff) 
         VALUES (?, 1, 1, 'Wi-Fi Speed Drop', 'Wi-Fi speeds are below 2Mbps in Room 101. It is extremely slow and disconnects frequently.', 'wifi', 'assigned', 'IT Staff Raj')`,
        [studentUserId]
      );
      console.log('✅ Complaints seeded');
    }

    // 6. Seed room layout assets
    const [assetsCheck] = await db.query('SELECT COUNT(*) AS count FROM room_assets');
    if (assetsCheck[0].count === 0) {
      console.log('🌱 Seeding room layout assets...');
      const [allRooms] = await db.query('SELECT * FROM rooms');
      for (const room of allRooms) {
        const [beds] = await db.query('SELECT id, bed_code FROM beds WHERE room_id = ? ORDER BY bed_code ASC', [room.id]);
        
        if (room.room_type === '4-sharing') {
          // Beds coordinates
          for (let i = 0; i < beds.length && i < 4; i++) {
            const bed = beds[i];
            const bedLabels = ['Bed 1', 'Bed 2', 'Bed 3', 'Bed 4'];
            const xCoords = [1, 3, 5, 7];
            await db.query(
              'INSERT INTO room_assets (room_id, asset_type, label, x_coord, y_coord, width, height, bed_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
              [room.id, 'bed', bedLabels[i], xCoords[i], 2, 2, 4, bed.id]
            );
          }
          // Static assets
          const staticAssets = [
            { type: 'desk', label: 'Desk', x: 9, y: 2, w: 4, h: 3 },
            { type: 'wardrobe', label: 'Wardrobe 1', x: 1, y: 6, w: 2, h: 2 },
            { type: 'wardrobe', label: 'Wardrobe 2', x: 3, y: 6, w: 2, h: 2 },
            { type: 'washroom', label: 'Washroom', x: 1, y: 9, w: 4, h: 3 },
            { type: 'wardrobe', label: 'Wardrobe 3', x: 5, y: 10, w: 2, h: 2 },
            { type: 'wardrobe', label: 'Wardrobe 4', x: 7, y: 10, w: 2, h: 2 },
            { type: 'window', label: 'Window', x: 1, y: 1, w: 12, h: 1 },
            { type: 'door', label: 'Door', x: 11, y: 11, w: 2, h: 2 }
          ];
          for (const sa of staticAssets) {
            await db.query(
              'INSERT INTO room_assets (room_id, asset_type, label, x_coord, y_coord, width, height, bed_id) VALUES (?, ?, ?, ?, ?, ?, ?, NULL)',
              [room.id, sa.type, sa.label, sa.x, sa.y, sa.w, sa.h]
            );
          }
        } else if (room.room_type === '5-sharing') {
          // Beds coordinates
          for (let i = 0; i < beds.length && i < 5; i++) {
            const bed = beds[i];
            const bedLabels = ['Bed 1', 'Bed 2', 'Bed 3', 'Bed 4', 'Bed 5'];
            const xCoords = [1, 3, 5, 7, 9];
            await db.query(
              'INSERT INTO room_assets (room_id, asset_type, label, x_coord, y_coord, width, height, bed_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
              [room.id, 'bed', bedLabels[i], xCoords[i], 2, 2, 4, bed.id]
            );
          }
          // Static assets
          const staticAssets = [
            { type: 'desk', label: 'Desk', x: 11, y: 2, w: 2, h: 4 },
            { type: 'wardrobe', label: 'Wardrobe 1', x: 1, y: 6, w: 2, h: 2 },
            { type: 'wardrobe', label: 'Wardrobe 2', x: 3, y: 6, w: 2, h: 2 },
            { type: 'washroom', label: 'Washroom', x: 1, y: 9, w: 4, h: 3 },
            { type: 'wardrobe', label: 'Wardrobe 3', x: 5, y: 10, w: 2, h: 2 },
            { type: 'wardrobe', label: 'Wardrobe 4', x: 7, y: 10, w: 2, h: 2 },
            { type: 'wardrobe', label: 'Wardrobe 5', x: 9, y: 10, w: 2, h: 2 },
            { type: 'window', label: 'Window', x: 1, y: 1, w: 12, h: 1 },
            { type: 'door', label: 'Door', x: 11, y: 11, w: 2, h: 2 }
          ];
          for (const sa of staticAssets) {
            await db.query(
              'INSERT INTO room_assets (room_id, asset_type, label, x_coord, y_coord, width, height, bed_id) VALUES (?, ?, ?, ?, ?, ?, ?, NULL)',
              [room.id, sa.type, sa.label, sa.x, sa.y, sa.w, sa.h]
            );
          }
        }
      }
      console.log('✅ Room layout assets seeded');
    }

    console.log('⚡ Database initialization completed successfully');
  } catch (error) {
    console.error('❌ Error initializing database:', error);
  }
}

module.exports = setupDatabase;
