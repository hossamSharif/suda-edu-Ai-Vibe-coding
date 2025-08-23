# Database Schema Documentation

This document outlines the complete database schema for the educational platform using Supabase PostgreSQL with Prisma ORM.

## Core Entities Overview

```
User (Authentication & Profile)
├── Course (Content & Organization)
│   ├── Module (Course Structure)
│   │   └── Lesson (Learning Content)
│   ├── Examination (Assessment)
│   │   └── Question (Assessment Content)
│   ├── Subscription (Enrollment & Payment)
│   └── Review (User Feedback)
├── Organization (Course Metadata)
├── Certificate (Achievement)
└── ExaminationSubmission (User Attempts)
    └── Answer (Individual Responses)
```

## Entity Definitions

### User
Core user entity with authentication and profile management.

```sql
User {
  id: UUID (PK)
  email: String (unique)
  name: String
  avatar: String? (Supabase Storage URL)
  bio: Text?
  role: Enum (USER, ADMIN, ORGANIZATION_ADMIN)
  language: Enum (AR, EN, ES, FR) -- Default: AR
  isRTL: Boolean -- Default: true
  isVerified: Boolean -- Default: false
  createdAt: DateTime
  updatedAt: DateTime
  
  // Profile Settings
  notificationsEnabled: Boolean -- Default: true
  emailNotifications: Boolean -- Default: true
  learningPreferences: JSON? -- Study habits, preferred content types
}
```

### Organization
Metadata entity for course organization and branding.

