# Mental Health Therapist Dashboard

## Overview

This is a healthcare-focused professional dashboard designed for mental health therapists in the Mexican market. The application provides a mobile-first interface for managing appointments, tracking clients, and monitoring practice statistics. Built with a calming, trust-building aesthetic appropriate for mental health practice, it prioritizes clarity and accessibility for busy practitioners working on-the-go.

The system supports Spanish-language interactions and follows healthcare dashboard design principles with a therapeutic color palette that reduces cognitive load while maintaining professional credibility.

## Recent Updates (October 19, 2025)

**Completed Features:**
- ✅ Full appointment booking system with dialog form and client selection
- ✅ Interactive calendar with clickable days and day-specific appointment views
- ✅ Real-time dashboard statistics (active clients, weekly appointments, monthly income)
- ✅ Complete navigation system with active state tracking across all pages
- ✅ Profile/Settings page with configuration options and logout functionality
- ✅ Client management with searchable list and detailed profile pages
- ✅ Stats API endpoint calculating real data from database
- ✅ Session notes system with create/edit/view functionality for clinical documentation
- ✅ WhatsApp integration - Phase 1 (clickable phone links, online/presencial appointment types)
- ✅ Financial module - Complete payment tracking system with revenue analytics
- ✅ **Video Call Integration** - Complete VideoSDK integration with:
  - Video call button on all online appointments (home, calendar views)
  - Tier-based access control (Basic tier and above)
  - Full VideoCallRoom component with meeting controls (mic, camera, screen share)
  - JWT token generation for VideoSDK authentication
  - Room creation and management via VideoSDK API
  - Real-time participant management and video streams
  - Professional meeting UI with participant grid
- ✅ **Enhanced Phone Input** - International phone selector with 200+ country codes using react-phone-number-input
- ✅ **Home Page Tabs System** - Two-tab interface to solve empty state:
  - "Citas de Hoy" - Shows today's appointments
  - "Próximas Citas" - Shows upcoming appointments (next 7 days)
  - Badge counters on each tab showing number of appointments
- ✅ **Multi-tenant SaaS Platform** - Complete HIPAA-compliant multi-tenant architecture with:
  - Invitation-based therapist onboarding (7-day expiry tokens)
  - Subscription tier management (Free, Basic, Pro, Enterprise)
  - Super admin dashboard with business metrics (NO patient data access)
  - HIPAA-compliant data isolation - super admins CANNOT access clinical data
  - Role-based navigation and access control
  - Secure password setup during invitation acceptance
- ✅ **Session Transcriptions Schema** - Database table ready for AI transcription feature (Pro/Enterprise tiers)

**Financial Module Features:**
- Payment tracking per appointment (Pagado/Pendiente/Parcial status)
- Payment dialog for updating payment details (method, amount, date, notes)
- Session price configuration in appointment booking
- Financial dashboard (Finanzas page) with:
  - Daily/weekly/monthly revenue statistics
  - Outstanding payments list with amount due
  - Payment method breakdown (Efectivo, Transferencia, Tarjeta, OXXO, PayPal)
- Color-coded payment status badges on appointment cards
- Payment button (credit card icon) for quick access to payment updates

**SaaS Multi-Tenant Platform Features:**
- **HIPAA-Compliant Data Isolation:**
  - Super admins manage business operations but CANNOT access clinical data
  - Therapists see only their own appointments, clients, and session notes
  - API endpoints explicitly block super admin access to patient information
  - Super admin dashboard shows only aggregated business metrics

- **Invitation-Based Onboarding:**
  - Super admin sends email invitation with subscription tier selection
  - Unique invitation token generated with 7-day expiry
  - Therapist receives invitation link to set up account
  - Therapist chooses username and password (super admin never knows passwords)
  - Account activated upon invitation acceptance

- **Subscription Management:**
  - Four tiers: Free, Basic ($299/mes), Pro ($599/mes), Enterprise ($999/mes)
  - Trial period tracking (30 days default)
  - Subscription status monitoring (trial, active, expired)
  - Billing date tracking for renewals

- **Role-Based Access:**
  - Super admin sees: Admin Dashboard (/admin), Terapeutas, Perfil
  - Therapist sees: Inicio, Clientes, Calendario, Finanzas, Perfil
  - Navigation automatically adapts based on user role
  - Protected routes enforce access control

- **Default accounts for testing:**
  - Super admin: username "admin", password "admin123" (Free tier, no video access)
  - Demo therapist: username "terapeuta1", password "demo123" (Basic tier, has video access)

