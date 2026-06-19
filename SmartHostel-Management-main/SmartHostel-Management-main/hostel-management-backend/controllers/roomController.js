// controllers/roomController.js
const db = require('../config/db');

// Get all rooms and their beds
exports.getAllRooms = async (req, res) => {
  try {
    const sql = `
      SELECT r.id AS room_id, r.room_number, r.room_type, r.monthly_fee, r.status AS room_status,
             b.id AS bed_id, b.bed_code, b.status AS bed_status, b.student_id,
             u.name AS student_name, u.email AS student_email
      FROM rooms r
      LEFT JOIN beds b ON r.id = b.room_id
      LEFT JOIN users u ON b.student_id = u.id
      ORDER BY r.room_number ASC, b.bed_code ASC
    `;
    const [rows] = await db.query(sql);

    // Group rows by room
    const roomsMap = {};
    rows.forEach(row => {
      if (!roomsMap[row.room_id]) {
        roomsMap[row.room_id] = {
          id: row.room_id,
          room_number: row.room_number,
          room_type: row.room_type,
          monthly_fee: row.monthly_fee,
          status: row.room_status,
          beds: []
        };
      }
      if (row.bed_id) {
        roomsMap[row.room_id].beds.push({
          id: row.bed_id,
          bed_code: row.bed_code,
          status: row.bed_status,
          student: row.student_id ? {
            id: row.student_id,
            name: row.student_name,
            email: row.student_email
          } : null
        });
      }
    });

    const roomsList = Object.values(roomsMap);
    return res.json(roomsList);
  } catch (error) {
    console.error('❌ Get All Rooms Error:', error);
    return res.status(500).json({ message: 'Internal server error fetching rooms' });
  }
};

// Allocate a bed to a student
exports.allocateBed = async (req, res) => {
  const { studentId, bedId } = req.body;

  if (!studentId || !bedId) {
    return res.status(400).json({ message: 'Please provide both studentId and bedId' });
  }

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // 1. Verify if the student exists and is indeed a student
    const [userCheck] = await connection.query('SELECT role FROM users WHERE id = ?', [studentId]);
    if (userCheck.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Student not found' });
    }
    if (userCheck[0].role !== 'student') {
      await connection.rollback();
      return res.status(400).json({ message: 'Cannot allocate bed to an administrative user' });
    }

    // 2. Check if student already has a bed allocated
    const [studentAllocation] = await connection.query(
      'SELECT id, bed_code FROM beds WHERE student_id = ?',
      [studentId]
    );
    if (studentAllocation.length > 0) {
      await connection.rollback();
      return res.status(400).json({ 
        message: 'Student already has an active bed allocation. Use transfer route instead.' 
      });
    }

    // 3. Check if the target bed is vacant and active
    const [bedCheck] = await connection.query(
      `SELECT b.status, r.status as room_status FROM beds b 
       JOIN rooms r ON b.room_id = r.id 
       WHERE b.id = ? FOR UPDATE`,
      [bedId]
    );
    if (bedCheck.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Bed not found' });
    }
    if (bedCheck[0].status !== 'vacant' && bedCheck[0].status !== 'pending') {
      await connection.rollback();
      return res.status(400).json({ message: `Bed is currently in status: ${bedCheck[0].status}` });
    }
    if (bedCheck[0].room_status !== 'active') {
      await connection.rollback();
      return res.status(400).json({ message: 'Cannot allocate bed in a room that is inactive or under maintenance' });
    }

    // 4. Update the bed allocation
    await connection.query(
      'UPDATE beds SET status = ?, student_id = ? WHERE id = ?',
      ['occupied', studentId, bedId]
    );

    // 5. Create activity log
    await connection.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'Bed Allocation', `Allocated Bed ID ${bedId} to Student ID ${studentId}`]
    );

    // 6. Push notification
    await connection.query(
      'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
      [studentId, 'Room Allocated 🎉', 'An administrator has assigned you a room bed space.', 'allocation']
    );

    await connection.commit();
    return res.json({ message: 'Bed allocated successfully' });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('❌ Allocate Bed Transaction Error:', error);
    return res.status(500).json({ message: 'Server error during allocation' });
  } finally {
    if (connection) connection.release();
  }
};

