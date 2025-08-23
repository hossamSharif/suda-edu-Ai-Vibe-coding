# API Endpoints Documentation

This document outlines all tRPC API endpoints for the educational platform. All endpoints are type-safe and follow the tRPC pattern.

## Router Structure

```
server/api/
├── routers/
│   ├── user.ts          # User management & profile
│   ├── auth.ts          # Authentication & authorization  
│   ├── course.ts        # Course management & discovery
│   ├── organization.ts  # Organization management
│   ├── subscription.ts  # Subscription & payment handling
│   ├── examination.ts   # Examination & question management
│   ├── evaluation.ts    # Manual evaluation system
│   ├── certificate.ts   # Certificate generation & verification
│   ├── review.ts        # Course reviews & ratings
│   ├── content.ts       # Landing page & content management
│   └── admin.ts         # Admin dashboard functions
└── root.ts              # Main tRPC router
```

## Authentication Endpoints

### auth.ts

```typescript
// Guest/Public endpoints
auth.register
  Input: { email, name, password, language? }
  Output: { user, session }

auth.login  
  Input: { email, password }
  Output: { user, session }

auth.logout
  Input: void
  Output: { success: boolean }

auth.resetPassword
  Input: { email }
  Output: { success: boolean }

auth.verifyEmail
  Input: { token }
  Output: { success: boolean }

// Protected endpoints  
auth.changePassword
  Input: { currentPassword, newPassword }
  Output: { success: boolean }
  Auth: Required

auth.updateProfile
  Input: { name?, avatar?, bio?, language?, notificationsEnabled? }
  Output: { user }
  Auth: Required
```

## Course Discovery & Management

### course.ts

```typescript
// Public endpoints (Guest access)
course.getPublicCourses
  Input: { 
    categoryId?: string
    organizationId?: string
    search?: string
    sortBy?: "newest" | "popular" | "rating"
    limit?: number
    cursor?: string
  }
  Output: { 
    courses: Course[]
    nextCursor?: string
    totalCount: number
  }

course.getPublicCourseById
  Input: { id: string }
  Output: { 
    course: Course & { organization, category, reviews }
    canEnroll: boolean
    previewLessons: Lesson[]
  }

course.getFeaturedCourses
  Input: { limit?: number }
  Output: { courses: Course[] }

course.getCoursesByCategory
  Input: { categoryId: string, limit?: number }
  Output: { courses: Course[], category: Category }

// Protected endpoints
course.getEnrolledCourses
  Input: { status?: "active" | "completed" }
  Output: { courses: Course[] }
  Auth: Required

course.getCourseProgress  
  Input: { courseId: string }
  Output: { 
    progress: number
    completedLessons: string[]
    totalLessons: number
    currentModule?: Module
  }
  Auth: Required + Subscribed

course.getLessonContent
  Input: { lessonId: string }
  Output: { lesson: Lesson & { module } }
  Auth: Required + Subscribed (or isPreview = true)

// Admin endpoints
course.createCourse
  Input: { 
    title, titleTranslations
    description, descriptionTranslations  
    organizationId, categoryId
    subscriptionType, price?
    thumbnail?
  }
  Output: { course: Course }
  Auth: ADMIN

course.updateCourse
  Input: { id: string, data: UpdateCourseInput }
  Output: { course: Course }
  Auth: ADMIN

course.approveCourse
  Input: { id: string, approved: boolean }
  Output: { course: Course }
  Auth: ADMIN

course.deleteCourse
  Input: { id: string }
  Output: { success: boolean }
  Auth: ADMIN
```

## Subscription & Payment System

### subscription.ts

