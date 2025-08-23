// Core entity types
export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: UserRole
  organizationId?: string
  createdAt: Date
  updatedAt: Date
}

export interface Course {
  id: string
  titleAr: string
  titleEn: string
  descriptionAr: string
  descriptionEn: string
  categoryId: string
  organizationId: string
  instructorId: string
  thumbnailUrl?: string
  price: number
  duration: number
  level: CourseLevel
  status: CourseStatus
  createdAt: Date
  updatedAt: Date
}

export interface Examination {
  id: string
  courseId: string
  userId: string
  answers: ExamAnswer[]
  status: ExamStatus
  submittedAt?: Date
  evaluatedAt?: Date
  score?: number
  feedback?: string
  evaluatorId?: string
  createdAt: Date
  updatedAt: Date
}

export interface Certificate {
  id: string
  userId: string
  courseId: string
  examinationId: string
  certificateUrl: string
  verificationCode: string
  issuedAt: Date
}

// Enums
export enum UserRole {
  STUDENT = 'STUDENT',
  INSTRUCTOR = 'INSTRUCTOR',
  ADMIN = 'ADMIN',
  EVALUATOR = 'EVALUATOR'
}

export enum CourseStatus {
  DRAFT = 'DRAFT',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED'
}

export enum CourseLevel {
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED'
}

export enum ExamStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  UNDER_EVALUATION = 'UNDER_EVALUATION',
  EVALUATION_COMPLETE = 'EVALUATION_COMPLETE'
}

export enum QuestionType {
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
  TRUE_FALSE = 'TRUE_FALSE',
  SHORT_ANSWER = 'SHORT_ANSWER',
  ESSAY = 'ESSAY'
}

export enum SubscriptionStatus {
  FREE = 'FREE',
  PAID = 'PAID',
  PENDING = 'PENDING',
  UNDER_REVIEW = 'UNDER_REVIEW',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED'
}

// Form and API types
export interface ExamAnswer {
  questionId: string
  selectedOptions?: string[]
  textAnswer?: string
}

export interface CreateCourseInput {
  titleAr: string
  titleEn: string
  descriptionAr: string
  descriptionEn: string
  categoryId: string
  organizationId: string
  price: number
  duration: number
  level: CourseLevel
}

export interface ApiResponse<T = any> {
  data?: T
  error?: string
  message?: string
}

// UI Component Props
export interface LocaleProps {
  params: {
    locale: string
  }
}

export interface SearchParams {
  [key: string]: string | string[] | undefined
}