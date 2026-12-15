import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import initSqlJs from 'sql.js';
import bcrypt from 'bcryptjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const databasePath = path.join(root, 'database', 'nestlink.sqlite');
const schemaPath = path.join(root, 'database', 'schema.sql');

let sqlite;
let database;

function save() {
  fs.writeFileSync(databasePath, Buffer.from(database.export()));
}

function all(sql, params = []) {
  const statement = database.prepare(sql);
  statement.bind(params);
  const results = [];
  while (statement.step()) results.push(statement.getAsObject());
  statement.free();
  return results;
}

function one(sql, params = []) {
  return all(sql, params)[0] || null;
}

function run(sql, params = []) {
  database.run(sql, params);
  const inserted = one('SELECT last_insert_rowid() AS id');
  save();
  return Number(inserted.id);
}

async function seed() {
  if (one('SELECT id FROM users LIMIT 1')) {
    seedExtraModules();
    return;
  }

  const passwordHash = await bcrypt.hash('nestlink123', 10);
  const priya = run(
    'INSERT INTO users (full_name, email, password_hash, phone, unit_number, role) VALUES (?, ?, ?, ?, ?, ?)',
    ['Priya Nair', 'priya@nestlink.local', passwordHash, '9876543210', 'B-204', 'resident'],
  );
  const arjun = run(
    'INSERT INTO users (full_name, email, password_hash, phone, unit_number, role) VALUES (?, ?, ?, ?, ?, ?)',
    ['Arjun Mehta', 'arjun@nestlink.local', passwordHash, '9123456780', 'A-101', 'resident'],
  );
  const admin = run(
    'INSERT INTO users (full_name, email, password_hash, phone, unit_number, role) VALUES (?, ?, ?, ?, ?, ?)',
    ['Society Office', 'admin@nestlink.local', passwordHash, '9000000000', 'Office', 'admin'],
  );

  run('INSERT INTO notices (title, body, category, created_by, expires_at) VALUES (?, ?, ?, ?, ?)', [
    'Water supply maintenance',
    'Block B water tanks will be cleaned on Saturday from 10:00 AM to 1:00 PM. Please store water in advance.',
    'Maintenance', admin, '2026-12-20',
  ]);
  run('INSERT INTO notices (title, body, category, created_by, expires_at) VALUES (?, ?, ?, ?, ?)', [
    'Community recycling drive',
    'Drop clean paper, plastic and e-waste at the clubhouse collection desk this Sunday. Volunteers are welcome.',
    'Community', admin, '2026-12-21',
  ]);
  run('INSERT INTO notices (title, body, category, created_by) VALUES (?, ?, ?, ?)', [
    'Parking lane repainting',
    'Visitor parking near Gate 2 will be unavailable on Monday morning. Use the basement visitor slots instead.',
    'Parking', admin,
  ]);

  const event1 = run('INSERT INTO events (title, event_date, start_time, venue, description, capacity, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)', [
    'Winter community potluck', '2026-12-20', '06:30 PM', 'Garden lawn', 'Bring one dish, meet neighbours and enjoy a short acoustic set.', 80, admin,
  ]);
  const event2 = run('INSERT INTO events (title, event_date, start_time, venue, description, capacity, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)', [
    'Society AGM', '2026-12-27', '11:00 AM', 'Community hall', 'Year-end updates, budget review and resident questions.', 120, admin,
  ]);
  run('INSERT INTO event_rsvps (event_id, user_id, status) VALUES (?, ?, ?)', [event1, arjun, 'Going']);
  run('INSERT INTO event_rsvps (event_id, user_id, status) VALUES (?, ?, ?)', [event2, priya, 'Going']);

  run('INSERT INTO facilities (name, location, open_time, close_time, capacity, icon_key, description) VALUES (?, ?, ?, ?, ?, ?, ?)', [
    'Community Hall', 'Clubhouse, Ground Floor', '08:00 AM', '10:00 PM', 80, 'Landmark', 'For birthday gatherings, meetings and small workshops.',
  ]);
  run('INSERT INTO facilities (name, location, open_time, close_time, capacity, icon_key, description) VALUES (?, ?, ?, ?, ?, ?, ?)', [
    'Badminton Court', 'Clubhouse, Level 1', '06:00 AM', '09:30 PM', 4, 'Trophy', 'Reserve a one-hour indoor court slot.',
  ]);
  run('INSERT INTO facilities (name, location, open_time, close_time, capacity, icon_key, description) VALUES (?, ?, ?, ?, ?, ?, ?)', [
    'Co-work Lounge', 'Library Wing', '08:00 AM', '08:00 PM', 16, 'Laptop', 'Quiet seating and Wi-Fi for residents.',
  ]);
  run('INSERT INTO bookings (facility_id, user_id, booking_date, time_slot, purpose) VALUES (?, ?, ?, ?, ?)', [1, arjun, '2026-12-20', '05:00 PM - 07:00 PM', 'Family get-together']);

  run('INSERT INTO maintenance_requests (user_id, category, title, description, location, priority, status, assigned_to) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
    priya, 'Lift', 'Lift makes a loud sound', 'Passenger lift stops with a loud noise near the third floor.', 'Block B, near B-204', 'High', 'In Progress', 'Vikram · Lift technician',
  ]);
  run('INSERT INTO maintenance_requests (user_id, category, title, description, location, priority, status) VALUES (?, ?, ?, ?, ?, ?, ?)', [
    arjun, 'Lighting', 'Basement light flickering', 'The light beside parking slot A-18 flickers after 8 PM.', 'Block A basement', 'Normal', 'Open',
  ]);
  run('INSERT INTO maintenance_requests (user_id, category, title, description, location, priority, status, assigned_to) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
    priya, 'Plumbing', 'Tap leakage', 'The kitchen tap has been repaired successfully.', 'B-204', 'Low', 'Completed', 'Suresh · Plumber',
  ]);

  const providers = [
    ['Suresh Yadav', 'Plumber', '9876543211', 4.8, 19, 1],
    ['Ramesh Singh', 'Electrician', '9123456781', 4.7, 14, 1],
    ['Kavita Tutorials', 'Tutor', '9988776655', 4.9, 8, 0],
    ['Neha Pet Care', 'Pet Sitter', '9090909090', 4.6, 11, 1],
  ];
  providers.forEach((provider) => run('INSERT INTO service_providers (name, category, phone, rating, review_count, is_verified, added_by) VALUES (?, ?, ?, ?, ?, ?, ?)', [...provider, admin]));

  run('INSERT INTO marketplace_listings (seller_id, title, category, price, item_condition, description) VALUES (?, ?, ?, ?, ?, ?)', [
    arjun, 'Wooden study table', 'Furniture', 1500, 'Good', 'Compact desk with two drawers. Pickup from A-101.',
  ]);
  run('INSERT INTO marketplace_listings (seller_id, title, category, price, item_condition, description) VALUES (?, ?, ?, ?, ?, ?)', [
    priya, 'Class 10 science books', 'Books', 700, 'Like new', 'NCERT and reference books, clean condition.',
  ]);

  run('INSERT INTO visitor_passes (host_id, visitor_name, visitor_phone, visit_date, purpose, pass_code) VALUES (?, ?, ?, ?, ?, ?)', [
    priya, 'Rohan Nair', '9012345678', '2026-12-16', 'Family visit', 'NL-B204-8Q3F',
  ]);

  const poll = run('INSERT INTO polls (question, created_by) VALUES (?, ?)', ['Which shared improvement should be prioritised next?', admin]);
  const option1 = run('INSERT INTO poll_options (poll_id, option_text) VALUES (?, ?)', [poll, 'More shaded seating in the garden']);
  const option2 = run('INSERT INTO poll_options (poll_id, option_text) VALUES (?, ?)', [poll, 'Additional EV charging point']);
  const option3 = run('INSERT INTO poll_options (poll_id, option_text) VALUES (?, ?)', [poll, 'Weekend fitness class']);
  run('INSERT INTO poll_votes (poll_id, option_id, user_id) VALUES (?, ?, ?)', [poll, option1, arjun]);
  run('INSERT INTO poll_votes (poll_id, option_id, user_id) VALUES (?, ?, ?)', [poll, option2, priya]);
  void option3;
  seedExtraModules();
}

