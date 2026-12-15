# NestLink MySQL ER Model

```mermaid
erDiagram
  USERS ||--o{ NOTICES : posts
  USERS ||--o{ MAINTENANCE_REQUESTS : raises
  USERS ||--o{ EVENT_RSVPS : sends
  EVENTS ||--o{ EVENT_RSVPS : has
  USERS ||--o{ AMENITY_BOOKINGS : makes
  FACILITIES ||--o{ AMENITY_BOOKINGS : receives
  USERS ||--o{ CHARGING_SESSIONS : starts
  CHARGING_STATIONS ||--o{ CHARGING_SESSIONS : hosts
  USERS ||--o{ UTILITY_BILLS : receives
  UTILITY_BILLS ||--o{ BILL_PAYMENTS : has
  USERS ||--o{ MARKETPLACE_LISTINGS : sells
  USERS ||--o{ VISITOR_PASSES : creates
  USERS ||--o{ DELIVERIES : receives
  USERS ||--o{ COMMUNITY_POSTS : writes
  COMMUNITY_POSTS ||--o{ COMMUNITY_RESPONSES : receives
  USERS ||--o{ COMMUNITY_RESPONSES : gives
  POLLS ||--o{ POLL_OPTIONS : offers
  POLLS ||--o{ POLL_VOTES : receives
  USERS ||--o{ POLL_VOTES : casts
```

The schema has 21 tables, two views, useful indexes, one trigger, and a transaction-safe amenity booking procedure.