```sql
Organization {
  id: UUID (PK)
  name: String
  nameTranslations: JSON -- Multi-language support
  description: Text?
  descriptionTranslations: JSON?
  logo: String? (Supabase Storage URL)
  contactEmail: String?
  website: String?
  isActive: Boolean -- Default: true
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Course
Main course entity with content and subscription management.

```sql
Course {
  id: UUID (PK)
  title: String
  titleTranslations: JSON -- Multi-language support
  description: Text
  descriptionTranslations: JSON
  thumbnail: String? (Supabase Storage URL)
  
  // Content & Structure
  syllabus: Text?
  syllabusTranslations: JSON?
  estimatedDuration: Integer? -- in hours
  level: Enum (BEGINNER, INTERMEDIATE, ADVANCED)
  
  // Organization & Metadata
  organizationId: UUID (FK -> Organization)
  categoryId: UUID? (FK -> Category)
  instructorName: String?
  instructorBio: Text?
  instructorAvatar: String? (Supabase Storage URL)
  
  // Subscription & Visibility
  subscriptionType: Enum (FREE, PAID, OFFLINE_PAYMENT)
  price: Decimal? -- For paid courses
  currency: String -- Default: "SAR"
  isPublic: Boolean -- Public catalog visibility
  isFeatured: Boolean -- Landing page featured status
  isApproved: Boolean -- Admin approval status
  
  // Analytics
  enrollmentCount: Integer -- Default: 0
  averageRating: Decimal? -- Calculated from reviews
  reviewCount: Integer -- Default: 0
  
  createdAt: DateTime
  updatedAt: DateTime
  publishedAt: DateTime?
}
```

### Category
Hierarchical course categorization system.

```sql
Category {
  id: UUID (PK)
  name: String
  nameTranslations: JSON
  description: Text?
  descriptionTranslations: JSON?
  icon: String? -- Icon name or URL
  color: String? -- Hex color code
  
  // Hierarchy
  parentCategoryId: UUID? (FK -> Category)
  displayOrder: Integer -- Default: 0
  
  isVisible: Boolean -- Default: true
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Module
Course structure organization (chapters/sections).

```sql
Module {
  id: UUID (PK)
  courseId: UUID (FK -> Course)
  title: String
  titleTranslations: JSON
  description: Text?
  descriptionTranslations: JSON?
  displayOrder: Integer
  isPublished: Boolean -- Default: false
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Lesson
Individual learning content within modules.

```sql
Lesson {
  id: UUID (PK)
  moduleId: UUID (FK -> Module)
  title: String
  titleTranslations: JSON
  content: Text? -- Rich text content
  contentTranslations: JSON?
  
  // Media Content
  videoUrl: String? -- Supabase Storage URL or external
  videoDuration: Integer? -- in seconds
  attachments: JSON? -- Array of file URLs
  
  // Structure
  displayOrder: Integer
  isPreview: Boolean -- Free preview for guest users
  estimatedDuration: Integer? -- in minutes
  
  isPublished: Boolean -- Default: false
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Examination
Assessment system with manual evaluation support.

```sql
Examination {
  id: UUID (PK)
  courseId: UUID (FK -> Course)
  title: String
  titleTranslations: JSON
  description: Text?
  descriptionTranslations: JSON?
  instructions: Text? -- Pre-exam instructions
  instructionsTranslations: JSON?
  
  // Exam Configuration
  timeLimit: Integer? -- in minutes (null = no time limit)
  passingScore: Decimal -- Percentage required to pass
  maxAttempts: Integer? -- null = unlimited
  isRandomized: Boolean -- Randomize question order
  
  // Availability
  availableFrom: DateTime?
  availableUntil: DateTime?
  prerequisiteCourseId: UUID? (FK -> Course)
  
  // Manual Evaluation Settings
  requiresManualEvaluation: Boolean -- Default: true
  evaluationInstructions: Text? -- Instructions for evaluators
  
  isPublished: Boolean -- Default: false
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Question
Individual questions within examinations.

```sql
Question {
  id: UUID (PK)
  examinationId: UUID (FK -> Examination)
  type: Enum (MULTIPLE_CHOICE, TRUE_FALSE, ESSAY, SHORT_ANSWER)
  
  questionText: Text
  questionTextTranslations: JSON
  explanation: Text? -- Post-answer explanation
  explanationTranslations: JSON?
  
  // Question Configuration
  points: Decimal -- Points for correct answer
  allowPartialCredit: Boolean -- For multiple choice
  displayOrder: Integer
  
  // Multiple Choice Specific
  options: JSON? -- Array of option objects with text and isCorrect
  
  // Manual Evaluation
  evaluationRubric: Text? -- Evaluation criteria
  expectedKeywords: JSON? -- For short answer questions
  
  isRequired: Boolean -- Default: true
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Subscription
User enrollment and payment tracking.

```sql
Subscription {
  id: UUID (PK)
  userId: UUID (FK -> User)
  courseId: UUID (FK -> Course)
  
  // Payment Information
  subscriptionType: Enum (FREE, PAID, OFFLINE_PAYMENT)
  paymentMethod: Enum (STRIPE, BANK_TRANSFER, CASH, FREE)
  paymentStatus: Enum (PENDING, COMPLETED, FAILED, REFUNDED)
  
  // Offline Payment Workflow
  paymentProof: String? -- Supabase Storage URL for receipt
  adminNotes: Text? -- Admin review notes
  
  // Stripe Integration
  stripePaymentIntentId: String?
  stripeCustomerId: String?
  
  // Pricing
  amount: Decimal?
  currency: String -- Default: "SAR"
  
  // Status Management
  status: Enum (PENDING, UNDER_REVIEW, APPROVED, REJECTED, ACTIVE, EXPIRED)
  approvedAt: DateTime?
  approvedBy: UUID? (FK -> User) -- Admin who approved
  
  // Access Control
  accessExpiresAt: DateTime? -- For time-limited courses
  
  createdAt: DateTime
  updatedAt: DateTime
}
```

### ExaminationSubmission
User examination attempts with manual evaluation tracking.

```sql
ExaminationSubmission {
  id: UUID (PK)
  userId: UUID (FK -> User)
  examinationId: UUID (FK -> Examination)
  attemptNumber: Integer -- 1, 2, 3, etc.
  
  // Submission Status
  status: Enum (IN_PROGRESS, SUBMITTED, UNDER_EVALUATION, EVALUATION_COMPLETE)
  
  // Timing
  startedAt: DateTime
  submittedAt: DateTime?
  timeSpent: Integer? -- in seconds
  
  // Evaluation
  evaluatedBy: UUID? (FK -> User) -- Admin/evaluator
  evaluatedAt: DateTime?
  
  // Scoring
  totalPoints: Decimal? -- After manual evaluation
  obtainedPoints: Decimal? -- After manual evaluation
  percentage: Decimal? -- Calculated percentage
  passed: Boolean? -- Based on passing score
  
  // Feedback
  overallFeedback: Text? -- General feedback from evaluator
  improvementSuggestions: Text? -- Suggestions for improvement
  
  // Priority for evaluation queue
  evaluationPriority: Integer -- Default: 0 (higher = more urgent)
  
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Answer
Individual question responses within submissions.

```sql
Answer {
  id: UUID (PK)
  submissionId: UUID (FK -> ExaminationSubmission)
  questionId: UUID (FK -> Question)
  
  // Response Content
  answerText: Text? -- For text-based answers
  selectedOptions: JSON? -- For multiple choice (array of option IDs)
  
  // Manual Evaluation
  evaluatorComments: Text? -- Question-specific feedback
  pointsAwarded: Decimal? -- Points given by evaluator
  isCorrect: Boolean? -- For simple correct/incorrect questions
  
  // Auto-save Support
  isDraft: Boolean -- Default: true (false when submitted)
  lastAutoSaveAt: DateTime? -- For real-time auto-save
  
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Certificate
Digital certificates awarded after successful evaluation.

```sql
Certificate {
  id: UUID (PK)
  userId: UUID (FK -> User)
  courseId: UUID (FK -> Course)
  submissionId: UUID (FK -> ExaminationSubmission)
  
  // Certificate Details
  certificateNumber: String (unique) -- Generated unique ID
  recipientName: String -- Name on certificate
  courseName: String -- Course name at time of issuance
  organizationName: String -- Organization name at time of issuance
  
  // Verification
  verificationCode: String (unique) -- For QR code verification
  qrCodeUrl: String? -- Generated QR code image URL
  
  // Multi-language Support
  language: Enum (AR, EN, ES, FR)
  certificateTemplateId: String? -- Template used for generation
  
  // File Storage
  pdfUrl: String? -- Generated PDF certificate URL
  
  // Metadata
  issuedAt: DateTime
  expiresAt: DateTime? -- For time-limited certificates
  isRevoked: Boolean -- Default: false
  revokedAt: DateTime?
  revokedReason: Text?
  
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Review
Course review and rating system.

```sql
Review {
  id: UUID (PK)
  userId: UUID (FK -> User)
  courseId: UUID (FK -> Course)
  
  // Review Content
  rating: Integer -- 1-5 stars
  title: String?
  comment: Text?
  
  // Moderation
  status: Enum (PENDING, APPROVED, REJECTED, FLAGGED)
  moderatedBy: UUID? (FK -> User) -- Admin who moderated
  moderatedAt: DateTime?
  moderationReason: Text? -- Reason for rejection/flagging
  
  // Helpfulness Tracking
  helpfulCount: Integer -- Default: 0
  
  isAnonymous: Boolean -- Default: false
  createdAt: DateTime
  updatedAt: DateTime
}
```

## Key Relationships

### One-to-Many
- Organization → Course (organization assignment)
- Course → Module → Lesson (content hierarchy)
- Course → Examination → Question (assessment structure)
- Course → Subscription (enrollment tracking)
- User → Subscription (user enrollments)
- Examination → ExaminationSubmission (user attempts)
- ExaminationSubmission → Answer (individual responses)

### Many-to-Many (through junction tables)
- User ↔ Course (through Subscription)
- Course ↔ Category (direct foreign key for simplicity)

## Database Constraints & Business Rules

### Manual Evaluation System
- `ExaminationSubmission.status` workflow: IN_PROGRESS → SUBMITTED → UNDER_EVALUATION → EVALUATION_COMPLETE
- Certificates can only be issued when `ExaminationSubmission.status = 'EVALUATION_COMPLETE'` and `passed = true`
- `Answer.isDraft = false` only when parent submission is SUBMITTED

### Multi-language Support  
- All content tables include `*Translations` JSON fields for i18n
- Default language is Arabic (AR) with RTL support
- Translation fields structure: `{"ar": "نص عربي", "en": "English text", "es": "Texto español", "fr": "Texte français"}`

### Payment & Subscription Workflow
- `Subscription.status` workflow: PENDING → UNDER_REVIEW → APPROVED/REJECTED → ACTIVE
- Free courses automatically get APPROVED status
- Paid courses require Stripe payment or admin approval for offline payments

### Row Level Security (RLS) Policies
- Users can only access their own subscriptions and submissions
- Course content visibility based on subscription status and course visibility settings
- Admin-only access to evaluation and management functions
- Organization-based content filtering for ORGANIZATION_ADMIN role

## Indexes for Performance

```sql
-- User queries
CREATE INDEX idx_user_email ON User(email);
CREATE INDEX idx_user_role ON User(role);

-- Course discovery
CREATE INDEX idx_course_public_featured ON Course(isPublic, isFeatured);
CREATE INDEX idx_course_category ON Course(categoryId);
CREATE INDEX idx_course_organization ON Course(organizationId);

-- Subscription tracking
CREATE INDEX idx_subscription_user ON Subscription(userId);
CREATE INDEX idx_subscription_status ON Subscription(status);

-- Evaluation queue
CREATE INDEX idx_submission_status_priority ON ExaminationSubmission(status, evaluationPriority DESC);
CREATE INDEX idx_submission_evaluator ON ExaminationSubmission(evaluatedBy);

-- Content structure
CREATE INDEX idx_module_course_order ON Module(courseId, displayOrder);
CREATE INDEX idx_lesson_module_order ON Lesson(moduleId, displayOrder);
CREATE INDEX idx_question_exam_order ON Question(examinationId, displayOrder);
```

This schema supports all core platform features including manual evaluation, multi-language content, real-time updates, and comprehensive course management while maintaining data integrity and performance.