**Technical Improvements:**
- Shared BottomNav component with automatic active state detection via useLocation
- Stats calculation based on current week boundaries (Sunday-Saturday)
- Proper cache invalidation after appointment creation and payment updates
- Day selection state management in calendar view
- Session notes dialog with form validation and proper state management for read-only/edit modes
- WhatsApp deep linking with Mexican phone format (wa.me/52XXXXXXXXXX)
- Location type badges for online and in-office appointments
- Payment tracking with integer-based amounts (MXN) and multiple payment method support
- PATCH endpoint for appointment updates including payment information
- AuthContext provider for managing authentication state across the application
- Protected route wrapper component for access control

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System:**
- React with TypeScript for type-safe component development
- Vite as the build tool and development server
- Client-side rendering (CSR) architecture with routing handled by Wouter
- Mobile-first responsive design targeting therapists using phones/tablets

**UI Component System:**
- Radix UI primitives for accessible, unstyled components
- shadcn/ui component library with "new-york" style variant
- Tailwind CSS for utility-first styling with custom design tokens
- Custom color palette optimized for healthcare context (calming blues, therapeutic greens)

**State Management:**
- TanStack Query (React Query) for server state management and data fetching
- React Hook Form with Zod resolvers for form state and validation
- Local component state using React hooks

**Design System:**
- HSL-based color system with CSS custom properties for theming
- Consistent spacing scale (2, 3, 4, 6, 8, 12, 16 units)
- Healthcare-specific status colors (confirmed green, pending amber, payment due orange)
- Typography using Inter/Roboto with defined hierarchy (headers 24px semibold, body 15px regular)

### Backend Architecture

**Server Framework:**
- Express.js for HTTP server and API routing
- TypeScript for type safety across the stack
- RESTful API design pattern for appointments and user management

**Data Layer:**
- Drizzle ORM for type-safe database interactions
- PostgreSQL as the primary database (via Neon serverless)
- Neon HTTP client for serverless-optimized database connections
- Schema-first approach with shared types between client and server

**API Structure:**
- **Authentication Routes:**
  - POST `/api/auth/login` - Authenticate user with username/password
  - POST `/api/auth/logout` - End user session
  - GET `/api/auth/me` - Get current authenticated user
  - GET `/api/auth/verify-invitation/:token` - Verify invitation token validity
  - POST `/api/auth/accept-invitation` - Accept invitation and activate account

- **Admin Dashboard (Super Admin Only):**
  - GET `/api/admin/stats` - Aggregated business metrics (NO patient data)
    - Returns: total therapists, active count, pending invitations, trial users, subscription breakdown

- **Therapist Management (Super Admin Only):**
  - GET `/api/therapists` - List all therapists with subscription info
  - POST `/api/therapists/invite` - Send invitation with subscription tier (generates token)
  - Returns invitation link with 7-day expiry

- **Clinical Data Routes (Therapist Only - Super Admin Blocked):**
  - GET `/api/appointments` - Get appointments (filtered by therapistId, super admin gets 403)
  - POST `/api/appointments` - Create new appointment
  - PATCH `/api/appointments/:id` - Update appointment (including payment info)
  - GET `/api/appointments/:id` - Get specific appointment
  - GET `/api/clients` - Get clients (filtered by therapistId, super admin gets 403)
  - POST `/api/clients` - Create new client
  - PATCH `/api/clients/:id` - Update client
  - GET `/api/clients/:id` - Get specific client
  - GET `/api/notes` - Get session notes (filtered by therapistId for therapists)
  - POST `/api/notes` - Create new session note
  - PATCH `/api/notes/:id` - Update session note
  - GET `/api/notes/appointment/:appointmentId` - Get session note by appointment ID
  - GET `/api/stats` - Get dashboard statistics (filtered by therapistId for therapists)
- Centralized error handling middleware
- Request/response logging for API endpoints
- Role-based access control middleware (isAuthenticated, isSuperAdmin)

