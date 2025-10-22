# Mental Health Therapist Dashboard

## Overview

This project is a professional, mobile-first dashboard for mental health therapists in Mexico, designed to manage appointments, track clients, and monitor practice statistics. It features a calming, therapeutic aesthetic, supports Spanish language, and prioritizes clarity for on-the-go practitioners. The system includes a complete appointment booking system, interactive calendar, real-time statistics, client management, session notes, a financial module with payment tracking, and robust video call integration. It is built as a HIPAA-compliant, multi-tenant SaaS platform with invitation-based therapist onboarding, subscription tier management, and a super admin dashboard for business metrics.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes (October 2025)

### Password Reset System
- Implemented complete password reset flow with email-based token verification
- Added `/reset-password-request` page for users to request password reset
- Added `/reset-password/:token` page for users to set new password with token validation
- Backend API routes: `POST /api/auth/request-password-reset` and `POST /api/auth/reset-password`
- Email service integration using Resend for sending reset instructions
- Reset tokens expire after 1 hour for security
- Added "¿Olvidaste tu contraseña?" link on login page

### Client Management Enhancements
- Added full CRUD operations for clients in therapist view
- Edit client dialog with pre-populated form fields (name, phone, email, notes)
- Delete client confirmation dialog with cascade deletion
- CASCADE delete constraints on database level for appointments and session_notes when client is deleted
- All client operations are properly isolated by therapist ID (multi-tenant security)
- UI includes proper loading states and success/error toast notifications

### Branding Updates (October 2025)
- Rebranded platform from "Dashboard de Salud Mental" to **"Psyqui"**
- Created professional logo component with Brain icon and brand typography
- Updated all pages (login, password reset, home) with new branding
- Dynamic user name display in dashboard header (instead of hardcoded "Dr. García")
- Updated page title and meta description for SEO optimization

### Database Management & Production Sync (October 2025)
- **Two-Database Architecture**: Development uses Replit PostgreSQL (`helium`), Production uses Supabase (`psyquidb`)
- Fixed critical production data persistence issue: schema mismatch causing fallback to in-memory storage
- Created `supabase-schema.sql` - master SQL file for syncing production database with development schema
- Created `DATABASE_SYNC_WORKFLOW.md` - comprehensive guide for keeping dev and production databases in sync
- All future schema changes must be applied to BOTH databases (dev auto-updates, production requires manual SQL)
- Production deployment now validates schema before connecting to Supabase

### Resource Library Management (October 2025)
- Implemented full CRUD operations for resource library
- **Create Resource**: "Agregar Recurso" button with dialog for adding new resources with file upload
- **Edit Resource**: Dialog with form to update title, description, category, tier, and duration
- **Delete Resource**: Confirmation dialog with permanent deletion
- **File Upload System**: Integrated ObjectUploader component for uploading files
  - Supports PDF, images (JPG, PNG, GIF, WebP), audio (MP3, WAV, OGG), and video (MP4, WebM, MOV)
  - Auto-detects file type based on extension
  - Uses Replit Object Storage with presigned URLs
  - Max file size: 100MB
- Storage layer methods: `createResource()`, `updateResource()`, and `deleteResource()` in both DbStorage and MemStorage
- Backend API routes: `POST /api/resources`, `PATCH /api/resources/:id`, and `DELETE /api/resources/:id`
- UI features: Add, Edit, and Delete buttons with proper loading states
- Success/error toast notifications for all operations
- Automatic cache invalidation to refresh resource list after updates

### Subscription Tier Enforcement (October 2025)
- **Comprehensive tier-based access control** implemented across all premium features
- **Profile Page Enhancement**: Added "Gestión de Suscripción" section displaying:
  - Current subscription plan with visual badge (Gratis, Básico, Profesional, Enterprise)
  - Feature comparison table with checkmarks/crosses for each tier
  - Pricing for all paid tiers ($299/mes Básico, $599/mes Profesional)
  - Upgrade buttons linking to contact/upgrade flow
