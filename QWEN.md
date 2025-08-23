# QWEN.md - Project Context for SUDA Educational Platform

This document provides comprehensive context for understanding and working with the SUDA Educational Platform codebase.

## Project Overview

This is a comprehensive educational platform built as a **single full-stack application** with:
- **Frontend**: Next.js 15 (React 19) with App Router
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS with RTL/LTR support
- **Database**: Supabase PostgreSQL with Prisma ORM
- **API**: tRPC for type-safe end-to-end APIs
- **Authentication**: Supabase Auth with Row Level Security (RLS)
- **State Management**: Zustand + React Query (TanStack Query)
- **Payments**: Stripe integration
- **Deployment**: Vercel (frontend) + Supabase (backend)

The platform enables educational organizations to offer courses with flexible subscription models and provides a complete admin dashboard for management. **Arabic is the default language** with full RTL (Right-to-Left) support and comprehensive multi-language capabilities.

## Key Features

### 1. Guest User Experience & Public Course Discovery
- Coursera-style homepage with hero section, featured courses, categories, and testimonials
- Public course catalog with full course browsing without authentication
- Course detail pages with syllabus, instructor, reviews, and pricing
- SEO optimization for public pages
- Mobile-first design optimized for all devices with Arabic RTL support

### 2. Multi-Language & RTL Support
- Default language: Arabic with full RTL layout support
- Supported languages: Arabic, English, Spanish, French
- Comprehensive i18n with next-intl
- Automatic RTL/LTR switching with proper CSS

### 3. Enhanced Manual Evaluation Examination System
- Manual admin evaluation for all examinations (no automatic scoring except as override)
- Question types: Multiple Choice, True/False, Essay, Short Answer
- Priority-based evaluation queue with intelligent workload distribution
- Real-time status tracking (SUBMITTED → UNDER_EVALUATION → EVALUATION_COMPLETE)
- Comprehensive feedback system with improvement suggestions

### 4. Course Management & Organization Assignment
- Comprehensive course creation with modules and lessons
- Organization assignment for course metadata
- Course approval workflow with admin oversight

### 5. Subscription & Payment System
- Flexible models: Free, paid, and offline payment options
- Stripe integration for secure online payments
- Manual approval system for offline payments
- Guest checkout for streamlined enrollment

### 6. Certificate System
- Certificates only issued after successful manual evaluation completion
- Multi-language professional certificates
- QR codes and digital verification system

### 7. Admin Dashboard & Platform Management
- Complete course, examination, and user management
- Subscription approval workflow
- Landing page content management
- Evaluation queue with priority system
- Comprehensive analytics dashboard

### 8. Subscribed Users Learning Journey
- Personalized dashboard with progress tracking
- Course navigation with lesson progression
- Examination interface with auto-save functionality
- Learning streaks and analytics visualization

## Technology Stack

### Core Technologies
- **Next.js 15** with App Router for React 19
- **TypeScript** with strict mode for type safety
- **Tailwind CSS** for styling with RTL/LTR support
- **Prisma ORM** for database operations
- **Supabase** for PostgreSQL database, authentication, and real-time features
- **tRPC** for type-safe API endpoints
- **Zustand + React Query** for state management
- **next-intl** for internationalization

### Key Dependencies
- @radix-ui/react-* for accessible UI components
- lucide-react for icons
- react-hook-form with zod for form validation
- @trpc/* for type-safe APIs
- @supabase/supabase-js for Supabase integration
- Stripe for payment processing

## Project Structure

```
src/
├── app/                    # Next.js app router pages
│   ├── [locale]/          # Internationalized routes
│   │   ├── (auth)/         # Authentication pages
│   │   ├── admin/          # Admin dashboard
│   │   ├── courses/        # Course pages
│   │   ├── dashboard/      # User dashboard
│   │   └── ...             # Other page routes
│   └── api/               # API routes
├── components/            # Reusable UI components
│   ├── layout/            # Header, footer, sidebar
│   ├── courses/           # Course-related components
│   ├── examination/       # Exam-related components
│   ├── dashboard/         # Dashboard components
│   ├── forms/             # Form components
│   └── ui/                # Base UI components
├── i18n/                  # Internationalization setup
├── lib/                   # Utility functions and libraries
├── server/                # Server-side logic and tRPC routers
└── types/                 # TypeScript type definitions

messages/                  # Translation files (ar.json, en.json)
prisma/                    # Prisma schema and migrations
public/                    # Static assets
scripts/                   # Utility scripts
docs/                      # Project documentation
```

## Development Commands

### Essential Commands
```bash
# Start development server
npm run dev

# Build for production
npm run build

# Run linting
npm run lint

# Database operations
npm run db:generate    # Generate Prisma client
npm run db:push       # Push schema changes to database
npm run db:studio     # Open Prisma Studio database GUI

# Clean build artifacts
npm run clean
npm run dev:clean
```

### Environment Setup
1. Create `.env.local` with Supabase credentials from `supaconfig.txt`
2. Install dependencies: `npm install`
3. Generate Prisma client: `npm run db:generate`
4. Start development server: `npm run dev`

## Database Schema

The platform uses a comprehensive relational database with the following key entities:
- **Users**: Authentication and profile management
- **Organizations**: Course metadata and branding
- **Courses**: Educational content with modules and lessons
- **Categories**: Hierarchical course categorization
- **Examinations**: Assessment system with questions
- **Subscriptions**: Enrollment and payment tracking
- **ExaminationSubmissions**: User exam attempts
- **Answers**: Individual question responses
- **Certificates**: Digital certificates post-evaluation
- **Reviews**: Course rating and feedback system

## Internationalization

The platform supports Arabic (default), English, Spanish, and French with:
- Complete RTL/LTR layout switching
- JSON-based translation files in `messages/` directory
- next-intl integration for server and client components
- Language switcher in the header

## UI Component Library

The project follows a comprehensive component library defined in `docs/component-library.md` with:
- Base UI components (Button, Input, Card, Modal)
- Form components with validation
- Feature-specific components (CourseCard, LessonViewer, ExaminationInterface)
- Responsive and accessible design patterns
- RTL-aware styling and layout utilities

## Development Status

Based on the development plan and tasks:
- **Phase 1-2 (UI/UX Foundation)**: ✅ 100% Complete
- **Phase 3 (Admin Dashboard)**: 🔴 0% Complete
- **Phase 4 (Backend Integration)**: 🔴 0% Complete

Current focus is on backend integration with Supabase database setup and tRPC API development.

## Code Quality Standards

- **TypeScript**: Strict mode with noImplicitAny, strictNullChecks
- **ESLint**: Next.js core-web-vitals and TypeScript rules
- **Accessibility**: WCAG 2.1 AA compliance
- **Performance**: Optimized components with minimal bundle impact
- **RTL Support**: Comprehensive Arabic RTL layout throughout

## Authentication System

Currently uses mock authentication with localStorage. Future implementation will use Supabase Auth with:
- Role-based access control (USER, ADMIN, ORGANIZATION_ADMIN, EVALUATOR)
- Session management
- Password reset and email verification
- Social login providers (Google, Facebook)

## Key Areas for Current Development

1. **Database Integration**: Setting up Supabase PostgreSQL connection and RLS policies
2. **API Development**: Implementing tRPC endpoints for all business logic
3. **Admin Dashboard**: Creating admin interface for course/exam management
4. **Authentication**: Replacing mock auth with Supabase Auth
5. **Payment Integration**: Stripe setup for paid subscriptions
6. **Manual Evaluation System**: Building evaluation queue and workflow
7. **Certificate Generation**: PDF certificate creation and verification