```typescript
// User endpoints
subscription.createSubscription
  Input: { 
    courseId: string
    paymentMethod: "stripe" | "bank_transfer" | "cash"
    paymentProof?: string // For offline payments
  }
  Output: { 
    subscription: Subscription
    stripePaymentIntent?: PaymentIntent // For Stripe payments
  }
  Auth: Required

subscription.getMySubscriptions
  Input: { status?: SubscriptionStatus }
  Output: { subscriptions: Subscription[] }
  Auth: Required

subscription.uploadPaymentProof
  Input: { subscriptionId: string, fileUrl: string }
  Output: { subscription: Subscription }
  Auth: Required

subscription.getSubscriptionStatus
  Input: { subscriptionId: string }
  Output: { 
    subscription: Subscription
    course: Course
    canAccess: boolean
  }
  Auth: Required

// Admin endpoints  
subscription.getPendingSubscriptions
  Input: { limit?: number, cursor?: string }
  Output: { 
    subscriptions: Subscription[]
    nextCursor?: string
  }
  Auth: ADMIN

subscription.approveSubscription
  Input: { 
    id: string
    approved: boolean
    adminNotes?: string
  }
  Output: { subscription: Subscription }
  Auth: ADMIN

subscription.getSubscriptionAnalytics
  Input: { 
    dateFrom?: Date
    dateTo?: Date  
    courseId?: string
  }
  Output: { 
    totalRevenue: number
    subscriptionCounts: Record<string, number>
    conversionRate: number
  }
  Auth: ADMIN
```

## Examination System

### examination.ts

```typescript
// Student endpoints
examination.getAvailableExaminations
  Input: { courseId: string }
  Output: { examinations: Examination[] }
  Auth: Required + Subscribed

examination.startExamination
  Input: { examinationId: string }
  Output: { 
    submission: ExaminationSubmission
    questions: Question[] // Without correct answers
    timeLimit?: number
  }
  Auth: Required + Subscribed

examination.saveAnswer
  Input: { 
    submissionId: string
    questionId: string
    answerText?: string
    selectedOptions?: string[]
  }
  Output: { answer: Answer }
  Auth: Required + Own submission

examination.submitExamination
  Input: { submissionId: string }
  Output: { submission: ExaminationSubmission }
  Auth: Required + Own submission

examination.getSubmissionResults
  Input: { submissionId: string }
  Output: { 
    submission: ExaminationSubmission
    answers: Answer[]
    certificate?: Certificate
  }
  Auth: Required + Own submission

examination.getMySubmissions
  Input: { courseId?: string }
  Output: { submissions: ExaminationSubmission[] }
  Auth: Required

// Admin endpoints
examination.createExamination
  Input: { 
    courseId: string
    title, titleTranslations
    description?, descriptionTranslations?
    timeLimit?, passingScore
    maxAttempts?
  }
  Output: { examination: Examination }
  Auth: ADMIN

examination.createQuestion
  Input: { 
    examinationId: string
    type: QuestionType
    questionText, questionTextTranslations
    points, options?, evaluationRubric?
  }
  Output: { question: Question }
  Auth: ADMIN

examination.getExaminationAnalytics
  Input: { examinationId: string }
  Output: { 
    totalAttempts: number
    averageScore: number
    passRate: number
    questionDifficulty: Record<string, number>
  }
  Auth: ADMIN
```

## Manual Evaluation System

### evaluation.ts

```typescript
// Evaluator endpoints
evaluation.getEvaluationQueue
  Input: { 
    status?: "SUBMITTED" | "UNDER_EVALUATION"
    priority?: number
    limit?: number
  }
  Output: { 
    submissions: ExaminationSubmission[]
    queueStats: { pending: number, inProgress: number }
  }
  Auth: ADMIN

evaluation.assignEvaluation
  Input: { submissionId: string }
  Output: { submission: ExaminationSubmission }
  Auth: ADMIN

evaluation.startEvaluation
  Input: { submissionId: string }
  Output: { 
    submission: ExaminationSubmission
    answers: Answer[]
    questions: Question[]
  }
  Auth: ADMIN

evaluation.evaluateAnswer
  Input: { 
    answerId: string
    pointsAwarded: number
    evaluatorComments?: string
    isCorrect?: boolean
  }
  Output: { answer: Answer }
  Auth: ADMIN

evaluation.completeEvaluation
  Input: { 
    submissionId: string
    overallFeedback?: string
    improvementSuggestions?: string
  }
  Output: { 
    submission: ExaminationSubmission
    certificate?: Certificate
  }
  Auth: ADMIN

evaluation.getEvaluationHistory
  Input: { evaluatorId?: string, limit?: number }
  Output: { evaluations: ExaminationSubmission[] }
  Auth: ADMIN

evaluation.getEvaluationAnalytics
  Input: { dateFrom?: Date, dateTo?: Date }
  Output: { 
    avgEvaluationTime: number
    evaluatorPerformance: Record<string, number>
    consistencyScore: number
  }
  Auth: ADMIN
```