function seedExtraModules() {
  const priya = one("SELECT id FROM users WHERE email = 'priya@nestlink.local'")?.id;
  const arjun = one("SELECT id FROM users WHERE email = 'arjun@nestlink.local'")?.id || priya;
  const admin = one("SELECT id FROM users WHERE email = 'admin@nestlink.local'")?.id || priya;
  if (!priya) return;

  if (!one('SELECT id FROM building_status LIMIT 1')) {
    [
      ['A', 'Lift', 'Normal', 'Passenger and service lifts are operating normally.'],
      ['A', 'Water', 'Normal', 'Water supply is normal.'],
      ['A', 'Power', 'Normal', 'No power interruptions reported.'],
      ['B', 'Lift', 'Outage', 'Passenger lift 1 is under maintenance. Use the service lift near the east lobby.'],
      ['B', 'Water', 'Scheduled', 'Tank cleaning on Saturday, 10:00 AM - 1:00 PM.'],
      ['C', 'Power', 'Normal', 'No power interruptions reported.'],
    ].forEach((item) => run('INSERT INTO building_status (block_name, service_name, status, details) VALUES (?, ?, ?, ?)', item));
  }

  if (!one('SELECT id FROM charging_stations LIMIT 1')) {
    [
      ['A-12', 'Block A · Basement', 'Type 2 connector', 7.4, 18, 'Available', null],
      ['B-08', 'Block B · Basement', 'CCS2 connector', 22, 22, 'Charging', '18 min'],
      ['C-03', 'Clubhouse parking', 'Type 2 connector', 11, 20, 'Available', null],
    ].forEach((station) => run('INSERT INTO charging_stations (bay_code, location, connector, output_kw, rate_per_kwh, status, ends_in) VALUES (?, ?, ?, ?, ?, ?, ?)', station));
    run('INSERT INTO charging_queue (station_id, user_id) VALUES (?, ?)', [2, arjun]);
  }

  if (!one('SELECT id FROM utility_bills LIMIT 1')) {
    [
      [priya, 'Maintenance', 'December maintenance', 4500, '2026-12-20', 'Monthly society maintenance'],
      [priya, 'Water', 'Water supply', 680, '2026-12-18', 'Meter reading · 18.4 kL'],
      [priya, 'Electricity', 'Electricity', 2140, '2026-12-22', 'Meter reading · 246 kWh'],
    ].forEach((bill) => run('INSERT INTO utility_bills (user_id, category, title, amount, due_date, usage_detail) VALUES (?, ?, ?, ?, ?, ?)', bill));
  }

  if (!one('SELECT id FROM nearby_places LIMIT 1')) {
    [
      ['Fortis Hospital', 'Hospital', '1.2 km', 'Main Road, Sector 14', 1],
      ['More Supermarket', 'Grocery', '0.4 km', 'Market Lane, Sector 14', 1],
      ['Nehru Park', 'Park', '0.6 km', 'Central Avenue', 1],
      ['Brew Room', 'Cafe', '0.8 km', 'Lake View Road', 1],
    ].forEach((place) => run('INSERT INTO nearby_places (name, category, distance, address, is_open) VALUES (?, ?, ?, ?, ?)', place));
  }

  if (!one('SELECT id FROM deliveries LIMIT 1')) {
    [
      [priya, 'Amazon', 'Book package', 'Today · 3:40 PM', 'Received'],
      [priya, 'Swiggy Instamart', 'Grocery order', 'Yesterday · 8:20 PM', 'Collected'],
    ].forEach((delivery) => run('INSERT INTO deliveries (user_id, courier_name, description, received_at, status) VALUES (?, ?, ?, ?, ?)', delivery));
  }

  if (!one('SELECT id FROM lost_found_items LIMIT 1')) {
    [
      [arjun, 'Found', 'Keys', 'A bunch of keys with a red keychain.', 'Near Block C lift'],
      [priya, 'Lost', 'Pet', 'Small brown cat named Mochi.', 'Block A garden'],
    ].forEach((item) => run('INSERT INTO lost_found_items (user_id, item_type, category, description, location) VALUES (?, ?, ?, ?, ?)', item));
  }

  if (!one('SELECT id FROM help_requests LIMIT 1')) {
    const urgent = run('INSERT INTO help_requests (user_id, title, description, urgency) VALUES (?, ?, ?, ?)', [arjun, 'O+ blood donor needed urgently', 'A neighbour needs an O+ donor today. Please reach out if you can help.', 'Urgent']);
    run('INSERT INTO help_requests (user_id, title, description, urgency) VALUES (?, ?, ?, ?)', [priya, 'Can someone lend a drill machine?', 'Need it for two wall hooks this evening.', 'Normal']);
    run('INSERT INTO help_offers (request_id, user_id) VALUES (?, ?)', [urgent, priya]);
  }

  if (!one('SELECT id FROM pet_posts LIMIT 1')) {
    [
      [priya, 'Pet Walker', 'Looking for an evening dog walker', 'For a friendly Labrador, 6:00 PM - 7:00 PM daily.'],
      [arjun, 'Vet Recommendation', "Dr. Anand's clinic", 'Great with nervous pets and open until 9:00 PM.'],
    ].forEach((post) => run('INSERT INTO pet_posts (user_id, post_type, title, details) VALUES (?, ?, ?, ?)', post));
  }

  if (!one('SELECT id FROM safety_reports LIMIT 1')) {
    const light = run('INSERT INTO safety_reports (user_id, category, description, location, priority, status) VALUES (?, ?, ?, ?, ?, ?)', [priya, 'Broken light', 'The stairwell light has been out for a week.', 'Block B stairwell', 'Normal', 'Reported']);
    const manhole = run('INSERT INTO safety_reports (user_id, category, description, location, priority, status) VALUES (?, ?, ?, ?, ?, ?)', [arjun, 'Open manhole', 'Cover needs attention before children use the garden path.', 'Behind Block C', 'Urgent', 'Acknowledged']);
    run('INSERT INTO safety_upvotes (report_id, user_id) VALUES (?, ?)', [light, arjun]);
    run('INSERT INTO safety_upvotes (report_id, user_id) VALUES (?, ?)', [manhole, priya]);
  }

  seedMoreContent(priya, arjun, admin);
}