// Transfer student to another bed
exports.transferStudent = async (req, res) => {
  const { studentId, newBedId } = req.body;

  if (!studentId || !newBedId) {
    return res.status(400).json({ message: 'Please provide studentId and newBedId' });
  }

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // 1. Verify target bed is vacant
    const [bedCheck] = await connection.query(
      'SELECT status, bed_code FROM beds WHERE id = ? FOR UPDATE',
      [newBedId]
    );
    if (bedCheck.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'New bed not found' });
    }
    if (bedCheck[0].status !== 'vacant') {
      await connection.rollback();
      return res.status(400).json({ message: 'Target bed is not vacant' });
    }

    // 2. Find student\'s current bed
    const [currentBedCheck] = await connection.query(
      'SELECT id, bed_code FROM beds WHERE student_id = ? FOR UPDATE',
      [studentId]
    );
    if (currentBedCheck.length === 0) {
      await connection.rollback();
      return res.status(400).json({ message: 'Student does not have any active room allocations.' });
    }

    const oldBedId = currentBedCheck[0].id;

    // 3. Release old bed
    await connection.query(
      'UPDATE beds SET status = ?, student_id = NULL WHERE id = ?',
      ['vacant', oldBedId]
    );

    // 4. Occupy new bed
    await connection.query(
      'UPDATE beds SET status = ?, student_id = ? WHERE id = ?',
      ['occupied', studentId, newBedId]
    );

    // 5. Create activity log
    await connection.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'Bed Transfer', `Transferred Student ID ${studentId} from Bed ID ${oldBedId} to Bed ID ${newBedId}`]
    );

    // 6. Push notification
    await connection.query(
      'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
      [studentId, 'Bed Transfer Approved 🔄', `You have been transferred from Bed ${currentBedCheck[0].bed_code} to Bed ${bedCheck[0].bed_code}.`, 'allocation']
    );

    await connection.commit();
    return res.json({ message: 'Student transferred successfully' });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('❌ Transfer Bed Transaction Error:', error);
    return res.status(500).json({ message: 'Server error during student transfer' });
  } finally {
    if (connection) connection.release();
  }
};

// Release a student from a bed (Check-out)
exports.releaseBed = async (req, res) => {
  const { bedId } = req.body;

  if (!bedId) {
    return res.status(400).json({ message: 'Please provide bedId' });
  }

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    const [bedCheck] = await connection.query(
      'SELECT student_id, bed_code FROM beds WHERE id = ? FOR UPDATE',
      [bedId]
    );
    if (bedCheck.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Bed record not found' });
    }

    const studentId = bedCheck[0].student_id;
    if (!studentId) {
      await connection.rollback();
      return res.status(400).json({ message: 'Bed is already vacant' });
    }

    // 1. Release bed
    await connection.query(
      'UPDATE beds SET status = ?, student_id = NULL WHERE id = ?',
      ['vacant', bedId]
    );

    // 2. Create activity log
    await connection.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'Bed Released', `Released Bed ID ${bedId} (previously held by Student ID ${studentId})`]
    );

    // 3. Push notification
    await connection.query(
      'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
      [studentId, 'Room Checkout Completed 🚪', 'Your room allocation has been released. Thank you for staying!', 'allocation']
    );

    await connection.commit();
    return res.json({ message: 'Bed released/checked out successfully' });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('❌ Release Bed Transaction Error:', error);
    return res.status(500).json({ message: 'Server error during bed release' });
  } finally {
    if (connection) connection.release();
  }
};

// Lock/unlock a bed or toggle maintenance mode
exports.lockBed = async (req, res) => {
  const { bedId, action } = req.body; // action = 'lock' (maintenance) or 'unlock' (vacant)

  if (!bedId || !action || !['lock', 'unlock'].includes(action)) {
    return res.status(400).json({ message: 'Please provide bedId and action ("lock" or "unlock")' });
  }

  try {
    const targetStatus = action === 'lock' ? 'maintenance' : 'vacant';
    
    // Ensure bed is not occupied if locking
    if (action === 'lock') {
      const [bedCheck] = await db.query('SELECT status, student_id FROM beds WHERE id = ?', [bedId]);
      if (bedCheck.length === 0) {
        return res.status(404).json({ message: 'Bed not found' });
      }
      if (bedCheck[0].student_id) {
        return res.status(400).json({ message: 'Cannot lock a bed that is currently occupied' });
      }
    }

    await db.query('UPDATE beds SET status = ? WHERE id = ?', [targetStatus, bedId]);

    // Log activity
    await db.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'Bed Status Toggle', `Bed ID ${bedId} updated to ${targetStatus}`]
    );

    return res.json({ message: `Bed status updated to ${targetStatus}` });
  } catch (error) {
    console.error('❌ Lock Bed Error:', error);
    return res.status(500).json({ message: 'Server error modifying bed status' });
  }
};

