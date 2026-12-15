import 'dotenv/config';
import express from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import mysql from 'mysql2/promise';

const app = express();
const port = process.env.PORT || 3001;
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME || 'nestlink',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  waitForConnections: true,
  connectionLimit: 5,
});

app.use(express.json());

async function query(sql, values = []) {
  const [rows] = await pool.execute(sql, values);
  return rows;
}

function safeUser(row) {
  const { password_hash, ...user } = row;
  return user;
}

function userId(req) {
  const value = Number(req.headers['x-user-id']);
  if (!Number.isInteger(value) || value < 1) throw new Error('Send x-user-id for this MySQL demo request.');
  return value;
}

app.get('/api/health', async (_req, res) => {
  try { await query('SELECT 1'); res.json({ ok: true, database: 'mysql' }); } catch (error) { res.status(503).json({ ok: false, message: error.message }); }
});

app.post('/api/auth/register', async (req, res, next) => {
  try {
    const { fullName, email, password, phone = '', unitNumber } = req.body;
    if (![fullName, email, password, unitNumber].every((value) => String(value || '').trim())) return res.status(400).json({ message: 'Complete all required fields.' });
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await query('INSERT INTO users (full_name, email, password_hash, phone, unit_number) VALUES (?, ?, ?, ?, ?)', [fullName.trim(), email.trim().toLowerCase(), passwordHash, phone.trim(), unitNumber.trim().toUpperCase()]);
    const user = (await query('SELECT * FROM users WHERE user_id = ?', [result.insertId]))[0];
    res.status(201).json({ token: crypto.randomUUID(), user: safeUser(user) });
  } catch (error) { next(error); }
});

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const user = (await query('SELECT * FROM users WHERE email = ?', [String(req.body.email || '').trim().toLowerCase()]))[0];
    if (!user || !(await bcrypt.compare(req.body.password || '', user.password_hash))) return res.status(401).json({ message: 'Incorrect email or password.' });
    res.json({ token: crypto.randomUUID(), user: safeUser(user) });
  } catch (error) { next(error); }
});

app.get('/api/mysql/summary', async (_req, res, next) => {
  try {
    const tables = ['users', 'notices', 'maintenance_requests', 'events', 'event_rsvps', 'facilities', 'amenity_bookings', 'charging_stations', 'charging_sessions', 'utility_bills', 'bill_payments', 'service_providers', 'nearby_places', 'marketplace_listings', 'visitor_passes', 'deliveries', 'community_posts', 'community_responses', 'polls', 'poll_options', 'poll_votes'];
    const result = {};
    for (const table of tables) result[table] = (await query(`SELECT COUNT(*) AS total FROM ${table}`))[0].total;
    res.json(result);
  } catch (error) { next(error); }
});

app.get('/api/mysql/maintenance', async (_req, res, next) => {
  try { res.json(await query('SELECT * FROM vw_open_maintenance ORDER BY request_id DESC')); } catch (error) { next(error); }
});

app.post('/api/mysql/maintenance', async (req, res, next) => {
  try {
    const id = userId(req); const { category, title, description, location, priority = 'Normal' } = req.body;
    const result = await query('INSERT INTO maintenance_requests (user_id, category, title, description, location, priority) VALUES (?, ?, ?, ?, ?, ?)', [id, category, title, description, location, priority]);
    res.status(201).json({ requestId: result.insertId });
  } catch (error) { next(error); }
});

app.get('/api/mysql/bills', async (req, res, next) => {
  try { res.json(await query('SELECT * FROM utility_bills WHERE user_id = ? ORDER BY due_date', [userId(req)])); } catch (error) { next(error); }
});

app.post('/api/mysql/bills/:billId/pay', async (req, res, next) => {
  try {
    const id = userId(req); const bill = (await query('SELECT * FROM utility_bills WHERE bill_id = ? AND user_id = ?', [req.params.billId, id]))[0];
    if (!bill || bill.bill_status === 'Paid') return res.status(400).json({ message: 'Bill is unavailable for payment.' });
    await query('INSERT INTO bill_payments (bill_id, user_id, amount, payment_method) VALUES (?, ?, ?, ?)', [bill.bill_id, id, bill.amount, req.body.paymentMethod || 'UPI']);
    res.json({ ok: true });
  } catch (error) { next(error); }
});

app.post('/api/mysql/bookings', async (req, res, next) => {
  try {
    const id = userId(req); const { facilityId, bookingDate, timeSlot, purpose } = req.body;
    await query('CALL reserve_amenity_slot(?, ?, ?, ?, ?)', [facilityId, id, bookingDate, timeSlot, purpose]);
    res.status(201).json({ ok: true });
  } catch (error) { next(error); }
});

app.use((error, _req, res, _next) => {
  const duplicate = error.code === 'ER_DUP_ENTRY';
  res.status(duplicate ? 409 : 500).json({ message: duplicate ? 'That record already exists.' : error.message });
});

app.listen(port, () => console.log(`NestLink MySQL API running on http://localhost:${port}`));
