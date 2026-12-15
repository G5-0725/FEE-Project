# NestLink | Community Hub

A full-stack residential community and apartment management platform designed to bring everyday society living into one unified hub—covering maintenance, bills, EV charging, visitor passes, amenities, notices, building status, and neighborhood collaboration[cite: 101, 105, 106, 108].

---

## Features

### Daily Living
* **Dashboard:** Rotating community highlights hero, quick-access metrics (open repairs, upcoming events, active bookings, marketplace items, open help requests), notice feed, and live community polls[cite: 100, 106, 108].
* **Maintenance:** Raise repair requests across categories (such as Plumbing, Lift, Lighting, Cleaning, and Security) with priority levels (`Low`, `Normal`, `High`), locations, and status tracking (`Open`, `Assigned`, `In Progress`, `Completed`)[cite: 101, 105, 106, 108].
* **Building Status:** Operational health across blocks (`A`, `B`, `C`) for lifts, water supply, and power (`Normal`, `Scheduled`, `Outage`)[cite: 100, 105, 108].
* **EV Charging:** View charging bay availability, connector types, kW output, and per-kWh rates; join waiting queues; or reserve and pay for charging sessions[cite: 100, 105, 106, 108].
* **Bills & Utilities:** View due and paid monthly bills (`Maintenance`, `Water`, `Electricity`), inspect meter/usage details, and record payments (`UPI`, etc.)[cite: 100, 105, 106, 108].
* **Amenities:** Browse shared spaces (Community Hall, Badminton Court, Co-work Lounge, Table Tennis Room, Rooftop Garden) and book date/time slots[cite: 100, 105, 106, 108].
* **Events & Notice Board:** Browse society notices with read tracking and view or RSVP to upcoming community events[cite: 100, 105, 106, 108].

### Community & Neighborhood
* **Visitors & Deliveries:** Generate gate pass codes (`NL-...`) for upcoming visitors and track courier deliveries (`Received`, `Collected`)[cite: 100, 105, 106, 108].
* **Local Services & Nearby Places:** Resident-shared directory of service providers (plumbers, electricians, tutors, pet sitters, maids, carpenters, cooks) and nearby places (hospitals, groceries, parks, cafes, pharmacies, transport)[cite: 100, 105, 106, 108].
* **Lost & Found:** Report and browse `Lost` and `Found` items within the community[cite: 100, 105, 106, 108].
* **Marketplace:** Peer-to-peer resident classifieds (`Available`, `Reserved`, `Sold`) with buyer interest tracking[cite: 100, 105, 106, 108].
* **Community Help & Safety Reports:** Post help requests (`Normal` or `Urgent`) with helper offers, report neighborhood safety hazards (`Reported`, `Acknowledged`, `Resolved`) with upvotes, and share pet community posts[cite: 100, 105, 106, 108].
* **UI & Experience:** Responsive layout supporting Light and Dark themes, bearer-token authentication, and starter content seeded for new resident accounts[cite: 100, 106, 108].

---

## Tech Stack

* **Frontend:** React, React Router, Vite, Lucide React icons, custom CSS with Light/Dark theme variables (`DM Sans` & `Fraunces` typography)[cite: 100, 106]
* **Backend:** Node.js, Express, `bcryptjs`, `dotenv`[cite: 106, 107]
* **Databases:**
  * **Demo / Local Mode:** SQLite via `sql.js` (`database/nestlink.sqlite` initialized from `database/schema.sql`)[cite: 105, 106, 108]
  * **Relational / MySQL Mode:** MySQL (`mysql2/promise`) with a 21-table `nestlink` schema, views, indexes, trigger, and stored procedure (`database/nestlink_mysql.sql` and `database/queries.mysql.sql`)[cite: 101, 102, 103, 107]

---

## Project Structure

```text
nestlink/
├── backend/
│   ├── database.js        # sql.js SQLite loader, schema runner & seed data
│   ├── server.js          # Express API server with SQLite + static dist serving
│   └── server.mysql.js    # MySQL-backed Express API server (/api/mysql/* & auth)
├── database/
│   ├── nestlink.sqlite    # Local SQLite database file
│   ├── nestlink_mysql.sql # 21-table MySQL schema, views, trigger & procedure
│   ├── queries.mysql.sql  # Sample MySQL queries, view, procedure & transaction examples
│   └── schema.sql         # SQLite schema definition
├── src/
│   └── styles.css         # Global styles, Light/Dark themes & responsive breakpoints
├── ERD.md                 # Mermaid ER diagram for the NestLink MySQL schema
└── README.md