// Get flat coordinates layout for a specific room
exports.getRoomLayout = async (req, res) => {
  const { roomNumber } = req.params;

  try {
    // 1. Fetch room details
    const [roomRows] = await db.query(
      'SELECT id, room_number, room_type, status AS room_status FROM rooms WHERE room_number = ?',
      [roomNumber]
    );

    if (roomRows.length === 0) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const room = roomRows[0];

    // 2. Fetch all layout assets of this room
    const sql = `
      SELECT 
        ra.id AS id,
        ra.asset_type,
        ra.label,
        ra.x_coord,
        ra.y_coord,
        ra.width,
        ra.height,
        ra.bed_id,
        b.bed_code,
        b.status AS bed_status,
        b.student_id,
        u.name AS student_name,
        u.email AS student_email
      FROM room_assets ra
      LEFT JOIN beds b ON ra.bed_id = b.id
      LEFT JOIN users u ON b.student_id = u.id
      WHERE ra.room_id = ?
      ORDER BY ra.y_coord ASC, ra.x_coord ASC
    `;
    const [assets] = await db.query(sql, [room.id]);

    // 3. Construct flat JSON payload
    const flatAssets = assets.map(asset => ({
      id: asset.id,
      room_number: room.room_number,
      room_type: room.room_type,
      room_status: room.room_status,
      asset_type: asset.asset_type,
      label: asset.label,
      x_coord: asset.x_coord,
      y_coord: asset.y_coord,
      width: asset.width,
      height: asset.height,
      bed_id: asset.bed_id,
      bed_code: asset.bed_code,
      bed_status: asset.bed_status,
      student_id: asset.student_id,
      student_name: asset.student_name,
      student_email: asset.student_email
    }));

    return res.json(flatAssets);
  } catch (error) {
    console.error('❌ Get Room Layout Error:', error);
    return res.status(500).json({ message: 'Internal server error fetching room layout' });
  }
};

// Student self-booking of a vacant bed
exports.studentBookBed = async (req, res) => {
  const studentId = req.user.id;
  const { bedId } = req.body;

  if (!bedId) {
    return res.status(400).json({ message: 'Please provide bedId' });
  }

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // 1. Check if student already has a bed allocated
    const [studentAllocation] = await connection.query(
      'SELECT id, bed_code FROM beds WHERE student_id = ?',
      [studentId]
    );
    if (studentAllocation.length > 0) {
      await connection.rollback();
      return res.status(400).json({ 
        message: 'You already have an active bed allocation.' 
      });
    }

    // 2. Check if student has a completed payment
    const [paymentCheck] = await connection.query(
      "SELECT room_type FROM payments WHERE user_id = ? AND status = 'completed' LIMIT 1",
      [studentId]
    );
    if (paymentCheck.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        message: 'No approved fee payment found. Please submit your payment first.'
      });
    }
    const paidRoomType = paymentCheck[0].room_type;

    // 3. Check if target bed is vacant and room type matches paid room type
    const [bedCheck] = await connection.query(
      `SELECT b.id, b.status, b.bed_code, r.room_number, r.room_type, r.status AS room_status 
       FROM beds b
       JOIN rooms r ON b.room_id = r.id
       WHERE b.id = ? FOR UPDATE`,
      [bedId]
    );
    if (bedCheck.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Bed not found' });
    }
    
    const bed = bedCheck[0];
    if (bed.status !== 'vacant') {
      await connection.rollback();
      return res.status(400).json({ message: 'This bed is no longer vacant.' });
    }
    if (bed.room_status !== 'active') {
      await connection.rollback();
      return res.status(400).json({ message: 'This room is currently under maintenance or inactive.' });
    }
    if (bed.room_type !== paidRoomType) {
      await connection.rollback();
      return res.status(400).json({ 
        message: `Your payment was for a ${paidRoomType.replace('-', ' ')} room, but you selected a bed in a ${bed.room_type.replace('-', ' ')} room.`
      });
    }

    // 4. Perform the booking
    await connection.query(
      'UPDATE beds SET status = ?, student_id = ? WHERE id = ?',
      ['occupied', studentId, bedId]
    );

    // 5. Create activity log
    await connection.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [studentId, 'Bed Booking', `Booked Bed ID ${bedId} in Room ${bed.room_number}`]
    );

    // 6. Push notification
    await connection.query(
      'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
      [studentId, 'Bed Booked Successfully 🎉', `You have successfully booked Bed ${bed.bed_code} in Room ${bed.room_number}.`, 'allocation']
    );

    await connection.commit();
    return res.json({ message: 'Bed booked successfully', roomNumber: bed.room_number, bedCode: bed.bed_code });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('❌ Student Bed Booking Transaction Error:', error);
    return res.status(500).json({ message: 'Server error during booking' });
  } finally {
    if (connection) connection.release();
  }
};
