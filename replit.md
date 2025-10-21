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