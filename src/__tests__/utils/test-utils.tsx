import React, { ReactElement } from 'react'
import { render, RenderOptions, RenderResult } from '@testing-library/react'
import { NextIntlProvider } from 'next-intl'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

// Mock messages for testing
const messages = {
  common: {
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    loading: 'Loading...',
    error: 'Error occurred',
    success: 'Success',
    confirm: 'Confirm',
    back: 'Back',
    next: 'Next',
    previous: 'Previous',
    submit: 'Submit',
    search: 'Search',
    filter: 'Filter',
    reset: 'Reset',
    close: 'Close',
    open: 'Open',
    yes: 'Yes',
    no: 'No',
  },
  auth: {
    login: 'Login',
    register: 'Register',
    logout: 'Logout',
    email: 'Email',
    password: 'Password',
    forgotPassword: 'Forgot Password',
    rememberMe: 'Remember Me',
    loginSuccess: 'Login successful',
    loginError: 'Login failed',
    registerSuccess: 'Registration successful',
    registerError: 'Registration failed',
  },
  course: {
    title: 'Course Title',
    description: 'Course Description',
    category: 'Category',
    price: 'Price',
    enroll: 'Enroll',
    enrolled: 'Enrolled',
    completed: 'Completed',
    inProgress: 'In Progress',
    notStarted: 'Not Started',
    lessons: 'Lessons',
    duration: 'Duration',
    instructor: 'Instructor',
    rating: 'Rating',
    reviews: 'Reviews',
  },
  dashboard: {
    title: 'Dashboard',
    welcome: 'Welcome',
    overview: 'Overview',
    courses: 'My Courses',
    progress: 'Progress',
    achievements: 'Achievements',
    profile: 'Profile',
    settings: 'Settings',
    statistics: 'Statistics',
  },
  examination: {
    title: 'Examination',
    question: 'Question',
    answer: 'Answer',
    submit: 'Submit Examination',
    submitted: 'Submitted',
    underEvaluation: 'Under Evaluation',
    evaluationComplete: 'Evaluation Complete',
    passed: 'Passed',
    failed: 'Failed',
    score: 'Score',
    feedback: 'Feedback',
    timeRemaining: 'Time Remaining',
    autoSaved: 'Auto-saved',
  },
}

interface AllTheProvidersProps {
  children: React.ReactNode
  locale?: string
}

const AllTheProviders: React.FC<AllTheProvidersProps> = ({ 
  children, 
  locale = 'ar' 
}) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })

  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlProvider locale={locale} messages={messages}>
        {children}
      </NextIntlProvider>
    </QueryClientProvider>
  )
}

const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'> & {
    locale?: string
  }
): RenderResult => {
  const { locale, ...renderOptions } = options || {}
  
  return render(ui, {
    wrapper: (props) => <AllTheProviders locale={locale} {...props} />,
    ...renderOptions,
  })
}

// Mock user data for testing
export const mockUser = {
  id: 'test-user-id',
  email: 'test@example.com',
  name: 'Test User',
  avatar: null,
  role: 'USER' as const,
  language: 'ar' as const,
  isRTL: true,
  isVerified: true,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
}

// Mock course data for testing
export const mockCourse = {
  id: 'test-course-id',
  title: 'Test Course',
  titleTranslations: { ar: 'دورة تجريبية', en: 'Test Course' },
  description: 'Test course description',
  descriptionTranslations: { ar: 'وصف الدورة التجريبية', en: 'Test course description' },
  thumbnail: '/test-thumbnail.jpg',
  organizationId: 'test-org-id',
  categoryId: 'test-category-id',
  subscriptionType: 'FREE' as const,
  price: null,
  currency: 'SAR',
  isPublic: true,
  isFeatured: false,
  isApproved: true,
  enrollmentCount: 10,
  averageRating: 4.5,
  reviewCount: 5,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  publishedAt: new Date('2024-01-01'),
}

// Mock examination data for testing
export const mockExamination = {
  id: 'test-exam-id',
  courseId: 'test-course-id',
  title: 'Test Examination',
  titleTranslations: { ar: 'اختبار تجريبي', en: 'Test Examination' },
  description: 'Test examination description',
  timeLimit: 60,
  passingScore: 70,
  maxAttempts: 3,
  isRandomized: false,
  requiresManualEvaluation: true,
  isPublished: true,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
}

// Mock question data for testing
export const mockQuestion = {
  id: 'test-question-id',
  examinationId: 'test-exam-id',
  type: 'MULTIPLE_CHOICE' as const,
  questionText: 'What is 2 + 2?',
  questionTextTranslations: { ar: 'كم يساوي ٢ + ٢؟', en: 'What is 2 + 2?' },
  points: 10,
  allowPartialCredit: false,
  displayOrder: 1,
  options: [
    { id: '1', text: '3', isCorrect: false },
    { id: '2', text: '4', isCorrect: true },
    { id: '3', text: '5', isCorrect: false },
    { id: '4', text: '6', isCorrect: false },
  ],
  isRequired: true,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
}

// Helper function to create mock API responses
export const createMockApiResponse = <T>(data: T) => ({
  data,
  error: null,
  status: 200,
  statusText: 'OK',
})

// Helper function to create mock API error responses
export const createMockApiError = (message: string, status = 400) => ({
  data: null,
  error: { message, status },
  status,
  statusText: 'Error',
})

// Helper function to wait for async operations
export const waitFor = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms))

// Export everything from React Testing Library
export * from '@testing-library/react'
export { default as userEvent } from '@testing-library/user-event'

// Override render method
export { customRender as render }