# Escola Monitor

## Overview

Escola Monitor is a comprehensive school monitoring system built with React, Express, and PostgreSQL. The application provides real-time dashboards, attendance tracking, and intelligent notification systems for schools to monitor student presence and safety. It features role-based access control for administrators, school staff, and guardians, with real-time event streaming and WhatsApp integration for notifications.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, using Vite for development and build tooling
- **UI Components**: Radix UI primitives with shadcn/ui components for consistent design
- **Styling**: Tailwind CSS with CSS custom properties for theming (light/dark mode support)
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for client-side routing
- **Charts**: Chart.js with react-chartjs-2 for data visualization
- **Real-time Updates**: Server-Sent Events (SSE) for live event streaming

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Authentication**: Replit's OpenID Connect integration with session-based auth
- **API Design**: RESTful endpoints with rate limiting and device authentication
- **Real-time Features**: SSE for live event broadcasting to connected clients
- **File Structure**: Modular approach with separate route handlers and service layers

### Database Architecture
- **Database**: PostgreSQL with Neon serverless driver
- **ORM**: Drizzle ORM for type-safe database operations
- **Schema Design**: 
  - User management with role-based access (admin, escola, responsavel)
  - School and student entities with hierarchical relationships
  - Event tracking for entries/exits with device attribution
  - Rule engine for automated notifications and alerts
  - Audit logging for compliance and security
- **Migrations**: Drizzle Kit for schema management and database migrations

### Authentication & Authorization
- **Primary Auth**: Replit OpenID Connect with Bearer token system
- **Session Management**: PostgreSQL-backed sessions with configurable timeouts
- **Device Authentication**: Token-based system for IoT devices
- **Role-based Access**: Three-tier system (admin, school staff, guardians)
- **Security Features**: Rate limiting, device token rotation, and session monitoring

### Real-time Event System
- **Event Streaming**: SSE connections for live attendance updates
- **Event Types**: Entry/exit events with biometric, RFID, or QR code identification
- **Broadcasting**: School-scoped event distribution to authorized clients
- **Device Integration**: REST API endpoints for IoT device event submission

## External Dependencies

### Database Services
- **Neon PostgreSQL**: Serverless PostgreSQL database with connection pooling
- **Drizzle ORM**: Type-safe database operations and migrations

### Authentication
- **Replit Auth**: OpenID Connect integration for user authentication
- **Connect-pg-simple**: PostgreSQL session store for Express sessions

### Real-time Communications
- **Server-Sent Events**: Native browser API for real-time event streaming
- **WebSocket (ws)**: WebSocket client for Neon database connections

### Notification Services
- **N8N Webhooks**: External workflow automation for WhatsApp notifications
- **Custom Webhook System**: Retry logic and delivery tracking for notifications

### UI & Visualization
- **Radix UI**: Accessible component primitives
- **Chart.js**: Canvas-based charting library for dashboards
- **Lucide React**: Icon library for consistent iconography
- **Date-fns**: Date manipulation and formatting utilities

### Development Tools
- **Vite**: Fast development server and build tool
- **TypeScript**: Type safety across frontend and backend
- **Tailwind CSS**: Utility-first CSS framework
- **React Hook Form**: Form validation and management
- **Zod**: Runtime type validation for API schemas