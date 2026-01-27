# FreightFlow - Logistics Management Platform

## Overview

FreightFlow is a cross-border freight logistics platform connecting shippers and drivers. The application enables shippers to post loads and drivers to accept and deliver them. Built with a React frontend and Express backend, it uses PostgreSQL for data persistence and Replit Auth for authentication.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight client-side routing)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **Build Tool**: Vite with hot module replacement

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **API Design**: RESTful endpoints under `/api/*` prefix
- **Session Management**: Express sessions with PostgreSQL store (connect-pg-simple)
- **Authentication**: Replit Auth integration using OpenID Connect

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Migrations**: Managed via `drizzle-kit push`

### Key Tables
- `users` - Authentication user records (managed by Replit Auth)
- `sessions` - Session storage for auth persistence
- `profiles` - User role (shipper/driver) and business information
- `loads` - Freight load postings with status tracking
- `documents` - Verification document uploads

### Authentication Flow
1. Users authenticate via Replit Auth (`/api/login`)
2. Upon first login, users without profiles are redirected to `/onboarding`
3. Users select role (shipper or driver) and provide business details
4. Protected routes check both authentication and profile existence

### Project Structure
```
client/           # React frontend
  src/
    components/   # UI components including shadcn/ui
    hooks/        # Custom React hooks for data fetching
    pages/        # Route page components
    lib/          # Utilities and query client
server/           # Express backend
  replit_integrations/auth/  # Replit Auth setup
  routes.ts       # API route handlers
  storage.ts      # Database access layer
  db.ts           # Database connection
shared/           # Shared code between client/server
  schema.ts       # Drizzle table definitions
  routes.ts       # API contract definitions with Zod
```

## External Dependencies

### Database
- PostgreSQL via `DATABASE_URL` environment variable
- Drizzle ORM for type-safe database operations

### Authentication
- Replit Auth (OpenID Connect)
- Requires `SESSION_SECRET` and `ISSUER_URL` environment variables

### Third-Party Libraries
- **@tanstack/react-query**: Async state management
- **drizzle-orm/drizzle-zod**: Database ORM and validation
- **express-session/connect-pg-simple**: Session management
- **passport**: Authentication middleware
- **zod**: Runtime type validation

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Secret for session encryption
- `ISSUER_URL`: Replit OIDC issuer (defaults to https://replit.com/oidc)
- `REPL_ID`: Replit environment identifier
- `VITE_GOOGLE_MAPS_API_KEY`: Google Maps API key for Places Autocomplete

## Recent Changes

### January 2026 - Location-Based Search & Dashboard Enhancements
- **Location Coordinates**: Added lat/lng fields to loads schema for geographic filtering
- **Google Places Autocomplete**: Integrated for origin/destination input (restricted to US/Canada)
- **Driver Location Search**: Drivers can search loads by pickup/delivery location with radius slider (10-500 miles)
- **Geolocation Feature**: "Use my location" button for drivers to find loads near them
- **Dashboard Stats Cards**: Visual cards showing key metrics (loads count, earnings, etc.)
- **Onboarding Success Screen**: Animated success screen with progress bar and auto-redirect to dashboard
- **Shipper Load Tracking**: Shippers can view detailed load info with status progress, locations (with Google Maps links), and driver assignment status

### Key Components
- `PlacesAutocomplete.tsx` - Google Places autocomplete input component
- `LoadSearchFilters.tsx` - Driver search filters with location + radius controls
- `CreateLoadDialog.tsx` - Load creation with location coordinate capture
- `LoadDetailDialog.tsx` - Shipper load detail view with status tracking and location info

### Document Upload System
- **Shippers** must upload: Business license (required during onboarding)
- **Drivers** must upload: Driving license (required), Company information (optional)
- File types: JPG, PNG, PDF only (max 10MB)
- Files stored in `/uploads` directory with authenticated access
- Document types: `business_license`, `driving_license`, `company_info`, `insurance`
- API endpoint: `POST /api/documents/upload` (multipart/form-data)

### Distance Filtering Logic
- Uses Haversine formula for accurate distance calculation (miles)
- Loads without coordinates are always included in results
- Location filters only apply when driver explicitly sets search criteria

### Login Domain Whitelist
- Only emails from whitelisted domains can log in
- Current whitelist: `@mailinator.com`, `@gmail.com`
- Configured in `server/replit_integrations/auth/replitAuth.ts` (WHITELISTED_DOMAINS array)
- Non-whitelisted users redirected to `/login-error` page

### Admin Approval Workflow
- **Feature Flag Controlled**: Approval requirement is controlled by `require_approval` feature flag in database
  - When disabled (default): New users are auto-verified and can access immediately
  - When enabled: New users start as "pending" and require admin approval
- **Application Review**: When enabled, new shippers/drivers start with `verificationStatus: "pending"`
- **Admin Dashboard**: Accessible ONLY by `ravikaushal4711@gmail.com` at `/admin`
- **Admin Features** (tabbed interface):
  - Earnings: Platform earnings, total revenue, driver payouts, load/user statistics
  - Drivers: List of all registered drivers with contact details
  - Shippers: List of all registered shippers with company info
  - Documents: All uploaded verification documents with links to view
  - Pending: Review and approve/reject pending applications
- **Approval Actions**: Approve or reject with optional reason
- **Email Notifications**: Applicants receive email via Resend integration when approved/rejected
- **Access Control**: 
  - Admin access restricted to specific email (ravikaushal4711@gmail.com)
  - Both `isAdmin` flag AND email whitelist checked on server
  - Pending/rejected users see a dedicated waiting page instead of the dashboard
- **Security**: Server-side admin checks on all `/api/admin/*` endpoints (401 + 403 protection)
- **API Endpoints**:
  - `GET /api/admin/pending` - List pending applications with documents
  - `POST /api/admin/approve/:profileId` - Approve application
  - `POST /api/admin/reject/:profileId` - Reject with optional reason
  - `GET /api/admin/feature-flags` - Get current feature flag states
  - `POST /api/admin/feature-flags/:key` - Toggle a feature flag (body: `{enabled: boolean}`)
  - `GET /api/admin/profiles` - List all user profiles
  - `GET /api/admin/loads` - List all loads
  - `GET /api/admin/transactions` - List all transactions

### Shipper Profile Fields
- **firstName** and **lastName**: Required for shippers during onboarding
- Stored in the `profiles` table
- Displayed in admin company list and pending applications

### Mobile App Support (PWA + Capacitor)
- **Progressive Web App (PWA)**: Users can install the app directly from their browser
  - manifest.json in client/public/ defines app metadata
  - sw.js provides offline caching support
  - Works on iOS Safari ("Add to Home Screen") and Android Chrome
- **Capacitor Configuration**: Set up for native app store builds
  - Config: capacitor.config.ts with appId "com.freightflow.app"
  - To build for stores: `npm run build` then `npx cap sync`
  - Requires Android Studio (Android) and Xcode on Mac (iOS)