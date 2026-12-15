CREATE DATABASE IF NOT EXISTS nestlink;
USE nestlink;

-- 21 linked tables for the NestLink community platform.

CREATE TABLE IF NOT EXISTS users (
  user_id INT PRIMARY KEY AUTO_INCREMENT,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(15),
  unit_number VARCHAR(12) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notices (
  notice_id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  category VARCHAR(40) NOT NULL DEFAULT 'General',
  posted_by INT,
  published_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (posted_by) REFERENCES users(user_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS maintenance_requests (
  request_id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  category VARCHAR(40) NOT NULL,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  location VARCHAR(120) NOT NULL,
  priority ENUM('Low', 'Normal', 'High') DEFAULT 'Normal',
  status ENUM('Open', 'Assigned', 'In Progress', 'Completed') DEFAULT 'Open',
  assigned_to VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_maintenance_status (status, priority)
);

CREATE TABLE IF NOT EXISTS events (
  event_id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(150) NOT NULL,
  description TEXT,
  venue VARCHAR(120) NOT NULL,
  starts_at DATETIME NOT NULL,
  capacity INT NOT NULL DEFAULT 50,
  created_by INT,
  FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS event_rsvps (
  event_id INT NOT NULL,
  user_id INT NOT NULL,
  rsvp_status ENUM('Going', 'Maybe') DEFAULT 'Going',
  responded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (event_id, user_id),
  FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS facilities (
  facility_id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL UNIQUE,
  location VARCHAR(120) NOT NULL,
  opening_time TIME NOT NULL,
  closing_time TIME NOT NULL,
  capacity INT NOT NULL,
  description VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS amenity_bookings (
  booking_id INT PRIMARY KEY AUTO_INCREMENT,
  facility_id INT NOT NULL,
  user_id INT NOT NULL,
  booking_date DATE NOT NULL,
  time_slot VARCHAR(40) NOT NULL,
  purpose VARCHAR(160) NOT NULL,
  status ENUM('Confirmed', 'Cancelled') DEFAULT 'Confirmed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (facility_id) REFERENCES facilities(facility_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  UNIQUE KEY unique_active_booking (facility_id, booking_date, time_slot)
);

CREATE TABLE IF NOT EXISTS charging_stations (
  station_id INT PRIMARY KEY AUTO_INCREMENT,
  bay_code VARCHAR(12) NOT NULL UNIQUE,
  location VARCHAR(120) NOT NULL,
  connector_type VARCHAR(40) NOT NULL,
  output_kw DECIMAL(5,1) NOT NULL,
  rate_per_kwh DECIMAL(7,2) NOT NULL,
  status ENUM('Available', 'Charging', 'Offline') DEFAULT 'Available'
);

CREATE TABLE IF NOT EXISTS charging_sessions (
  charging_id INT PRIMARY KEY AUTO_INCREMENT,
  station_id INT NOT NULL,
  user_id INT NOT NULL,
  queue_position INT,
  units_kwh DECIMAL(6,2),
  amount DECIMAL(8,2),
  payment_method VARCHAR(30),
  session_status ENUM('Queued', 'Charging', 'Completed') DEFAULT 'Queued',
  started_at DATETIME,
  ended_at DATETIME,
  FOREIGN KEY (station_id) REFERENCES charging_stations(station_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_charging_station_status (station_id, session_status)
);

CREATE TABLE IF NOT EXISTS utility_bills (
  bill_id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  category ENUM('Maintenance', 'Water', 'Electricity') NOT NULL,
  title VARCHAR(120) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  due_date DATE NOT NULL,
  usage_detail VARCHAR(160),
  bill_status ENUM('Due', 'Paid') DEFAULT 'Due',
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_bill_user_status (user_id, bill_status)
);

CREATE TABLE IF NOT EXISTS bill_payments (
  payment_id INT PRIMARY KEY AUTO_INCREMENT,
  bill_id INT NOT NULL,
  user_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_method VARCHAR(30) NOT NULL,
  paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (bill_id) REFERENCES utility_bills(bill_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS service_providers (
  provider_id INT PRIMARY KEY AUTO_INCREMENT,
  added_by INT,
  provider_name VARCHAR(100) NOT NULL,
  category VARCHAR(50) NOT NULL,
  phone VARCHAR(15) NOT NULL,
  rating DECIMAL(2,1) DEFAULT 0,
  review_count INT DEFAULT 0,
  is_verified BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (added_by) REFERENCES users(user_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS nearby_places (
  place_id INT PRIMARY KEY AUTO_INCREMENT,
  place_name VARCHAR(120) NOT NULL,
  category VARCHAR(50) NOT NULL,
  distance_km DECIMAL(4,1) NOT NULL,
  address VARCHAR(180) NOT NULL,
  is_open BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS marketplace_listings (
  listing_id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  title VARCHAR(140) NOT NULL,
  category VARCHAR(50) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  item_condition VARCHAR(30) NOT NULL,
  description TEXT,
  listing_status ENUM('Available', 'Reserved', 'Sold') DEFAULT 'Available',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_listing_status (listing_status, category)
);

CREATE TABLE IF NOT EXISTS visitor_passes (
  pass_id INT PRIMARY KEY AUTO_INCREMENT,
  host_id INT NOT NULL,
  visitor_name VARCHAR(100) NOT NULL,
  visitor_phone VARCHAR(15),
  visit_date DATE NOT NULL,
  purpose VARCHAR(160) NOT NULL,
  pass_code VARCHAR(25) NOT NULL UNIQUE,
  pass_status ENUM('Active', 'Used', 'Expired') DEFAULT 'Active',
  FOREIGN KEY (host_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS deliveries (
  delivery_id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  courier_name VARCHAR(80) NOT NULL,
  description VARCHAR(180) NOT NULL,
  received_at DATETIME NOT NULL,
  delivery_status ENUM('Received', 'Collected') DEFAULT 'Received',
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS community_posts (
  post_id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  post_type ENUM('Lost', 'Found', 'Help', 'Pet', 'Safety') NOT NULL,
  title VARCHAR(160) NOT NULL,
  body TEXT NOT NULL,
  location VARCHAR(120),
  urgency ENUM('Normal', 'Urgent') DEFAULT 'Normal',
  post_status ENUM('Open', 'Acknowledged', 'Resolved') DEFAULT 'Open',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_post_type_status (post_type, post_status)
);

CREATE TABLE IF NOT EXISTS community_responses (
  response_id INT PRIMARY KEY AUTO_INCREMENT,
  post_id INT NOT NULL,
  user_id INT NOT NULL,
  response_type ENUM('OfferHelp', 'Support', 'Comment') NOT NULL,
  message VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES community_posts(post_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  UNIQUE KEY one_response_per_type (post_id, user_id, response_type)
);

CREATE TABLE IF NOT EXISTS polls (
  poll_id INT PRIMARY KEY AUTO_INCREMENT,
  question VARCHAR(255) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS poll_options (
  option_id INT PRIMARY KEY AUTO_INCREMENT,
  poll_id INT NOT NULL,
  option_text VARCHAR(180) NOT NULL,
  FOREIGN KEY (poll_id) REFERENCES polls(poll_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS poll_votes (
  poll_id INT NOT NULL,
  option_id INT NOT NULL,
  user_id INT NOT NULL,
  voted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (poll_id, user_id),
  FOREIGN KEY (poll_id) REFERENCES polls(poll_id) ON DELETE CASCADE,
  FOREIGN KEY (option_id) REFERENCES poll_options(option_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE OR REPLACE VIEW vw_open_maintenance AS
SELECT m.request_id, m.title, m.priority, m.status, m.location, u.full_name, u.unit_number
FROM maintenance_requests m
JOIN users u ON u.user_id = m.user_id
WHERE m.status <> 'Completed';

CREATE OR REPLACE VIEW vw_due_bills AS
SELECT u.full_name, u.unit_number, b.category, b.title, b.amount, b.due_date
FROM utility_bills b
JOIN users u ON u.user_id = b.user_id
WHERE b.bill_status = 'Due';

DROP TRIGGER IF EXISTS after_bill_payment;
DROP PROCEDURE IF EXISTS reserve_amenity_slot;

DELIMITER $$
CREATE TRIGGER after_bill_payment
AFTER INSERT ON bill_payments
FOR EACH ROW
BEGIN
  UPDATE utility_bills SET bill_status = 'Paid' WHERE bill_id = NEW.bill_id;
END$$

CREATE PROCEDURE reserve_amenity_slot(
  IN p_facility_id INT,
  IN p_user_id INT,
  IN p_date DATE,
  IN p_slot VARCHAR(40),
  IN p_purpose VARCHAR(160)
)
BEGIN
  DECLARE slot_taken INT DEFAULT 0;
  START TRANSACTION;
  SELECT COUNT(*) INTO slot_taken FROM amenity_bookings
  WHERE facility_id = p_facility_id AND booking_date = p_date AND time_slot = p_slot AND status = 'Confirmed'
  FOR UPDATE;
  IF slot_taken > 0 THEN
    ROLLBACK;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This amenity slot is already booked';
  ELSE
    INSERT INTO amenity_bookings (facility_id, user_id, booking_date, time_slot, purpose)
    VALUES (p_facility_id, p_user_id, p_date, p_slot, p_purpose);
    COMMIT;
  END IF;
END$$
DELIMITER ;
