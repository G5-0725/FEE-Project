-- NestLink: concise MySQL queries for demonstration after running nestlink_mysql.sql
USE nestlink;

-- 1. Join: open maintenance requests with the resident who created each one.
SELECT m.request_id, m.title, m.priority, m.status, u.full_name, u.unit_number
FROM maintenance_requests AS m
JOIN users AS u ON u.user_id = m.user_id
WHERE m.status <> 'Completed'
ORDER BY m.created_at DESC;

-- 2. Aggregate: number of unresolved maintenance requests by priority.
SELECT priority, COUNT(*) AS request_count
FROM maintenance_requests
WHERE status <> 'Completed'
GROUP BY priority
ORDER BY request_count DESC;

-- 3. Three-table join: confirmed amenity bookings and their facility details.
SELECT b.booking_id, f.facility_name, b.booking_date, b.time_slot, u.full_name
FROM amenity_bookings AS b
JOIN facilities AS f ON f.facility_id = b.facility_id
JOIN users AS u ON u.user_id = b.user_id
WHERE b.status = 'Confirmed'
ORDER BY b.booking_date, b.time_slot;

-- 4. Left join: show every charging station, including a station with no sessions.
SELECT s.station_code, s.location, s.station_status, COUNT(cs.session_id) AS total_sessions
FROM charging_stations AS s
LEFT JOIN charging_sessions AS cs ON cs.station_id = s.station_id
GROUP BY s.station_id, s.station_code, s.location, s.station_status;

-- 5. Subquery: residents whose pending utility amount is above the average due amount.
SELECT u.full_name, u.unit_number, SUM(b.amount) AS pending_amount
FROM users AS u
JOIN utility_bills AS b ON b.user_id = u.user_id
WHERE b.bill_status = 'Due'
GROUP BY u.user_id, u.full_name, u.unit_number
HAVING SUM(b.amount) > (
  SELECT AVG(amount) FROM utility_bills WHERE bill_status = 'Due'
);

-- 6. View: due bills. The view keeps a frequently-used join short and readable.
SELECT * FROM vw_due_bills ORDER BY due_date;

-- 7. Poll result: count one vote per option.
SELECT p.question, o.option_text, COUNT(v.vote_id) AS votes
FROM polls AS p
JOIN poll_options AS o ON o.poll_id = p.poll_id
LEFT JOIN poll_votes AS v ON v.option_id = o.option_id
GROUP BY p.poll_id, p.question, o.option_id, o.option_text
ORDER BY p.poll_id, votes DESC;

-- 8. Procedure: safely reserve an amenity slot (change the IDs/date to valid data).
-- CALL reserve_amenity_slot(1, 1, '2027-01-10', '18:00-19:00', 'Badminton practice');

-- 9. Transaction: a payment insert automatically marks the matching bill paid via trigger.
-- START TRANSACTION;
-- INSERT INTO bill_payments (bill_id, user_id, paid_amount, payment_method)
-- VALUES (1, 1, 1250.00, 'UPI');
-- COMMIT;
