# Mental Health Therapist Dashboard

## Overview

This is a healthcare-focused professional dashboard designed for mental health therapists in the Mexican market. The application provides a mobile-first interface for managing appointments, tracking clients, and monitoring practice statistics. Built with a calming, trust-building aesthetic appropriate for mental health practice, it prioritizes clarity and accessibility for busy practitioners working on-the-go.

The system supports Spanish-language interactions and follows healthcare dashboard design principles with a therapeutic color palette that reduces cognitive load while maintaining professional credibility.

## Recent Updates (October 17, 2025)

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
- ✅ **Multi-tenant authentication system** - Full role-based access control with super admin and therapist roles
- ✅ **Data isolation** - Therapists see only their own data, super admins see all data
- ✅ **Therapist management module** - Super admin can register and manage therapists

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

**Multi-Tenant Authentication Features:**
- Passport-local authentication with session-based security
- Two user roles: "superadmin" and "therapist"
- Protected routes with role-based access control
- Data isolation: therapists see only their own appointments, clients, and notes
- Super admin capabilities:
  - View all data across all therapists
  - Register new therapists via dedicated management page
  - Access therapist management menu (hidden from regular therapists)
- Default accounts for testing:
  - Super admin: username "admin", password "admin123"
  - Demo therapist: username "terapeuta1", password "demo123"
- Login/logout functionality with user context provider
- All API endpoints filter data by therapistId for therapists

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
- **Therapist Management (Super Admin Only):**
  - GET `/api/therapists` - List all therapists
  - POST `/api/therapists` - Register new therapist
- **Data Routes (Role-Based Access):**
  - GET `/api/appointments` - Get appointments (filtered by therapistId for therapists, all for super admin)
  - POST `/api/appointments` - Create new appointment
  - PATCH `/api/appointments/:id` - Update appointment (including payment info)
  - GET `/api/appointments/:id` - Get specific appointment
  - GET `/api/clients` - Get clients (filtered by therapistId for therapists)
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

**Database Schema:**
- **Users table**: Authentication and multi-tenant user management
  - role: "superadmin" or "therapist" for role-based access control
  - username, password (hashed), fullName, email, phone
  - isActive: status flag for account management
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