## Certificate Management

### certificate.ts

```typescript
// User endpoints
certificate.getMyCertificates
  Input: { courseId?: string }
  Output: { certificates: Certificate[] }
  Auth: Required

certificate.downloadCertificate
  Input: { certificateId: string }
  Output: { pdfUrl: string }
  Auth: Required + Own certificate

certificate.shareCertificate
  Input: { 
    certificateId: string
    platform: "linkedin" | "twitter" | "facebook"
  }
  Output: { shareUrl: string }
  Auth: Required + Own certificate

// Public verification
certificate.verifyCertificate
  Input: { verificationCode: string }
  Output: { 
    certificate: Certificate
    isValid: boolean
    recipient: { name: string }
    course: { title: string }
    organization: { name: string }
  }

// Admin endpoints
certificate.generateCertificate
  Input: { 
    submissionId: string
    templateId?: string
    language?: string
  }
  Output: { certificate: Certificate }
  Auth: ADMIN

certificate.revokeCertificate
  Input: { 
    certificateId: string
    reason: string
  }
  Output: { certificate: Certificate }
  Auth: ADMIN

certificate.getCertificateAnalytics
  Input: { organizationId?: string }
  Output: { 
    totalIssued: number
    verificationCount: number
    shareStats: Record<string, number>
  }
  Auth: ADMIN
```

## Organization Management

### organization.ts

```typescript
// Public endpoints
organization.getPublicOrganizations
  Input: { isActive?: boolean }
  Output: { organizations: Organization[] }

organization.getOrganizationCourses
  Input: { organizationId: string }
  Output: { 
    organization: Organization
    courses: Course[]
  }

// Admin endpoints
organization.createOrganization
  Input: { 
    name, nameTranslations
    description?, descriptionTranslations?
    logo?, contactEmail?, website?
  }
  Output: { organization: Organization }
  Auth: ADMIN

organization.updateOrganization
  Input: { id: string, data: UpdateOrganizationInput }
  Output: { organization: Organization }
  Auth: ADMIN

organization.assignCourseToOrganization
  Input: { 
    courseId: string
    organizationId: string
  }
  Output: { course: Course }
  Auth: ADMIN

organization.getOrganizationAnalytics
  Input: { organizationId: string }
  Output: { 
    courseCount: number
    enrollmentCount: number
    certificateCount: number
    revenue: number
  }
  Auth: ADMIN
```

## Review & Rating System

### review.ts

```typescript
// User endpoints
review.createReview
  Input: { 
    courseId: string
    rating: number
    title?: string
    comment?: string
    isAnonymous?: boolean
  }
  Output: { review: Review }
  Auth: Required + Subscribed

review.updateReview
  Input: { 
    reviewId: string
    rating?: number
    title?: string  
    comment?: string
  }
  Output: { review: Review }
  Auth: Required + Own review

review.deleteReview
  Input: { reviewId: string }
  Output: { success: boolean }
  Auth: Required + Own review

// Public endpoints
review.getCourseReviews
  Input: { 
    courseId: string
    limit?: number
    sortBy?: "newest" | "rating" | "helpful"
  }
  Output: { 
    reviews: Review[]
    averageRating: number
    ratingDistribution: Record<string, number>
  }

review.markReviewHelpful
  Input: { reviewId: string }
  Output: { review: Review }
  Auth: Required

// Admin endpoints
review.getPendingReviews
  Input: { limit?: number }
  Output: { reviews: Review[] }
  Auth: ADMIN

review.moderateReview
  Input: { 
    reviewId: string
    status: "APPROVED" | "REJECTED" | "FLAGGED"
    moderationReason?: string
  }
  Output: { review: Review }
  Auth: ADMIN
```