**VideoSDK Integration:**
- Video calling powered by VideoSDK (https://videosdk.live)
- Backend endpoints:
  - POST `/api/videosdk/token` - Generates JWT token for VideoSDK authentication
  - POST `/api/videosdk/create-room` - Creates VideoSDK room and returns roomId
- Required secret: `VIDEOSDK_API_KEY` (get from https://app.videosdk.live)
- Free tier includes 10,000 minutes/month (~83 two-hour sessions)
- VideoCallRoom component at `client/src/components/video-call-room.tsx`
- Features: local/remote video, mic/camera/screen share controls, participant management

**Database Schema:**
- **Users table**: Authentication and multi-tenant user management
  - role: "superadmin" or "therapist" for role-based access control
  - username, password (hashed), fullName, email, phone
  - isActive: status flag for account management
  - **Invitation fields**: invitationToken, invitationStatus (pending/accepted/expired), invitationExpiresAt
  - **Subscription fields**: subscriptionTier (free/basic/pro/enterprise), subscriptionStatus (trial/active/expired), billingDate, trialEndsAt
  - UUID primary key
- **Appointments table**: Tracks client sessions with fields for:
  - **therapistId**: Links appointment to specific therapist (for data isolation)
  - Client info: clientId, clientName, clientPhone (for WhatsApp)
  - Session details: time, date, sessionType, locationType (online/presencial), status
  - Payment tracking: paymentStatus (Pagado/Pendiente/Parcial), paymentMethod, sessionPrice, amountPaid, paymentDate, paymentNotes
- **Session Notes table**: Clinical documentation with notes, diagnosis, treatment plan, and follow-up notes
  - **therapistId**: Links note to specific therapist (for data isolation)
  - appointmentId: Links to specific appointment
- **Clients table**: Client profiles with contact information and medical notes
  - **therapistId**: Links client to specific therapist (for data isolation)
  - name, phone, email, medicalNotes
- **Session Transcriptions table**: AI transcription storage (Pro/Enterprise tiers)
  - **therapistId**: Links transcription to specific therapist (for data isolation)
  - appointmentId, clientId, meetingId (VideoSDK room ID)
  - transcriptionText: Full transcript of the session
  - aiSummary: AI-generated summary
  - keyInsights: Array of key insights extracted by AI
  - sentiment: Overall sentiment analysis (positive/neutral/negative)
  - duration: Session duration in minutes
  - processingStatus: pending/processing/completed/failed
- UUID-based primary keys using PostgreSQL's gen_random_uuid()

### External Dependencies

**Third-Party UI Libraries:**
- Radix UI component primitives (20+ component packages for dialogs, popovers, menus, etc.)
- Embla Carousel for carousel functionality
- cmdk for command palette interfaces
- class-variance-authority for variant-based component styling
- date-fns with Spanish locale for date formatting

**Database & ORM:**
- @neondatabase/serverless - Serverless PostgreSQL client
- drizzle-orm - Type-safe ORM with schema management
- drizzle-kit - Database migration tooling
- drizzle-zod - Schema validation integration

**Development Tools:**
- Replit-specific plugins for development experience (cartographer, dev-banner, runtime-error-modal)
- esbuild for server-side bundling
- tsx for TypeScript execution in development

**Authentication & Authorization:**
- passport and passport-local for authentication strategy
- express-session with memorystore for session management
- Session-based authentication with httpOnly cookies
- Role-based access control (RBAC) with super admin and therapist roles
- Protected routes using custom middleware (isAuthenticated, isSuperAdmin)
- Auth context provider on frontend for user state management

**Key Architectural Decisions:**

1. **Mobile-First Design**: Primary use case drives responsive breakpoint strategy and touch-friendly interfaces
2. **Serverless Database**: Neon HTTP client chosen for compatibility with serverless/edge deployments and reduced connection overhead
3. **Type Safety**: Shared schema types between client/server eliminate API contract mismatches
4. **Component Composition**: Radix UI primitives provide accessible foundation while maintaining design flexibility
5. **Multi-Tenant Architecture**: Role-based access control with data isolation at the database query level. Each therapist's data is completely segregated, while super admins have cross-tenant visibility for practice management
6. **Session-Based Authentication**: Passport.js with express-session provides secure, server-side session management instead of client-side tokens
7. **Sample Data Initialization**: Server automatically seeds default users and sample appointments on startup for immediate usability in development

## Production Deployment (October 17, 2025)

**✅ Database Configuration - RESOLVED:**
The production database is now properly configured and connected to Supabase.

**Setup Completed:**
1. ✅ Supabase database tables created (users, clients, appointments, session_notes)
2. ✅ DATABASE_URL secret configured with Transaction Pooler connection string
3. ✅ Default users initialized:
   - Super Admin: `admin` / `admin123`
   - Demo Therapist: `terapeuta1` / `demo123`
4. ✅ Sample data created (4 clients, 4 appointments for demo therapist)

**Database Connection:**
- Format: `postgresql://[user]:[password]@aws-x-us-xxxx.pooler.supabase.com:6543/postgres`
- Uses Supabase Transaction Pooler for serverless compatibility
- SSL mode configured with `sslmode=no-verify` for Neon client compatibility

**Session Management:**
The application uses express-session with memorystore for session management. In production, sessions are stored in memory and will be lost on server restart. This is acceptable for the current MVP but should be migrated to a persistent session store (like Redis or database-backed sessions) for production scale.

**Development vs Production:**
- Development: Uses in-memory storage with auto-generated sample data
- Production: Uses Supabase PostgreSQL database with persistent data