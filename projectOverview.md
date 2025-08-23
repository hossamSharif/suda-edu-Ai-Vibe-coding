# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a comprehensive educational platform built as a **single full-stack application** with **Next.js 15** (React 19), **TypeScript**, **tRPC**, and **Supabase**. The platform enables educational organizations to offer courses with flexible subscription models and provides a complete admin dashboard for management. **Arabic is the default language** with full RTL (Right-to-Left) support and comprehensive multi-language capabilities.

**Optimized for Claude Code development** with a modern, simplified stack that maximizes productivity and minimizes complexity.

## Technology Stack & Architecture

### Core Technologies
- **Frontend**: Next.js 15 (React 19) with App Router
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS with RTL/LTR support
- **Database**: Supabase PostgreSQL with Prisma ORM
- **API**: tRPC for type-safe end-to-end APIs
- **Authentication**: Supabase Auth with Row Level Security (RLS)
- **Real-time**: Supabase Realtime for live updates
- **File Storage**: Supabase Storage with CDN
- **State Management**: Zustand + React Query (TanStack Query)
- **Payments**: Stripe integration
- **Email**: Resend for notifications
- **Deployment**: Vercel (frontend) + Supabase (backend)

### Key Features

#### 1. Guest User Experience & Public Course Discovery ⭐ NEW CORE FEATURE
- **Landing Page Architecture**: Coursera-style homepage with hero section, featured courses, categories, and testimonials
- **Public Course Catalog**: Full course browsing without authentication requirement
- **Course Detail Pages**: Comprehensive course information accessible to guests (syllabus, instructor, reviews, pricing)
- **Pre-Enrollment Journey**: Seamless flow from course discovery to account creation and enrollment
- **SEO Optimization**: Public pages optimized for search engines and course discoverability
- **Social Sharing**: Course sharing capabilities for marketing and viral growth
- **Progressive Disclosure**: Information architecture that guides guests toward enrollment
- **Mobile-First Design**: Responsive design optimized for all devices with Arabic RTL support

#### 2. Multi-Language & RTL Support
- **Default Language**: Arabic with full RTL layout support
- **Supported Languages**: Arabic, English, Spanish, French
- **Internationalization**: next-intl for comprehensive i18n
- **Layout System**: Automatic RTL/LTR switching with proper CSS
- **Content Management**: Multi-language content storage and retrieval

#### 3. Enhanced Manual Evaluation Examination System ⭐ CORE FEATURE
- **Core Philosophy**: Manual admin evaluation for all examinations (no automatic scoring except as override)
- **Question Types with Flexible Scoring**:
  - **Multiple Choice**: Partial credit support, flexible scoring rubrics
  - **True/False**: With required explanations and detailed evaluation
  - **Essay Questions**: Rich text editor, comprehensive rubric-based evaluation
  - **Short Answer**: Keyword-based and contextual evaluation methods
- **Evaluation Workflow**:
  - Priority-based evaluation queue with intelligent workload distribution
  - Real-time status tracking ("SUBMITTED" → "UNDER_EVALUATION" → "EVALUATION_COMPLETE")
  - Question-by-question detailed evaluation with individual scoring and feedback
  - Comprehensive feedback system with improvement suggestions
  - Evaluation appeal and clarification process
- **Quality Assurance**:
  - Inter-evaluator consistency tracking and calibration tools
  - Peer review process for complex or borderline evaluations
  - Evaluation analytics for continuous process improvement
  - Audit trails for accountability and quality control
- **Real-time Features**:
  - Auto-save during examination taking using Supabase Realtime
  - Live evaluation status updates with progress indicators
  - Instant notifications for status changes
  - Timer functionality with automatic submission

#### 4. Course Management & Organization Assignment
- **Course Creation**: Comprehensive course creation wizard with modules and lessons
- **Content Management**: Video streaming, file uploads, downloadable materials
- **Organization Assignment**: Admin assigns organizational information to each course
- **Approval Workflow**: Admin oversight for course approval and publication
- **Analytics**: Detailed analytics for courses and admin dashboard
- **Public Course Visibility**: Settings for course visibility in public catalog

#### 5. Subscription & Payment System
- **Flexible Models**: Free, paid, and offline payment options
- **Stripe Integration**: Secure online payments with webhook handling
- **Approval Workflow**: Manual approval system for offline payments
- **Invoice Generation**: Automated receipt and invoice generation
- **Guest Checkout**: Streamlined enrollment process for new users
- **Course Preview**: Free content access for course evaluation

