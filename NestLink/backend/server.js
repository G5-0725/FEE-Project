import express from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, initializeDatabase } from './database.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = express();
const port = process.env.PORT || 3001;

app.use(express.json());

function cleanUser(user) {
  const { password_hash, ...safeUser } = user;
  return safeUser;
}

function createSession(userId) {
  const token = crypto.randomUUID();
  db.run('INSERT INTO sessions (token, user_id) VALUES (?, ?)', [token, userId]);
  return token;
}

function requireAuth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const user = token && db.one(`
    SELECT u.* FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token = ?
  `, [token]);
  if (!user) return res.status(401).json({ message: 'Please log in again.' });
  req.user = cleanUser(user);
  next();
}

function badRequest(res, message) {
  return res.status(400).json({ message });
}

function createStarterContent(user) {
  const userId = user.id;
  if (!db.one('SELECT id FROM utility_bills WHERE user_id = ? LIMIT 1', [userId])) {
    [
      ['Maintenance', 'Monthly maintenance', 4200, '2026-12-20', 'Society maintenance · December'],
      ['Water', 'Water supply bill', 720, '2026-12-18', 'Meter reading · 19.2 kL'],
      ['Electricity', 'Electricity bill', 1860, '2026-12-22', 'Meter reading · 218 kWh'],
    ].forEach((bill) => db.run('INSERT INTO utility_bills (user_id, category, title, amount, due_date, usage_detail) VALUES (?, ?, ?, ?, ?, ?)', [userId, ...bill]));
  }
  if (!db.one('SELECT id FROM maintenance_requests WHERE user_id = ? LIMIT 1', [userId])) {
    db.run('INSERT INTO maintenance_requests (user_id, category, title, description, location, priority, status, assigned_to) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [userId, 'Cleaning', 'Corridor cleaning request', 'Please schedule a quick clean-up near the lift lobby.', `Near ${user.unit_number}`, 'Normal', 'Assigned', 'Housekeeping team']);
  }
  if (!db.one('SELECT id FROM bookings WHERE user_id = ? LIMIT 1', [userId])) {
    db.run('INSERT OR IGNORE INTO bookings (facility_id, user_id, booking_date, time_slot, purpose) VALUES (?, ?, ?, ?, ?)', [2, userId, `2027-01-${String(10 + userId).padStart(2, '0')}`, '06:00 PM - 07:00 PM', 'Badminton session']);
  }
  if (!db.one('SELECT id FROM visitor_passes WHERE host_id = ? LIMIT 1', [userId])) {
    db.run('INSERT INTO visitor_passes (host_id, visitor_name, visitor_phone, visit_date, purpose, pass_code) VALUES (?, ?, ?, ?, ?, ?)', [userId, 'Family guest', '', '2026-12-18', 'Evening visit', `NL-${user.unit_number.replace(/\W/g, '')}-WELCOME`]);
  }
  if (!db.one('SELECT id FROM deliveries WHERE user_id = ? LIMIT 1', [userId])) {
    db.run('INSERT INTO deliveries (user_id, courier_name, description, received_at, status) VALUES (?, ?, ?, ?, ?)', [userId, 'BlueDart', 'Welcome kit delivery', 'Today · 5:20 PM', 'Received']);
  }
  if (!db.one('SELECT id FROM charging_payments WHERE user_id = ? LIMIT 1', [userId])) {
    db.run('INSERT INTO charging_payments (station_id, user_id, units, amount, payment_method) VALUES (?, ?, ?, ?, ?)', [1, userId, 8, 144, 'UPI']);
  }
  if (!db.one('SELECT event_id FROM event_rsvps WHERE user_id = ? LIMIT 1', [userId])) {
    const event = db.one('SELECT id FROM events ORDER BY event_date LIMIT 1');
    if (event) db.run('INSERT OR IGNORE INTO event_rsvps (event_id, user_id, status) VALUES (?, ?, ?)', [event.id, userId, 'Going']);
  }
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.post('/api/auth/register', async (req, res) => {
  const { fullName, email, password, phone = '', unitNumber } = req.body;
  if (![fullName, email, password, unitNumber].every((value) => String(value || '').trim())) {
    return badRequest(res, 'Name, email, password and flat number are required.');
  }
  if (String(password).length < 6) return badRequest(res, 'Password must have at least 6 characters.');
  if (db.one('SELECT id FROM users WHERE lower(email) = lower(?)', [email.trim()])) {
    return badRequest(res, 'An account already exists for this email.');
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const id = db.run(
    'INSERT INTO users (full_name, email, password_hash, phone, unit_number) VALUES (?, ?, ?, ?, ?)',
    [fullName.trim(), email.trim().toLowerCase(), passwordHash, phone.trim(), unitNumber.trim().toUpperCase()],
  );
  const user = db.one('SELECT * FROM users WHERE id = ?', [id]);
  createStarterContent(user);
  return res.status(201).json({ token: createSession(id), user: cleanUser(user) });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = db.one('SELECT * FROM users WHERE lower(email) = lower(?)', [String(email || '').trim()]);
  if (!user || !(await bcrypt.compare(password || '', user.password_hash))) {
    return res.status(401).json({ message: 'Incorrect email or password.' });
  }
  return res.json({ token: createSession(user.id), user: cleanUser(user) });
});

app.post('/api/auth/logout', requireAuth, (req, res) => {
  const token = req.headers.authorization.replace('Bearer ', '');
  db.run('DELETE FROM sessions WHERE token = ?', [token]);
  res.status(204).end();
});

app.get('/api/me', requireAuth, (req, res) => res.json(req.user));

app.get('/api/dashboard', requireAuth, (req, res) => {
  const notices = db.all(`
    SELECT n.*, u.full_name AS author, CASE WHEN nr.user_id IS NULL THEN 0 ELSE 1 END AS is_read
    FROM notices n
    LEFT JOIN users u ON u.id = n.created_by
    LEFT JOIN notice_reads nr ON nr.notice_id = n.id AND nr.user_id = ?
    ORDER BY n.id DESC LIMIT 3
  `, [req.user.id]);
  const events = db.all(`
    SELECT e.*, COUNT(er.user_id) AS rsvp_count,
      CASE WHEN mine.user_id IS NULL THEN 0 ELSE 1 END AS attending
    FROM events e
    LEFT JOIN event_rsvps er ON er.event_id = e.id AND er.status = 'Going'
    LEFT JOIN event_rsvps mine ON mine.event_id = e.id AND mine.user_id = ?
    GROUP BY e.id ORDER BY e.event_date LIMIT 3
  `, [req.user.id]);
  const summary = {
    openRequests: Number(db.one("SELECT COUNT(*) AS count FROM maintenance_requests WHERE user_id = ? AND status != 'Completed'", [req.user.id]).count),
    upcomingEvents: Number(db.one("SELECT COUNT(*) AS count FROM events WHERE event_date >= date('now')").count),
    myBookings: Number(db.one("SELECT COUNT(*) AS count FROM bookings WHERE user_id = ? AND status = 'Confirmed'", [req.user.id]).count),
    marketplaceItems: Number(db.one("SELECT COUNT(*) AS count FROM marketplace_listings WHERE status = 'Available'").count),
    openHelp: Number(db.one("SELECT COUNT(*) AS count FROM help_requests WHERE status = 'Open'").count),
  };
  const nextBooking = db.one(`
    SELECT b.*, f.name AS facility_name, f.location FROM bookings b
    JOIN facilities f ON f.id = b.facility_id
    WHERE b.user_id = ? AND b.status = 'Confirmed'
    ORDER BY b.booking_date, b.time_slot LIMIT 1
  `, [req.user.id]);
  res.json({ notices, events, summary, nextBooking });
});

app.get('/api/notices', requireAuth, (req, res) => {
  const notices = db.all(`
    SELECT n.*, u.full_name AS author, CASE WHEN nr.user_id IS NULL THEN 0 ELSE 1 END AS is_read
    FROM notices n
    LEFT JOIN users u ON u.id = n.created_by
    LEFT JOIN notice_reads nr ON nr.notice_id = n.id AND nr.user_id = ?
    ORDER BY n.id DESC
  `, [req.user.id]);
  res.json(notices);
});

app.post('/api/notices/:id/read', requireAuth, (req, res) => {
  db.run('INSERT OR IGNORE INTO notice_reads (notice_id, user_id) VALUES (?, ?)', [req.params.id, req.user.id]);
  res.json({ ok: true });
});

app.get('/api/events', requireAuth, (req, res) => {
  const events = db.all(`
    SELECT e.*, COUNT(er.user_id) AS rsvp_count,
      CASE WHEN mine.user_id IS NULL THEN 0 ELSE 1 END AS attending
    FROM events e
    LEFT JOIN event_rsvps er ON er.event_id = e.id AND er.status = 'Going'
    LEFT JOIN event_rsvps mine ON mine.event_id = e.id AND mine.user_id = ?
    GROUP BY e.id ORDER BY e.event_date
  `, [req.user.id]);
  res.json(events);
});

app.post('/api/events/:id/rsvp', requireAuth, (req, res) => {
  const existing = db.one('SELECT * FROM event_rsvps WHERE event_id = ? AND user_id = ?', [req.params.id, req.user.id]);
  if (existing) {
    db.run('DELETE FROM event_rsvps WHERE event_id = ? AND user_id = ?', [req.params.id, req.user.id]);
    return res.json({ attending: false });
  }
  db.run('INSERT INTO event_rsvps (event_id, user_id, status) VALUES (?, ?, ?)', [req.params.id, req.user.id, 'Going']);
  return res.json({ attending: true });
});

app.get('/api/facilities', requireAuth, (_req, res) => {
  res.json(db.all('SELECT * FROM facilities ORDER BY name'));
});

app.get('/api/bookings', requireAuth, (req, res) => {
  const bookings = db.all(`
    SELECT b.*, f.name AS facility_name, f.location FROM bookings b
    JOIN facilities f ON f.id = b.facility_id
    WHERE b.user_id = ? ORDER BY b.booking_date, b.time_slot
  `, [req.user.id]);
  res.json(bookings);
});

app.post('/api/bookings', requireAuth, (req, res) => {
  const { facilityId, bookingDate, timeSlot, purpose } = req.body;
  if (![facilityId, bookingDate, timeSlot, purpose].every((value) => String(value || '').trim())) {
    return badRequest(res, 'Please complete all booking fields.');
  }
  const facility = db.one('SELECT id FROM facilities WHERE id = ?', [facilityId]);
  if (!facility) return badRequest(res, 'Facility not found.');
  if (db.one('SELECT id FROM bookings WHERE facility_id = ? AND booking_date = ? AND time_slot = ? AND status = ?', [facilityId, bookingDate, timeSlot, 'Confirmed'])) {
    return badRequest(res, 'That time slot is already reserved. Try another slot.');
  }
  const id = db.run('INSERT INTO bookings (facility_id, user_id, booking_date, time_slot, purpose) VALUES (?, ?, ?, ?, ?)', [facilityId, req.user.id, bookingDate, timeSlot, purpose.trim()]);
  res.status(201).json(db.one('SELECT * FROM bookings WHERE id = ?', [id]));
});

app.get('/api/maintenance', requireAuth, (req, res) => {
  const requests = db.all(`
    SELECT m.*, u.full_name, u.unit_number FROM maintenance_requests m
    JOIN users u ON u.id = m.user_id
    ORDER BY CASE WHEN m.status = 'Completed' THEN 1 ELSE 0 END, m.id DESC
  `);
  res.json(requests);
});

app.post('/api/maintenance', requireAuth, (req, res) => {
  const { category, title, description, location, priority = 'Normal' } = req.body;
  if (![category, title, description, location].every((value) => String(value || '').trim())) {
    return badRequest(res, 'Please complete the maintenance request.');
  }
  const id = db.run(`
    INSERT INTO maintenance_requests (user_id, category, title, description, location, priority)
    VALUES (?, ?, ?, ?, ?, ?)
  `, [req.user.id, category, title.trim(), description.trim(), location.trim(), priority]);
  res.status(201).json(db.one('SELECT * FROM maintenance_requests WHERE id = ?', [id]));
});

app.get('/api/services', requireAuth, (_req, res) => {
  res.json(db.all('SELECT * FROM service_providers ORDER BY is_verified DESC, rating DESC'));
});

app.post('/api/services', requireAuth, (req, res) => {
  const { name, category, phone } = req.body;
  if (![name, category, phone].every((value) => String(value || '').trim())) return badRequest(res, 'Name, category and phone are required.');
  const id = db.run('INSERT INTO service_providers (name, category, phone, added_by) VALUES (?, ?, ?, ?)', [name.trim(), category.trim(), phone.trim(), req.user.id]);
  res.status(201).json(db.one('SELECT * FROM service_providers WHERE id = ?', [id]));
});

app.get('/api/marketplace', requireAuth, (req, res) => {
  const listings = db.all(`
    SELECT m.*, u.full_name AS seller_name, u.unit_number AS seller_unit,
      CASE WHEN li.user_id IS NULL THEN 0 ELSE 1 END AS interested
    FROM marketplace_listings m
    JOIN users u ON u.id = m.seller_id
    LEFT JOIN listing_interests li ON li.listing_id = m.id AND li.user_id = ?
    ORDER BY m.id DESC
  `, [req.user.id]);
  res.json(listings);
});

app.post('/api/marketplace', requireAuth, (req, res) => {
  const { title, category, price, itemCondition, description = '' } = req.body;
  if (![title, category, price, itemCondition].every((value) => String(value || '').trim())) {
    return badRequest(res, 'Title, category, price and condition are required.');
  }
  if (Number.isNaN(Number(price)) || Number(price) < 0) return badRequest(res, 'Enter a valid price.');
  const id = db.run(`
    INSERT INTO marketplace_listings (seller_id, title, category, price, item_condition, description)
    VALUES (?, ?, ?, ?, ?, ?)
  `, [req.user.id, title.trim(), category, Number(price), itemCondition, description.trim()]);
  res.status(201).json(db.one('SELECT * FROM marketplace_listings WHERE id = ?', [id]));
});

app.post('/api/marketplace/:id/interest', requireAuth, (req, res) => {
  db.run('INSERT OR IGNORE INTO listing_interests (listing_id, user_id, message) VALUES (?, ?, ?)', [req.params.id, req.user.id, 'Interested via NestLink']);
  res.json({ ok: true });
});

app.get('/api/visitors', requireAuth, (req, res) => {
  res.json(db.all('SELECT * FROM visitor_passes WHERE host_id = ? ORDER BY visit_date DESC, id DESC', [req.user.id]));
});

app.post('/api/visitors', requireAuth, (req, res) => {
  const { visitorName, visitorPhone = '', visitDate, purpose } = req.body;
  if (![visitorName, visitDate, purpose].every((value) => String(value || '').trim())) {
    return badRequest(res, 'Visitor name, date and purpose are required.');
  }
  const passCode = `NL-${req.user.unit_number.replace(/\W/g, '')}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const id = db.run(`
    INSERT INTO visitor_passes (host_id, visitor_name, visitor_phone, visit_date, purpose, pass_code)
    VALUES (?, ?, ?, ?, ?, ?)
  `, [req.user.id, visitorName.trim(), visitorPhone.trim(), visitDate, purpose.trim(), passCode]);
  res.status(201).json(db.one('SELECT * FROM visitor_passes WHERE id = ?', [id]));
});

app.get('/api/deliveries', requireAuth, (req, res) => {
  res.json(db.all('SELECT * FROM deliveries WHERE user_id = ? ORDER BY id DESC', [req.user.id]));
});

app.get('/api/building-status', requireAuth, (_req, res) => {
  res.json(db.all('SELECT * FROM building_status ORDER BY block_name, service_name'));
});

app.get('/api/charging', requireAuth, (req, res) => {
  const stations = db.all(`
    SELECT s.*, COUNT(q.id) AS queue_count,
      CASE WHEN mine.id IS NULL THEN 0 ELSE 1 END AS in_my_queue
    FROM charging_stations s
    LEFT JOIN charging_queue q ON q.station_id = s.id
    LEFT JOIN charging_queue mine ON mine.station_id = s.id AND mine.user_id = ?
    GROUP BY s.id ORDER BY s.bay_code
  `, [req.user.id]);
  const queue = db.all(`
    SELECT q.station_id, u.full_name, u.unit_number FROM charging_queue q
    JOIN users u ON u.id = q.user_id ORDER BY q.id
  `);
  const payments = db.all(`
    SELECT p.*, s.bay_code FROM charging_payments p
    JOIN charging_stations s ON s.id = p.station_id
    WHERE p.user_id = ? ORDER BY p.id DESC LIMIT 5
  `, [req.user.id]);
  res.json({ stations, queue, payments });
});

app.post('/api/charging/:id/queue', requireAuth, (req, res) => {
  const station = db.one('SELECT id FROM charging_stations WHERE id = ?', [req.params.id]);
  if (!station) return badRequest(res, 'Charging bay not found.');
  db.run('INSERT OR IGNORE INTO charging_queue (station_id, user_id) VALUES (?, ?)', [req.params.id, req.user.id]);
  res.json({ ok: true });
});

app.post('/api/charging/:id/reserve', requireAuth, (req, res) => {
  const { units = 5, paymentMethod = 'UPI' } = req.body;
  const station = db.one('SELECT * FROM charging_stations WHERE id = ?', [req.params.id]);
  if (!station || station.status !== 'Available') return badRequest(res, 'This bay is no longer available.');
  const safeUnits = Math.max(1, Math.min(20, Number(units) || 5));
  const amount = Math.round(safeUnits * station.rate_per_kwh);
  db.run('INSERT INTO charging_payments (station_id, user_id, units, amount, payment_method) VALUES (?, ?, ?, ?, ?)', [station.id, req.user.id, safeUnits, amount, paymentMethod]);
  db.run("UPDATE charging_stations SET status = 'Charging', ends_in = '45 min' WHERE id = ?", [station.id]);
  res.json({ amount, bayCode: station.bay_code });
});

app.get('/api/bills', requireAuth, (req, res) => {
  const bills = db.all('SELECT * FROM utility_bills WHERE user_id = ? ORDER BY status, due_date', [req.user.id]);
  const payments = db.all(`
    SELECT p.*, b.title FROM utility_payments p
    JOIN utility_bills b ON b.id = p.bill_id
    WHERE p.user_id = ? ORDER BY p.id DESC
  `, [req.user.id]);
  res.json({ bills, payments });
});

app.post('/api/bills/:id/pay', requireAuth, (req, res) => {
  const bill = db.one('SELECT * FROM utility_bills WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  if (!bill || bill.status === 'Paid') return badRequest(res, 'This bill is not available for payment.');
  const paymentMethod = req.body.paymentMethod || 'UPI';
  db.run('INSERT INTO utility_payments (bill_id, user_id, amount, payment_method) VALUES (?, ?, ?, ?)', [bill.id, req.user.id, bill.amount, paymentMethod]);
  db.run("UPDATE utility_bills SET status = 'Paid' WHERE id = ?", [bill.id]);
  res.json({ ok: true, title: bill.title });
});

app.get('/api/places', requireAuth, (_req, res) => {
  res.json(db.all('SELECT * FROM nearby_places ORDER BY distance'));
});

app.post('/api/places', requireAuth, (req, res) => {
  const { name, category, distance, address } = req.body;
  if (![name, category, distance, address].every((value) => String(value || '').trim())) return badRequest(res, 'Please complete the place details.');
  const id = db.run('INSERT INTO nearby_places (name, category, distance, address) VALUES (?, ?, ?, ?)', [name.trim(), category.trim(), distance.trim(), address.trim()]);
  res.status(201).json(db.one('SELECT * FROM nearby_places WHERE id = ?', [id]));
});

app.get('/api/lost-found', requireAuth, (_req, res) => {
  res.json(db.all(`
    SELECT l.*, u.full_name, u.unit_number FROM lost_found_items l
    JOIN users u ON u.id = l.user_id ORDER BY l.id DESC
  `));
});

app.post('/api/lost-found', requireAuth, (req, res) => {
  const { itemType, category, description, location } = req.body;
  if (![itemType, category, description, location].every((value) => String(value || '').trim())) return badRequest(res, 'Please complete the report.');
  const id = db.run('INSERT INTO lost_found_items (user_id, item_type, category, description, location) VALUES (?, ?, ?, ?, ?)', [req.user.id, itemType, category.trim(), description.trim(), location.trim()]);
  res.status(201).json(db.one('SELECT * FROM lost_found_items WHERE id = ?', [id]));
});

app.get('/api/help', requireAuth, (req, res) => {
  res.json(db.all(`
    SELECT h.*, u.full_name, u.unit_number, COUNT(o.user_id) AS helper_count,
      CASE WHEN mine.user_id IS NULL THEN 0 ELSE 1 END AS offered
    FROM help_requests h
    JOIN users u ON u.id = h.user_id
    LEFT JOIN help_offers o ON o.request_id = h.id
    LEFT JOIN help_offers mine ON mine.request_id = h.id AND mine.user_id = ?
    GROUP BY h.id ORDER BY CASE WHEN h.urgency = 'Urgent' THEN 0 ELSE 1 END, h.id DESC
  `, [req.user.id]));
});

app.post('/api/help', requireAuth, (req, res) => {
  const { title, description, urgency = 'Normal' } = req.body;
  if (![title, description].every((value) => String(value || '').trim())) return badRequest(res, 'Please add a title and short description.');
  const id = db.run('INSERT INTO help_requests (user_id, title, description, urgency) VALUES (?, ?, ?, ?)', [req.user.id, title.trim(), description.trim(), urgency]);
  res.status(201).json(db.one('SELECT * FROM help_requests WHERE id = ?', [id]));
});

app.post('/api/help/:id/offer', requireAuth, (req, res) => {
  db.run('INSERT OR IGNORE INTO help_offers (request_id, user_id) VALUES (?, ?)', [req.params.id, req.user.id]);
  res.json({ ok: true });
});

app.get('/api/pets', requireAuth, (_req, res) => {
  res.json(db.all(`
    SELECT p.*, u.full_name, u.unit_number FROM pet_posts p
    JOIN users u ON u.id = p.user_id ORDER BY p.id DESC
  `));
});

app.post('/api/pets', requireAuth, (req, res) => {
  const { postType, title, details } = req.body;
  if (![postType, title, details].every((value) => String(value || '').trim())) return badRequest(res, 'Please complete the pet post.');
  const id = db.run('INSERT INTO pet_posts (user_id, post_type, title, details) VALUES (?, ?, ?, ?)', [req.user.id, postType, title.trim(), details.trim()]);
  res.status(201).json(db.one('SELECT * FROM pet_posts WHERE id = ?', [id]));
});

app.get('/api/safety', requireAuth, (req, res) => {
  res.json(db.all(`
    SELECT s.*, u.full_name, u.unit_number, COUNT(v.user_id) AS vote_count,
      CASE WHEN mine.user_id IS NULL THEN 0 ELSE 1 END AS voted
    FROM safety_reports s
    JOIN users u ON u.id = s.user_id
    LEFT JOIN safety_upvotes v ON v.report_id = s.id
    LEFT JOIN safety_upvotes mine ON mine.report_id = s.id AND mine.user_id = ?
    GROUP BY s.id ORDER BY CASE WHEN s.priority = 'Urgent' THEN 0 ELSE 1 END, s.id DESC
  `, [req.user.id]));
});

app.post('/api/safety', requireAuth, (req, res) => {
  const { category, description, location, priority = 'Normal' } = req.body;
  if (![category, description, location].every((value) => String(value || '').trim())) return badRequest(res, 'Please complete the safety report.');
  const id = db.run('INSERT INTO safety_reports (user_id, category, description, location, priority) VALUES (?, ?, ?, ?, ?)', [req.user.id, category.trim(), description.trim(), location.trim(), priority]);
  res.status(201).json(db.one('SELECT * FROM safety_reports WHERE id = ?', [id]));
});

app.post('/api/safety/:id/vote', requireAuth, (req, res) => {
  db.run('INSERT OR IGNORE INTO safety_upvotes (report_id, user_id) VALUES (?, ?)', [req.params.id, req.user.id]);
  res.json({ ok: true });
});

app.get('/api/poll', requireAuth, (req, res) => {
  const poll = db.one('SELECT * FROM polls WHERE is_active = 1 ORDER BY id DESC LIMIT 1');
  if (!poll) return res.json(null);
  const options = db.all(`
    SELECT o.*, COUNT(v.user_id) AS vote_count FROM poll_options o
    LEFT JOIN poll_votes v ON v.option_id = o.id
    WHERE o.poll_id = ? GROUP BY o.id ORDER BY o.id
  `, [poll.id]);
  const vote = db.one('SELECT option_id FROM poll_votes WHERE poll_id = ? AND user_id = ?', [poll.id, req.user.id]);
  res.json({ ...poll, options, chosen_option_id: vote?.option_id || null });
});

app.post('/api/poll/:id/vote', requireAuth, (req, res) => {
  const { optionId } = req.body;
  const option = db.one('SELECT id FROM poll_options WHERE id = ? AND poll_id = ?', [optionId, req.params.id]);
  if (!option) return badRequest(res, 'That poll option does not exist.');
  db.run(`
    INSERT INTO poll_votes (poll_id, option_id, user_id) VALUES (?, ?, ?)
    ON CONFLICT(poll_id, user_id) DO UPDATE SET option_id = excluded.option_id, created_at = CURRENT_TIMESTAMP
  `, [req.params.id, optionId, req.user.id]);
  res.json({ ok: true });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

const dist = path.join(root, 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.use((_req, res) => res.sendFile(path.join(dist, 'index.html')));
} else {
  app.get('/', (_req, res) => res.send('NestLink API is running. Run npm run dev for the React app.'));
}

initializeDatabase().then(() => {
  db.all("SELECT * FROM users WHERE role = 'resident'").forEach(createStarterContent);
  app.listen(port, () => console.log(`NestLink server running on http://localhost:${port}`));
});