- **Stripe Payment Restrictions** (Basic+ only):
  - Free tier users see blue upgrade alert: "Mejora a Plan Básico para usar Stripe"
  - "Generar Link de Pago (Stripe)" button hidden for free tier
  - Link to `/perfil` to view upgrade options
  - Manual payment methods (Efectivo, Transferencia, Pro-Bono) available to all tiers
- **WhatsApp Integration Restrictions** (Basic+ only):
  - Free tier: WhatsApp buttons appear dimmed (`opacity-60`, `text-muted-foreground`)
  - Clicking shows toast: "WhatsApp está disponible en el plan Básico ($299/mes) o superior"
  - No WhatsApp window opens for free tier users
- **Video Call Restrictions** (Basic+ only):
  - Free tier: Video call buttons appear dimmed for online appointments
  - Clicking shows toast: "Las videollamadas están disponibles en el plan Básico ($299/mes) o superior"
  - Video call room does not open for free tier users
- **Testing**: Comprehensive e2e test suite validates all tier restrictions work correctly
- **Implementation**: Client-side checks using `user?.subscriptionTier` with graceful UI degradation
- Demo user (`terapeuta1`) configured as free tier for testing upgrade prompts

## System Architecture

### Frontend Architecture

The frontend uses React with TypeScript, Vite for bundling, and Wouter for client-side routing, emphasizing a mobile-first responsive design. UI components are built with Radix UI primitives and shadcn/ui, styled using Tailwind CSS with a custom, healthcare-optimized color palette. State management is handled by TanStack Query for server state, React Hook Form with Zod for form validation, and React hooks for local component state. A consistent HSL-based color system, spacing scale, and typography define the design system.

### Backend Architecture

The backend is built with Express.js and TypeScript, following a RESTful API design pattern. Data persistence is managed using Drizzle ORM with PostgreSQL (Neon serverless) as the database. Key API routes include authentication (with password reset via email), admin dashboard for aggregated business metrics (excluding patient data), therapist management (invitations, subscriptions), and clinical data routes for appointments, clients, and session notes, with strict role-based access control to ensure HIPAA compliance and data isolation. The system integrates with VideoSDK for video calling, handling token generation and room creation. The database schema includes tables for Users (with roles, invitations, subscriptions, password reset tokens), Appointments, Session Notes, Clients, and Session Transcriptions (for AI features in Pro/Enterprise tiers), all using UUID-based primary keys and `therapistId` for data segregation. Foreign key constraints include CASCADE delete for client-related data (appointments, session notes) to maintain referential integrity.

### Key Architectural Decisions

1.  **Mobile-First Design**: Prioritizes responsive and touch-friendly interfaces.
2.  **Serverless Database**: Utilizes Neon HTTP client for compatibility with serverless environments.
3.  **Type Safety**: Achieved through shared schema types between client and server.
4.  **Component Composition**: Leverages Radix UI for an accessible and flexible design foundation.
5.  **Multi-Tenant Architecture**: Implements role-based access control and data isolation at the database level for HIPAA compliance.
6.  **Session-Based Authentication**: Uses Passport.js with express-session for secure server-side session management.
7.  **Sample Data Initialization**: Automatically seeds default users and sample data for development.

## External Dependencies

### Third-Party UI Libraries

-   Radix UI (primitives for various components)
-   Embla Carousel
-   cmdk (command palette)
-   class-variance-authority (styling)
-   date-fns (date formatting with Spanish locale)
-   react-phone-number-input (international phone input)

### Database & ORM

-   @neondatabase/serverless (Serverless PostgreSQL client)
-   drizzle-orm (Type-safe ORM)
-   drizzle-kit (Migration tooling)
-   drizzle-zod (Schema validation)

### Development Tools

-   esbuild (server-side bundling)
-   tsx (TypeScript execution)

### Authentication & Authorization

-   passport and passport-local (authentication strategy)
-   express-session with memorystore (session management)

### Video Communication