#### 6. Certificate System (Post-Evaluation)
- **Trigger**: Certificates only issued after successful manual evaluation completion
- **Multi-language**: Professional certificates in all supported languages
- **Verification**: QR codes and digital verification system
- **Sharing**: Social media integration and LinkedIn sharing
- **Analytics**: Certificate usage and employer verification tracking
- **Public Verification**: Certificate verification portal for employers

#### 7. Admin Dashboard & Platform Management ⭐ COMPREHENSIVE CONTROL CENTER
- **Course Management**: 
  - Add/edit courses with complete content management (videos, documents, modules, lessons)
  - Set subscription models (free, paid, offline payment options) with flexible pricing
  - Manage course visibility (public catalog, private, unlisted) and featured status
  - Course approval workflow with organization oversight and quality control
  - Bulk course operations and content migration tools
  - Course analytics (enrollment, completion rates, revenue, student feedback)
- **Examination Management**: ⭐ CORE ADMIN FEATURE
  - Create comprehensive examinations with multiple question types (multiple choice, true/false, essay, short answer)
  - Question bank management with reusable questions and tagging system
  - Set examination parameters (time limits, passing scores, attempt limits, availability windows)
  - Question ordering and randomization settings for examination integrity
  - Import/export questions in bulk with CSV/JSON formats
  - Examination analytics (attempt rates, pass/fail statistics, question difficulty analysis)
  - Question performance tracking and optimization recommendations
  - Examination templates and question libraries for efficient creation
  - Preview and test examinations before publishing to ensure quality
  - Examination access control and prerequisite management
- **Course Organization Management**: ⭐ SIMPLIFIED ORGANIZATION CONTROL
  - Create and manage organization profiles as course metadata
  - Assign organizational information to courses (name, description, logo, contact info)
  - Organization-based course filtering and categorization for better discovery
  - Track courses by organization for analytics and reporting purposes
  - Organization branding display on course pages and certificates
  - Organization contact information for student inquiries and support
  - Bulk organization assignment and management for multiple courses
  - Organization-based course analytics and performance tracking
- **Subscription Management**:
  - Approve/reject subscription requests with detailed review workflow
  - Set payment status and handle manual payment confirmations
  - Manage pricing models, discounts, and promotional campaigns
  - Handle refunds, payment disputes, and billing issues
  - Subscription analytics and revenue tracking
  - Payment gateway management and webhook monitoring
- **User Management**:
  - Manage user accounts, permissions, and role assignments (USER, ADMIN, ORGANIZATION_ADMIN)
  - User verification and account approval processes
  - User analytics (engagement, course progress, behavior patterns)
  - Bulk user operations and communication tools
  - Account suspension and security management
  - User support and help desk integration
- **Content Control**:
  - Platform-wide content moderation and quality assurance
  - Landing page content management (hero sections, testimonials, featured courses)
  - Course category management with hierarchy and organization
  - Review moderation (approve/reject/flag course reviews)
  - Platform messaging and notification management
  - Content backup and version control
- **Landing Page Management**:
  - Dynamic homepage content control (hero title/subtitle, CTA buttons, images)
  - Featured courses selection and ordering for maximum conversion
  - Testimonials management with verification and rotation
  - Platform statistics display (student count, course count, success metrics)
  - A/B testing capabilities for landing page optimization
  - Multi-language landing page content management
- **Category Management**:
  - Create/edit course categories with icons, colors, and descriptions
  - Manage category hierarchy (parent/child relationships)
  - Set category visibility and display order
  - Category-based analytics and performance tracking
  - Bulk category operations and course assignment
- **Review Moderation**:
  - Review approval workflow with spam detection
  - Flag management for inappropriate content
  - Review analytics and sentiment analysis
  - Bulk moderation tools and automated filtering
  - Review helpfulness tracking and community management
- **Platform Analytics**:
  - Comprehensive dashboard with key performance indicators
  - Course performance analytics (enrollment trends, completion rates, revenue)
  - User engagement metrics (session duration, page views, conversion rates)
  - Revenue tracking and financial reporting
  - Manual evaluation system analytics (evaluation times, consistency, quality metrics)
  - Guest user behavior and conversion funnel analysis