## Content Management

### content.ts

```typescript
// Public endpoints
content.getLandingPageData
  Input: void
  Output: { 
    heroContent: HeroContent
    featuredCourses: Course[]
    categories: Category[]
    testimonials: Testimonial[]
    platformStats: PlatformStats
  }

content.getCategories
  Input: { parentId?: string }
  Output: { categories: Category[] }

// Admin endpoints
content.updateLandingPageContent
  Input: { 
    heroTitle?, heroSubtitle?
    heroImage?, ctaButtonText?
    featuredCourseIds?: string[]
  }
  Output: { success: boolean }
  Auth: ADMIN

content.createCategory
  Input: { 
    name, nameTranslations
    description?, descriptionTranslations?
    parentCategoryId?, icon?, color?
  }
  Output: { category: Category }
  Auth: ADMIN

content.updateCategory
  Input: { id: string, data: UpdateCategoryInput }
  Output: { category: Category }
  Auth: ADMIN

content.createTestimonial
  Input: { 
    name, title, content
    avatar?, rating?
    isVerified?: boolean
  }
  Output: { testimonial: Testimonial }
  Auth: ADMIN
```

## Admin Dashboard

### admin.ts

```typescript
// Dashboard analytics
admin.getDashboardStats
  Input: { dateRange?: "7d" | "30d" | "90d" }
  Output: { 
    totalUsers: number
    totalCourses: number
    totalRevenue: number
    pendingEvaluations: number
    subscriptionStats: SubscriptionStats
    topCourses: Course[]
  }
  Auth: ADMIN

admin.getUserAnalytics
  Input: { dateRange?: string }
  Output: { 
    userGrowth: TimeSeriesData[]
    userActivity: Record<string, number>
    topLearners: User[]
  }
  Auth: ADMIN

// User management
admin.getAllUsers
  Input: { 
    role?: UserRole
    isVerified?: boolean
    limit?: number
    cursor?: string
  }
  Output: { users: User[], nextCursor?: string }
  Auth: ADMIN

admin.updateUserRole
  Input: { 
    userId: string
    role: UserRole
  }
  Output: { user: User }
  Auth: ADMIN

admin.verifyUser
  Input: { userId: string }
  Output: { user: User }
  Auth: ADMIN

// System settings
admin.updateSystemSettings
  Input: { 
    maintenanceMode?: boolean
    registrationEnabled?: boolean
    emailNotificationsEnabled?: boolean
  }
  Output: { settings: SystemSettings }
  Auth: ADMIN

admin.getSystemLogs
  Input: { 
    level?: "error" | "warn" | "info"
    limit?: number
    dateFrom?: Date
  }
  Output: { logs: SystemLog[] }
  Auth: ADMIN
```

## Error Handling

All tRPC endpoints follow consistent error handling:

```typescript
// Standard error types
type TRPCError = {
  code: "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "BAD_REQUEST" | "INTERNAL_SERVER_ERROR"
  message: string
  cause?: unknown
}

// Example error responses
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "You must be logged in to access this resource"
  }
}

{
  "error": {
    "code": "FORBIDDEN", 
    "message": "You need an active subscription to access this course"
  }
}
```

## Real-time Subscriptions

Using tRPC subscriptions for real-time updates:

```typescript
// Real-time examination auto-save
examination.subscribeToAnswerUpdates
  Input: { submissionId: string }
  Output: Observable<Answer>
  Auth: Required + Own submission

// Real-time evaluation status
evaluation.subscribeToEvaluationStatus
  Input: { submissionId: string }
  Output: Observable<ExaminationSubmission>
  Auth: Required + Own submission

// Admin: Real-time evaluation queue
admin.subscribeToEvaluationQueue
  Input: void
  Output: Observable<{ queueLength: number, newSubmissions: string[] }>
  Auth: ADMIN
```

## Rate Limiting

All endpoints implement rate limiting based on user role:

- **Guest users**: 100 requests/hour
- **Authenticated users**: 1000 requests/hour  
- **Admin users**: 5000 requests/hour

Critical endpoints (payments, evaluations) have stricter limits and additional validation.