function seedMoreContent(priya, arjun, admin) {
  const addOnce = (table, column, value, sql, params) => {
    if (!one(`SELECT id FROM ${table} WHERE ${column} = ? LIMIT 1`, [value])) run(sql, params);
  };

  [
    ['Clubhouse repainting', 'The clubhouse exterior will be refreshed next week. The lounge stays open as usual.', 'Facilities'],
    ['New year parking stickers', 'Please collect updated vehicle stickers from the management desk before the end of the month.', 'Parking'],
    ['Yoga on the lawn', 'A resident-led yoga session begins this Sunday at 7:00 AM. Bring a mat and water.', 'Community'],
  ].forEach(([title, body, category]) => addOnce('notices', 'title', title, 'INSERT INTO notices (title, body, category, created_by, expires_at) VALUES (?, ?, ?, ?, ?)', [title, body, category, admin, '2027-01-15']));

  [
    ['Sunday badminton mixer', '2026-12-21', '08:00 AM', 'Badminton court', 'Friendly doubles games for all levels.', 24],
    ['Parents coffee morning', '2026-12-23', '10:30 AM', 'Co-work lounge', 'An informal catch-up for parents and caregivers.', 30],
    ['Terrace gardening drive', '2026-12-29', '05:00 PM', 'Terrace garden', 'Help repot seedlings and plan the winter herb patch.', 40],
  ].forEach(([title, date, time, venue, description, capacity]) => addOnce('events', 'title', title, 'INSERT INTO events (title, event_date, start_time, venue, description, capacity, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)', [title, date, time, venue, description, capacity, admin]));

  [
    ['Table tennis room', 'Clubhouse, Level 1', '07:00 AM', '10:00 PM', 4, 'Trophy', 'Two tables for a quick after-work game.'],
    ['Rooftop garden', 'Tower terrace', '06:00 AM', '08:00 PM', 30, 'Landmark', 'A quiet green corner for walks and reading.'],
  ].forEach(([name, location, open, close, capacity, icon, description]) => {
    if (!one('SELECT id FROM facilities WHERE name = ? LIMIT 1', [name])) run('INSERT INTO facilities (name, location, open_time, close_time, capacity, icon_key, description) VALUES (?, ?, ?, ?, ?, ?, ?)', [name, location, open, close, capacity, icon, description]);
  });

  [
    ['Cleaning', 'Lobby glass door cleaning', 'Glass door near the Block A lobby needs a quick clean-up.', 'Block A lobby', 'Low', 'Open', null],
    ['Security', 'Gate intercom volume low', 'Voice is difficult to hear from the visitor intercom after 9 PM.', 'Main gate', 'Normal', 'Assigned', 'Security desk'],
    ['Plumbing', 'Garden tap has low pressure', 'The tap beside the community garden is running slowly.', 'Garden walkway', 'Normal', 'In Progress', 'Suresh · Plumber'],
  ].forEach(([category, title, description, location, priority, status, assigned]) => addOnce('maintenance_requests', 'title', title, 'INSERT INTO maintenance_requests (user_id, category, title, description, location, priority, status, assigned_to) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [priya, category, title, description, location, priority, status, assigned]));

  [
    ['Asha Home Services', 'Maid', '9810012233', 4.8, 27, 1],
    ['Nitin Woodworks', 'Carpenter', '9810045678', 4.7, 16, 1],
    ['Chef Riya', 'Cook', '9810078910', 4.6, 12, 0],
  ].forEach(([name, category, phone, rating, reviews, verified]) => addOnce('service_providers', 'name', name, 'INSERT INTO service_providers (name, category, phone, rating, review_count, is_verified, added_by) VALUES (?, ?, ?, ?, ?, ?, ?)', [name, category, phone, rating, reviews, verified, admin]));

  [
    ['Indoor plant set', 'Home', 900, 'Like new', 'Five easy-care indoor plants with ceramic pots.'],
    ['Kids bicycle', 'Sports', 2200, 'Good', '14-inch bicycle, recently serviced and ready to ride.'],
    ['Microwave oven', 'Appliances', 2800, 'Good', 'Compact solo microwave, clean and fully working.'],
  ].forEach(([title, category, price, condition, description]) => addOnce('marketplace_listings', 'title', title, 'INSERT INTO marketplace_listings (seller_id, title, category, price, item_condition, description) VALUES (?, ?, ?, ?, ?, ?)', [arjun, title, category, price, condition, description]));

  [
    ['Fresh Basket', 'Vegetable subscription crate', 'Today · 7:15 PM', 'Received'],
    ['DTDC', 'Document envelope', 'Yesterday · 1:05 PM', 'Collected'],
  ].forEach(([courier, description, receivedAt, status]) => {
    if (!one('SELECT id FROM deliveries WHERE courier_name = ? AND description = ? LIMIT 1', [courier, description])) run('INSERT INTO deliveries (user_id, courier_name, description, received_at, status) VALUES (?, ?, ?, ?, ?)', [priya, courier, description, receivedAt, status]);
  });

  [
    ['City Pharmacy', 'Pharmacy', '0.5 km', 'Market Lane, Sector 14', 1],
    ['Bean Street', 'Cafe', '0.7 km', 'Corner Plaza, Sector 14', 1],
    ['Metro Station', 'Transport', '1.5 km', 'Central Avenue', 1],
  ].forEach(([name, category, distance, address, open]) => addOnce('nearby_places', 'name', name, 'INSERT INTO nearby_places (name, category, distance, address, is_open) VALUES (?, ?, ?, ?, ?)', [name, category, distance, address, open]));

  [
    ['Found', 'Water bottle', 'Steel water bottle with a blue sleeve.', 'Community hall'],
    ['Lost', 'Earphones', 'White wireless earbud case lost after the evening walk.', 'Garden path'],
  ].forEach(([type, category, description, location]) => addOnce('lost_found_items', 'description', description, 'INSERT INTO lost_found_items (user_id, item_type, category, description, location) VALUES (?, ?, ?, ?, ?)', [arjun, type, category, description, location]));

  [
    ['Need a maths tutor recommendation', 'Looking for a class 8 maths tutor for weekend lessons.', 'Normal'],
    ['Airport ride-share for Friday morning', 'Two seats available for an early airport ride from the main gate.', 'Normal'],
  ].forEach(([title, description, urgency]) => addOnce('help_requests', 'title', title, 'INSERT INTO help_requests (user_id, title, description, urgency) VALUES (?, ?, ?, ?)', [priya, title, description, urgency]));

  [
    ['Pet Playdate', 'Friendly beagle looking for a Saturday evening playdate.', 'Garden lawn, 6:00 PM.'],
    ['Pet Sitter', 'Reliable sitter available during the holiday week.', 'Experience with cats and small dogs.'],
  ].forEach(([type, title, details]) => addOnce('pet_posts', 'title', title, 'INSERT INTO pet_posts (user_id, post_type, title, details) VALUES (?, ?, ?, ?)', [arjun, type, title, details]));

  [
    ['Wet floor near pool entrance', 'Please add a warning sign after pool cleaning.', 'Pool entrance', 'Normal', 'Reported'],
    ['Fire exit sign dim', 'The illuminated sign needs a new bulb.', 'Block C, second floor', 'Normal', 'Acknowledged'],
  ].forEach(([category, description, location, priority, status]) => addOnce('safety_reports', 'description', description, 'INSERT INTO safety_reports (user_id, category, description, location, priority, status) VALUES (?, ?, ?, ?, ?, ?)', [priya, category, description, location, priority, status]));

  if (!one('SELECT id FROM charging_payments WHERE user_id = ? LIMIT 1', [arjun])) run('INSERT INTO charging_payments (station_id, user_id, units, amount, payment_method) VALUES (?, ?, ?, ?, ?)', [1, arjun, 11, 198, 'UPI']);
}

export async function initializeDatabase() {
  if (database) return;
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  sqlite = await initSqlJs({
    locateFile: (file) => path.join(root, 'node_modules', 'sql.js', 'dist', file),
  });
  database = fs.existsSync(databasePath)
    ? new sqlite.Database(fs.readFileSync(databasePath))
    : new sqlite.Database();
  database.run('PRAGMA foreign_keys = ON');
  database.exec(fs.readFileSync(schemaPath, 'utf8'));
  save();
  await seed();
}

export const db = { all, one, run };
