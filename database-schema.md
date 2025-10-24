# Psyqui Database Schema Documentation

**Last Updated:** October 24, 2025  
**Database:** PostgreSQL (Supabase for Production, Replit/Neon for Development)

---

## Table of Contents
1. [Users](#users-table)
2. [Clients](#clients-table)
3. [Appointments](#appointments-table)
4. [Session Notes](#session-notes-table)
5. [Session Transcriptions](#session-transcriptions-table)
6. [Resources](#resources-table)
7. [Therapist Balances](#therapist-balances-table)
8. [Notifications Log](#notifications-log-table)
9. [PgBoss Job Queue Tables](#pgboss-job-queue-tables)

---

## Users Table

**Table Name:** `users`  
**Purpose:** Stores therapist and admin user accounts with multi-tenant support

### Columns

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | VARCHAR | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique user ID (UUID) |
| `username` | TEXT | NOT NULL, UNIQUE | Login username |
| `password` | TEXT | NOT NULL | Bcrypt hashed password |
| `role` | TEXT | NOT NULL, DEFAULT 'therapist' | User role: "superadmin" or "therapist" |
| `full_name` | TEXT | NOT NULL | Full name of therapist/admin |
| `email` | TEXT | | Email address for notifications |
| `phone` | TEXT | | Phone number for WhatsApp |
| `timezone` | TEXT | NOT NULL, DEFAULT 'America/Mexico_City' | IANA timezone (e.g., 'America/Los_Angeles') |
| `is_active` | INTEGER | NOT NULL, DEFAULT 1 | 1 = active, 0 = inactive |
| `invitation_token` | TEXT | | Unique token for invitation link |
| `invitation_status` | TEXT | DEFAULT 'pending' | "pending", "accepted", "expired" |
| `invitation_expires_at` | TIMESTAMP | | Expiry date for invitation |
| `subscription_tier` | TEXT | DEFAULT 'free' | "free", "basic", "pro", "enterprise" |
| `subscription_status` | TEXT | DEFAULT 'trial' | "trial", "active", "cancelled", "suspended" |
| `billing_date` | TEXT | | Next billing date (ISO string) |
| `trial_ends_at` | TIMESTAMP | | Trial expiration date |
| `stripe_secret_key` | TEXT | | Therapist's Stripe secret key (Pro/Enterprise) |
| `stripe_publishable_key` | TEXT | | Therapist's Stripe publishable key (Pro/Enterprise) |
| `reset_password_token` | TEXT | | Token for password reset |
| `reset_password_expires` | TIMESTAMP | | Expiry for reset token |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Account creation timestamp |

### Indexes
```sql
CREATE UNIQUE INDEX idx_users_username ON users(username);
```

### Notes
- Multi-tenant architecture: Each therapist is isolated by `id`
- Passwords are bcrypt hashed (auto-upgrade from plain text on login)
- Stripe keys only for Pro/Enterprise tiers (custom payment processing)
- Basic tier uses platform Stripe keys with 3% commission

---

## Clients Table

**Table Name:** `clients`  
**Purpose:** Stores client/patient information for each therapist

### Columns

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | VARCHAR | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique client ID (UUID) |
| `therapist_id` | VARCHAR | NOT NULL, REFERENCES users(id) | Owner therapist (multi-tenant isolation) |
| `name` | TEXT | NOT NULL | Client's full name |
| `email` | TEXT | | Client's email address |
| `phone` | TEXT | | Client's phone number (WhatsApp) |
| `date_of_birth` | TEXT | | Client's date of birth (ISO string) |
| `address` | TEXT | | Client's address |
| `emergency_contact` | TEXT | | Emergency contact information |
| `notes` | TEXT | | General notes about the client |
| `notification_preferences` | TEXT | NOT NULL, DEFAULT 'both' | "email", "whatsapp", or "both" |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Client record creation timestamp |

### Foreign Keys
```sql
ALTER TABLE clients 
  ADD CONSTRAINT fk_clients_therapist 
  FOREIGN KEY (therapist_id) REFERENCES users(id);
```

### Notes
- Each client belongs to exactly one therapist
- Notification preferences control how reminders are sent
- Phone numbers should be in international format for WhatsApp

---

## Appointments Table

**Table Name:** `appointments`  
**Purpose:** Stores all therapy appointments with payment and notification tracking

### Columns

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | VARCHAR | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique appointment ID (UUID) |
| `therapist_id` | VARCHAR | NOT NULL, REFERENCES users(id) | Owner therapist (multi-tenant isolation) |
| `client_id` | VARCHAR | REFERENCES clients(id) ON DELETE CASCADE | Associated client |
| `client_name` | TEXT | NOT NULL | Client name (backward compatibility) |
| `client_phone` | TEXT | | Phone number for WhatsApp links |
| `date` | TEXT | NOT NULL | Appointment date (ISO format: YYYY-MM-DD) |
| `time` | TEXT | NOT NULL | Appointment time (24h format: HH:MM) |
| `session_type` | TEXT | NOT NULL | "Primera Vez", "Seguimiento", "Evaluación" |
| `location_type` | TEXT | NOT NULL, DEFAULT 'presencial' | "online" or "presencial" |
| `status` | TEXT | NOT NULL | "Confirmada", "Pendiente", "Por Pagar" |
| **Payment Tracking** |
| `payment_status` | TEXT | NOT NULL, DEFAULT 'Pendiente' | "Pagado", "Pendiente", "Parcial" |
| `payment_method` | TEXT | | "Efectivo", "Transferencia", "Stripe", "Pro-Bono" |
| `session_price` | INTEGER | DEFAULT 0 | Price in MXN (whole number, not cents) |
| `amount_paid` | INTEGER | DEFAULT 0 | Amount paid in MXN |
| `payment_date` | TEXT | | Date when payment was made |
| `payment_notes` | TEXT | | Optional notes about payment |
| **Stripe Integration** |
| `stripe_payment_link` | TEXT | | Stripe Payment Link URL |
| `stripe_payment_id` | TEXT | | Stripe Payment Intent ID |
| `stripe_paid_at` | TIMESTAMP | | When payment was completed via Stripe |
| `stripe_account_type` | TEXT | | "platform" (Basic tier) or "custom" (Pro/Enterprise) |
| `commission_amount` | INTEGER | DEFAULT 0 | Psyqui commission in cents (MXN) - 3% for Basic tier |
| `therapist_net_amount` | INTEGER | DEFAULT 0 | Therapist earnings after commission in cents (MXN) |
| **Notification Tracking** |
| `last_reminder_sent` | TIMESTAMP | | Last time any reminder was sent (any type) |
| `payment_reminder_count` | INTEGER | DEFAULT 0 | Count of payment reminders sent (max 2: 24h + 1week) |

### Foreign Keys
```sql
ALTER TABLE appointments 
  ADD CONSTRAINT fk_appointments_therapist 
  FOREIGN KEY (therapist_id) REFERENCES users(id);

ALTER TABLE appointments 
  ADD CONSTRAINT fk_appointments_client 
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE;
```

### Notes
- **Date/Time Storage:** Stored as text in therapist's timezone (parsed with TZDate library)
- **Notification System:** Uses PgBoss job queue to schedule reminders based on appointment datetime
- **Payment Model:**
  - Basic tier: Uses platform Stripe account with 3% commission
  - Pro/Enterprise tier: Uses therapist's custom Stripe account (0% commission)
- **Cascading Deletes:** Deleting a client also deletes all their appointments

---

## Session Notes Table

**Table Name:** `session_notes`  
**Purpose:** Clinical notes for each therapy session (HIPAA-compliant)

### Columns

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | VARCHAR | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique note ID (UUID) |
| `therapist_id` | VARCHAR | NOT NULL, REFERENCES users(id) | Owner therapist (multi-tenant isolation) |
| `appointment_id` | VARCHAR | NOT NULL, REFERENCES appointments(id) ON DELETE CASCADE | Associated appointment |
| `client_id` | VARCHAR | NOT NULL, REFERENCES clients(id) ON DELETE CASCADE | Associated client |
| `notes` | TEXT | | Session notes |
| `diagnosis` | TEXT | | Diagnosis information |
| `treatment_plan` | TEXT | | Treatment plan details |
| `follow_up_notes` | TEXT | | Follow-up notes for next session |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Note creation timestamp |

### Foreign Keys
```sql
ALTER TABLE session_notes 
  ADD CONSTRAINT fk_session_notes_therapist 
  FOREIGN KEY (therapist_id) REFERENCES users(id);

ALTER TABLE session_notes 
  ADD CONSTRAINT fk_session_notes_appointment 
  FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE;

ALTER TABLE session_notes 
  ADD CONSTRAINT fk_session_notes_client 
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE;
```

---

## Session Transcriptions Table

**Table Name:** `session_transcriptions`  
**Purpose:** AI-powered video call transcriptions (Pro/Enterprise feature)

### Columns

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | VARCHAR | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique transcription ID (UUID) |
| `therapist_id` | VARCHAR | NOT NULL, REFERENCES users(id) | Owner therapist (multi-tenant isolation) |
| `appointment_id` | VARCHAR | NOT NULL, REFERENCES appointments(id) ON DELETE CASCADE | Associated appointment |
| `client_id` | VARCHAR | NOT NULL, REFERENCES clients(id) ON DELETE CASCADE | Associated client |
| `meeting_id` | TEXT | | VideoSDK meeting/room ID |
| `transcription_text` | TEXT | | Full transcription of the session |
| `ai_summary` | TEXT | | AI-generated summary |
| `key_insights` | TEXT[] | | Array of key insights extracted by AI |
| `sentiment` | TEXT | | "positive", "neutral", "negative" |
| `duration` | INTEGER | | Session duration in minutes |
| `processing_status` | TEXT | NOT NULL, DEFAULT 'pending' | "pending", "processing", "completed", "failed" |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Transcription creation timestamp |
| `updated_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Last update timestamp |

### Notes
- Only available for Pro/Enterprise tiers
- Uses VideoSDK for video call integration
- AI processing for insights and summaries

---

## Resources Table

**Table Name:** `resources`  
**Purpose:** PDF guides, audio meditations, and therapeutic resources

### Columns

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | VARCHAR | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique resource ID (UUID) |
| `title` | TEXT | NOT NULL | Resource title |
| `description` | TEXT | NOT NULL | Resource description |
| `type` | TEXT | NOT NULL | "pdf", "audio", "video" |
| `file_url` | TEXT | NOT NULL | URL to the resource file (Object Storage) |
| `category` | TEXT | NOT NULL | "respiracion", "meditacion", "ejercicios", "psicoeducacion" |
| `tier` | TEXT | NOT NULL, DEFAULT 'free' | "free", "basic", "pro" - access tier requirement |
| `thumbnail_url` | TEXT | | Optional thumbnail image |
| `duration_minutes` | INTEGER | | Duration for audio/video resources |
| `is_system_wide` | INTEGER | NOT NULL, DEFAULT 0 | 0 = therapist exclusive, 1 = system-wide (admin) |
| `created_by_id` | VARCHAR | NOT NULL, REFERENCES users(id) | Creator user ID |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Resource creation timestamp |

### Notes
- Resources stored in Replit Object Storage
- Can be shared with clients via WhatsApp
- System-wide resources created by admins, therapist-specific created by individual therapists

---

## Therapist Balances Table

**Table Name:** `therapist_balances`  
**Purpose:** Track earnings and payouts for Basic tier therapists (platform Stripe model)

### Columns

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | VARCHAR | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique balance record ID (UUID) |
| `therapist_id` | VARCHAR | NOT NULL, UNIQUE, REFERENCES users(id) | Owner therapist (one row per therapist) |
| `total_earned` | INTEGER | DEFAULT 0, NOT NULL | Total gross earnings in cents (MXN) |
| `total_commission` | INTEGER | DEFAULT 0, NOT NULL | Total Psyqui commission in cents (MXN) - 3% |
| `available_balance` | INTEGER | DEFAULT 0, NOT NULL | Available for payout in cents (MXN) |
| `total_paid_out` | INTEGER | DEFAULT 0, NOT NULL | Total amount already paid out in cents (MXN) |
| `last_payout_date` | TIMESTAMP | | Date of last payout |
| `updated_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Last balance update |

### Notes
- Only used for Basic tier therapists (platform Stripe model)
- Pro/Enterprise tier therapists receive payments directly (no balance tracking needed)
- All amounts stored in cents for precision

---

## Notifications Log Table

**Table Name:** `notifications_log`  
**Purpose:** Track all sent notifications to avoid duplicates and provide audit trail

### Columns

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | VARCHAR | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique log entry ID (UUID) |
| `therapist_id` | VARCHAR | NOT NULL, REFERENCES users(id) | Owner therapist (multi-tenant isolation) |
| `appointment_id` | VARCHAR | NOT NULL, REFERENCES appointments(id) | Associated appointment |
| `client_id` | VARCHAR | REFERENCES clients(id) ON DELETE CASCADE | Associated client (if applicable) |
| `recipient_type` | TEXT | NOT NULL | "client" or "therapist" |
| `notification_type` | TEXT | NOT NULL | Type of notification (see below) |
| `channel` | TEXT | NOT NULL | "email" or "whatsapp" |
| `recipient_contact` | TEXT | NOT NULL | Email address or phone number |
| `status` | TEXT | NOT NULL, DEFAULT 'sent' | "sent", "failed", "pending" |
| `error_message` | TEXT | | Error details if failed |
| `sent_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Notification send timestamp |

### Notification Types
- `appointment_reminder_30min` - Client reminder 30 minutes before appointment
- `appointment_reminder_15min` - Therapist reminder 15 minutes before appointment
- `payment_reminder_24hrs` - Payment reminder 24 hours after appointment
- `payment_reminder_1week` - Payment reminder 1 week after appointment
- `daily_summary` - Therapist daily summary at 7am

---

## PgBoss Job Queue Tables

**Schema:** `pgboss`  
**Purpose:** Job queue system for scalable notification scheduling

### Tables (Auto-created by PgBoss)

PgBoss automatically creates and manages these tables in the `pgboss` schema:

- `pgboss.job` - Active and scheduled jobs
- `pgboss.version` - Schema version tracking
- `pgboss.schedule` - Recurring job schedules (e.g., daily summaries)
- `pgboss.subscription` - Job queue subscriptions
- `pgboss.archive` - Completed job history

### Job Configuration

**Jobs Scheduled:**
- `client-appointment-reminder` - 30 minutes before appointment
- `therapist-appointment-reminder` - 15 minutes before appointment
- `payment-reminder-24h` - 24 hours after appointment
- `payment-reminder-1week` - 7 days after appointment
- `daily-summary-{therapistId}` - Daily at 7am in therapist's timezone

**Configuration:**
- Retry limit: 2 retries for failed jobs
- Retry delay: 60 seconds between retries
- Retention: Completed jobs kept for 24 hours
- Connection: Uses same DATABASE_URL as main application

### Notes
- PgBoss handles job scheduling, retries, and deduplication automatically
- No manual management required - jobs are created/cancelled via appointment routes
- Scales horizontally across multiple server instances

---

## Migration Notes

### Syncing to Production (Supabase)

1. **Run the provided SQL migration script** in Supabase SQL Editor
2. **Verify PgBoss schema creation** will happen automatically on first app startup
3. **No additional configuration needed** for job queue tables

### Development Workflow

```bash
# Update schema in code (shared/schema.ts)
# Push to development database
npm run db:push

# For production, manually run SQL migration in Supabase
```

---

## Data Relationships

```
users (therapists)
  ├── clients (1:many)
  │     ├── appointments (1:many)
  │     │     ├── session_notes (1:1)
  │     │     ├── session_transcriptions (1:1)
  │     │     └── notifications_log (1:many)
  │     └── session_notes (1:many)
  ├── appointments (1:many)
  ├── resources (1:many - as creator)
  ├── therapist_balances (1:1)
  └── notifications_log (1:many)
```

---

## Security & Compliance

### HIPAA Compliance
- All clinical data (session notes, transcriptions) isolated by `therapist_id`
- No cross-therapist data access
- Cascade deletes maintain referential integrity
- Session-based authentication with server-side storage

### Data Isolation
- Every query filtered by authenticated user's `therapist_id`
- Role-based access control (superadmin vs therapist)
- Foreign key constraints enforce data relationships

### Password Security
- Bcrypt hashing for all passwords
- Auto-upgrade from legacy plain-text passwords
- Password reset with time-limited tokens

---

**Version:** 1.0  
**Schema File:** `shared/schema.ts`  
**Last Migration:** October 24, 2025 - Added notification tracking fields to appointments table
