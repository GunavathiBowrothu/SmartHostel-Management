// config/db.js
const mysql = require('mysql2');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 20, // Optimized limit for concurrency
  queueLimit: 0,
  idleTimeout: 60000, // Idle connections are released after 60s
  enableKeepAlive: true, // Prevent silent timeout drops
  keepAliveInitialDelay: 0
});

// Listen for connection events to verify healthy pool creation
pool.on('connection', (connection) => {
  console.log('⚡ New database connection established in pool');
});

// Establish global pool error handler to prevent unhandled database disconnect crashes
pool.on('error', (err) => {
  console.error('❌ Database Pool Error occurred:', err.message);
  if (err.code === 'PROTOCOL_CONNECTION_LOST') {
    console.error('⚠️ Database connection lost. Auto-reconnecting...');
  } else if (err.code === 'ER_CON_COUNT_ERROR') {
    console.error('⚠️ Database has too many active connections.');
  } else if (err.code === 'ECONNREFUSED') {
    console.error('⚠️ Database connection was refused.');
  }
});

module.exports = pool.promise();