-   VideoSDK (for real-time video calls, token generation, and room management)

### Production Database

-   Supabase PostgreSQL (for production data persistence)

### Payment Processing

-   Stripe (for subscription management and payment processing)
-   Resend (for transactional emails including password resets)

## Business Model & Subscription Tiers

Psyqui operates on a tiered subscription model designed to support therapists at different stages of their practice:

### Tier 1: Free
- Basic appointment management
- Client tracking
- Session notes
- Manual payment tracking (cash, transfer, pro-bono)
- Email support

### Tier 2: Basic ($X/month)
- All Free tier features
- **Commission-based payment processing** (Psyqui handles Stripe integration, charges commission on payments)
- Video call integration
- WhatsApp integration
- Access to client resource library (PDFs, meditation files)
- Priority email support

### Tier 3: Professional ($Y/month)
- All Basic tier features
- **Custom payment gateway keys** (therapists can use their own Stripe/PayPal accounts - no commission)
- AI transcription for video sessions
- Upload custom resources to library
- Advanced analytics
- Priority phone/video support

### Tier 4: Enterprise (Custom pricing)
- All Professional tier features
- White-label branding options
- Custom integrations
- Dedicated account manager
- HIPAA compliance certification assistance
- Multi-location support

**Key Strategic Decision**: Moving custom payment keys from Tier 2 to Tier 3 allows Psyqui to build sustainable revenue through commissions in the mid-tier, while offering premium features for advanced practitioners who want full control of their payment processing.

## Platform Stripe Implementation

### Dual Stripe Architecture

Psyqui implements a sophisticated dual-Stripe model to support both commission-based and direct payment processing:

**Basic Tier (Platform Stripe with 3% Commission)**
- Uses platform Stripe account credentials (`PLATFORM_STRIPE_SECRET_KEY`, `PLATFORM_STRIPE_PUBLISHABLE_KEY`)
- Psyqui processes all payments through its Stripe account
- 3% commission automatically calculated and tracked per transaction
- Therapist receives 97% of payment amount
- All commission and balance data stored in `therapist_balances` table (amounts in cents for precision)
- Webhook endpoint (`/api/stripe/webhook`) processes payment confirmations and updates therapist balances

**Professional/Enterprise Tier (Custom Stripe - 0% Commission)**
- Therapists configure their own Stripe secret/publishable keys
- Payments go directly to therapist's Stripe account
- Psyqui facilitates payment link creation but doesn't touch funds
- Zero commission - therapist keeps 100% of revenue

### Technical Implementation

**Database Schema:**
- `appointments` table: Added `stripeAccountType` ('platform' | 'custom'), `commissionAmount`, `therapistNetAmount`
- `therapist_balances` table: Tracks `availableBalance`, `totalEarned`, `totalCommission`, `totalPaidOut` (all in cents)

**Payment Flow:**
1. Therapist generates payment link via `/api/appointments/:id/create-payment-link`
2. Backend checks `subscriptionTier` to determine which Stripe account to use
3. For Basic tier: Calculate 3% commission, store metadata in payment link
4. Create Stripe payment link with appropriate account credentials
5. Update appointment with `stripeAccountType` and commission details

**Webhook Processing:**
1. Stripe sends `checkout.session.completed` event to `/api/stripe/webhook`
2. Verify webhook signature using `PLATFORM_STRIPE_WEBHOOK_SECRET`
3. Extract appointment ID and payment metadata
4. Update appointment status to "Pagado"
5. If platform payment: Update `therapist_balances` with net amount and commission (in cents)

**Balance Tracking API:**
- `GET /api/therapist/balance` - Returns current balance, earnings, and commission totals (converted from cents to pesos for display)

**UI/UX:**
- Payment dialog shows commission notice for Basic tier users
- Profile page clearly differentiates: "Pagos con Stripe (comisión 3%)" vs "Tus propias llaves de Stripe (sin comisión)"
- Upgrade prompts encourage Basic users to upgrade to Pro for commission-free payments