- **Evaluation Management**:
  - Assign evaluators to examination submissions with workload balancing
  - Track evaluation queues with priority management
  - Monitor evaluation quality and consistency across evaluators
  - Evaluation analytics and performance metrics
  - Evaluator training and calibration tools
  - Evaluation audit trails and quality assurance
- **System Settings**:
  - Platform configuration and feature toggles
  - Multi-language content management and translation workflows
  - Notification settings and email template management
  - Payment gateway configuration and security settings
  - API rate limiting and security policies
  - Backup and maintenance scheduling

#### 8. Subscribed Users Learning Journey & Dashboard ⭐ COMPREHENSIVE USER EXPERIENCE
- **User Dashboard & Overview**: 
  - Personalized dashboard with enrolled courses, progress tracking, and achievements
  - Learning path visualization with milestones and completion percentages
  - Recent activity feed (course progress, examination results, new content alerts)
  - Performance analytics (study time, completion rates, skill development tracking)
  - Upcoming deadlines and examination schedules with calendar integration
  - Personalized course recommendations based on learning history and preferences
  - Achievement badges and gamification elements to encourage engagement
  - Learning streak tracking and goal-setting capabilities
- **Course Learning Experience**:
  - Course navigation with module and lesson progression tracking
  - Interactive lesson viewer with video player, document reader, and resource downloads
  - Note-taking system with lesson-specific annotations and personal study notes
  - Bookmark functionality for important content and easy reference access
  - Lesson completion tracking with automatic progress saving
  - Course discussion forums and peer interaction capabilities
  - Instructor messaging and Q&A system for direct communication
  - Downloadable resources and offline content access where permitted
- **Examination Experience**:
  - Examination dashboard with available, completed, and upcoming examinations
  - Pre-examination preparation materials and study guides
  - Examination taking interface with timer, auto-save, and navigation controls
  - Real-time status updates during evaluation process with progress indicators
  - Detailed results viewing with question-by-question feedback and scores
  - Performance history and improvement recommendations
  - Retake functionality where permitted with attempt tracking
  - Certificate access and download upon successful completion
- **Progress Tracking & Analytics**:
  - Comprehensive learning analytics with time spent, lessons completed, and skill acquisition
  - Course completion certificates with verification and sharing capabilities
  - Learning pathway recommendations and career development suggestions
  - Performance comparison with anonymized peer data and benchmarking
  - Study habit analysis and productivity insights
  - Goal setting and progress monitoring with personalized targets
  - Learning streak tracking and motivational challenges
  - Export learning transcripts and achievement records
- **Profile & Account Management**:
  - Personal profile customization with avatar, bio, and learning preferences
  - Language and localization settings with RTL/LTR switching
  - Notification preferences for course updates, examinations, and platform news
  - Account security settings including password change and two-factor authentication
  - Privacy settings and data export/deletion capabilities
  - Learning preferences (content types, difficulty levels, time commitments)
  - Integration with external calendars and learning management systems
   
- **Course Interaction & Community**:
  - Course reviews and rating system with detailed feedback capabilities
  - Wishlist management with course comparison and purchase recommendations
  - Course sharing functionality with social media integration 
  - Peer learning features including study groups and collaboration tools
  - Instructor follow functionality and course update notifications
  - Course completion celebrations and achievement sharing
   
- **Subscription Management & Payment Requests**: ⭐ OFFLINE PAYMENT WORKFLOW
  - Subscription request submission for offline payment courses with detailed form
  - Payment proof upload functionality (bank transfer receipts, payment confirmations)
  - Real-time subscription status tracking (PENDING → UNDER_REVIEW → APPROVED/REJECTED)
  - Subscription request history with detailed status updates and admin notes
  - Payment method selection (online Stripe, offline bank transfer, cash payment)
  - Automatic notification system for status changes and admin responses
  - Resubmission capability for rejected requests with improved documentation
  - Subscription request analytics and processing time estimates
  - Direct messaging with admin for subscription inquiries and clarifications
  - Subscription renewal management for recurring courses and programs
- **Mobile Learning Experience**:
  - Responsive design optimized for mobile learning and Arabic RTL support
  - Offline content access and synchronization when back online
  - Mobile-specific learning features (audio-only mode, gesture navigation)
  - Push notifications for course updates, deadlines, and achievements
  - Touch-optimized examination interface with mobile-friendly controls
  - Mobile course discovery and enrollment capabilities
  - Quick access to bookmarks, notes, and recently viewed content
  - Mobile dashboard with essential learning metrics and quick actions