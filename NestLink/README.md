# NestLink

One place for everyday community living: maintenance, notices, amenities, EV charging, bills, visitor passes, local services and more.

The dashboard includes a responsive rotating society-image hero. New accounts begin with useful starter content so bills and personal modules are not blank on first sign-in.

## Run

```bash
npm install
npm run dev
```

This starts the frontend and the included local demo API together. Open the local URL printed by Vite, normally `http://localhost:5173`.

## MySQL

1. Open MySQL Workbench or phpMyAdmin.
2. Run [database/nestlink_mysql.sql](database/nestlink_mysql.sql).
3. Copy `.env.example` to `.env` and enter your MySQL credentials.
4. Start the MySQL API:

```bash
npm run mysql:api
```

The MySQL schema contains 21 connected tables, views, indexes, a trigger, and an amenity-booking procedure. `database/queries.mysql.sql` contains short join, aggregate, view, subquery, transaction, and trigger demonstrations for the presentation. The visual app stays frontend-first; the MySQL API exposes clean examples for registration, maintenance, bills, and bookings.

Create an account from the sign-up page, then sign in with it.
