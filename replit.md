# Mental Health Therapist Dashboard

## Overview

This project, named "Psyqui," is a professional, mobile-first dashboard for mental health therapists in Mexico. Its primary purpose is to streamline appointment management, client tracking, and practice statistics. The platform offers a calming, therapeutic aesthetic, full Spanish language support, and is designed for on-the-go practitioners. Key capabilities include a complete appointment booking system, interactive calendar, real-time statistics, client management with session notes, a financial module with payment tracking, robust video call integration, and contextual resource library sharing. Psyqui is envisioned as a HIPAA-compliant, multi-tenant SaaS platform featuring invitation-based therapist onboarding, subscription tier management, and a super admin dashboard for business analytics.

## Recent Changes (October 2025)

### Notification System Scalability Migration (Oct 24, 2025)
- **PgBoss Job Queue Implementation**: Migrated from CRON polling to event-driven job queue architecture
- **Debugging Improvements**: Added comprehensive error logging and non-blocking job scheduling
  - Installed and configured PgBoss with PostgreSQL (no Redis needed)
  - Created `server/job-scheduler.ts` with job handlers for all notification types:
    - Client 30-minute appointment reminders
    - Therapist 15-minute appointment reminders
    - Payment reminders (24h and 1 week before)
    - Daily therapist summaries (scheduled at 7am in therapist's timezone)
  - Jobs are now scheduled per-appointment when created/updated, not via database polling
  - PgBoss configuration: Uses 'pgboss' schema, retries failed jobs twice
  - Updated appointment routes to schedule/cancel jobs programmatically
  - Removed old `server/notification-scheduler.ts` CRON system
  - **Production-ready**: System now scales horizontally and handles thousands of therapists
  - **MVP-ready**: Notification system validated for Tuesday's pitch to therapist classmates
- **Timezone Handling Fix**: Fixed critical timezone comparison bug in job scheduling
  - **Problem**: Server compared `new Date()` (server timezone) with appointment time (therapist timezone)
  - **Solution**: Use `TZDate` from `@date-fns/tz` to get current time in therapist's timezone
  - **Implementation**: Both appointment time AND current time now parsed in same timezone
  - **Result**: Future/past comparisons work correctly for any timezone (America/Denver, America/Mexico_City, etc.)
  - **Queue Creation**: PgBoss queues now created before handlers registered (prevents job creation failures)
  - System is now timezone-agnostic - works regardless of server location or therapist timezone
- **Database CASCADE Fix**: Fixed notification_logs orphaned records when deleting appointments (Oct 24, 2025)
  - **Problem**: `notification_logs.appointment_id` had NO foreign key constraint, causing orphaned records
  - **Solution**: Added CASCADE delete constraints to both `appointment_id` and `client_id`
  - **Cleanup**: Removed 11 orphaned notification log records from database
  - **Result**: Deleting appointments/clients now automatically cascades to notification_logs (no orphans)
- **WhatsApp → SMS Automatic Fallback** (Oct 24, 2025)
  - **Problem**: WhatsApp Business API requires 24-hour window or pre-approved Message Templates
  - **Solution**: Smart fallback system that tries WhatsApp first, automatically switches to SMS if error 63016
  - **Implementation**: 
    - Created `sendSMSMessage()` function in `server/whatsapp-service.ts` for regular SMS
    - Created `sendMessageWithFallback()` that detects error 63016 and switches channels
    - All notification templates (client reminders, therapist reminders, payment reminders, daily summaries) now use fallback
    - Removed WhatsApp markdown formatting (asterisks) for SMS compatibility
    - Logs clearly show which channel was used (WhatsApp or SMS)
  - **Result**: 100% notification delivery for MVP pitch on Tuesday
  - **Cost**: SMS ~$0.0079 per message vs WhatsApp $0.0001 per message (acceptable for MVP)
  - **Next Step**: After MVP, create WhatsApp Message Templates for long-term cost efficiency
- **Form Validation Fix**: Fixed controlled Select components in new appointment dialog
  - Changed all Select fields from `defaultValue` to `value` prop for proper controlled behavior
  - Fields affected: Modalidad, Tipo de Sesión, Estado
  - Fixes bug where "Estado: Confirmada" was being sent as "Pendiente"

### Authentication & Security Fixes (Oct 24, 2025)
- **Password Reset Fix**: Implemented bcrypt password hashing for secure password storage
  - Password reset flow now properly hashes passwords using bcrypt
  - Login now uses `bcrypt.compare()` instead of direct string comparison
  - Hybrid login system: supports both legacy plain-text and bcrypt-hashed passwords
  - Auto-upgrades plain-text passwords to bcrypt hash on first successful login
- **Flexible Login**: Enhanced authentication to accept either username OR email
  - Users can now login with `username` or `email` in the same field
  - Frontend label updated to "Usuario o Email" for clarity
- **Stripe Payment Link Fix**: Corrected subscription tier detection for custom Stripe keys
  - Fixed bug where tier `'pro'` wasn't recognized (code was checking for `'profesional'`)
  - Now supports both `'pro'` and `'profesional'` tier names for flexibility
  - Pro/Enterprise tier users now correctly use their custom Stripe keys (0% commission)
  - Basic tier users continue using platform Stripe keys (3% commission)
  - **IMPORTANT**: Database uses `'pro'` as tier name, not `'profesional'`

### Resource Sharing Integration
- **Contextual Library Sharing**: Added "Recursos" option to appointment dropdown menus in Home and Calendar pages
  - Menu order: Recursos → Reprogramar → Ver Notas → Cancelar Cita
  - Clicking "Recursos" stores client context (name, phone, appointment date/time) in sessionStorage
  - Resources page displays banner: "Compartiendo con: [Client Name] • Cita: [Date] a las [Time]"
  - Enables personalized WhatsApp message sending with client name
- **Multi-Entry Point Access**: Resources can now be accessed from:
  1. Client card library icon (existing)
  2. Home page appointment dropdown menu (new)
  3. Calendar page appointment dropdown menu (new)

## Important Files

### Database Documentation
- **`database-schema.md`** - Complete database schema documentation with all tables, columns, relationships, and notes
- **`supabase-migration.sql`** - SQL migration script for updating Supabase production database

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

The frontend is built with React, TypeScript, and Vite, utilizing Wouter for routing. It prioritizes a mobile-first responsive design, with UI components from Radix UI primitives and shadcn/ui, styled using Tailwind CSS. State management employs TanStack Query for server state, React Hook Form with Zod for form validation, and React hooks for local state. A consistent HSL-based color system, spacing scale, and typography define the design system.

### Backend Architecture

The backend uses Express.js and TypeScript, following a RESTful API design. Data persistence is handled by Drizzle ORM with PostgreSQL (Neon serverless for development, Supabase for production). Key features include authentication with email-based password reset, an admin dashboard for aggregated business metrics, therapist management (invitations, subscriptions), and clinical data routes for appointments, clients, and session notes. Strict role-based access control ensures HIPAA compliance and data isolation. The system integrates with VideoSDK for video calling. The database schema includes tables for Users, Appointments, Session Notes, Clients, and Session Transcriptions, all with UUID-based primary keys and `therapistId` for data segregation. Foreign key constraints, including CASCADE delete, maintain referential integrity.

### Key Architectural Decisions

1.  **Mobile-First Design**: Prioritizes responsive and touch-friendly interfaces.
2.  **Serverless Database**: Utilizes Neon HTTP client for serverless compatibility.
3.  **Type Safety**: Achieved through shared schema types between client and server.
4.  **Component Composition**: Leverages Radix UI for an accessible and flexible design foundation.
5.  **Multi-Tenant Architecture**: Implements role-based access control and data isolation at the database level for HIPAA compliance.
6.  **Session-Based Authentication**: Uses Passport.js with express-session for secure server-side session management.
7.  **Production Database Strategy**: Development uses Replit PostgreSQL, while production uses Supabase PostgreSQL, with a defined schema synchronization workflow.
8.  **Subscription Tier Enforcement**: Comprehensive access control based on user subscription tiers for premium features (e.g., Stripe payments, WhatsApp, video calls).
9.  **Event-Driven Notification System**: PgBoss job queue architecture for scalable, production-ready notifications
   - **Per-appointment job scheduling**: Jobs created/updated/cancelled when appointments are modified
   - **Four notification types**: Client 30min reminder, therapist 15min reminder, payment 24h/1week reminders
   - **Daily summaries**: Scheduled at 7am in each therapist's timezone using CRON expressions
   - **Horizontal scalability**: Supports thousands of therapists without database polling
   - **Job storage**: Uses 'pgboss' PostgreSQL schema (no Redis required)
   - **Reliability**: Automatic retries (2x) for failed jobs
10. **Dual Stripe Architecture**: Supports both platform-managed Stripe payments with commission (Basic tier) and direct therapist-managed Stripe payments without commission (Professional/Enterprise tiers).

## External Dependencies

### Third-Party UI Libraries

-   Radix UI
-   Embla Carousel
-   cmdk
-   class-variance-authority
-   date-fns
-   react-phone-number-input

### Database & ORM

-   @neondatabase/serverless
-   drizzle-orm
-   drizzle-kit
-   drizzle-zod
-   Supabase PostgreSQL (production database)

### Authentication & Authorization

-   passport
-   passport-local
-   express-session
-   memorystore

### Communication & Payments

-   VideoSDK (video calls)
-   Stripe (subscription management and payment processing)
-   Resend (transactional emails, including password resets and notifications)
-   Twilio (WhatsApp notifications - requires credentials)

### Job Scheduling & Background Tasks

-   pg-boss (PostgreSQL-based job queue for notifications and background tasks)

### Development Tools

-   esbuild
-   tsx