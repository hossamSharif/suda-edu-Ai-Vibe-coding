# Component Library Documentation

This document defines the reusable UI component library for the educational platform, organized by category and usage pattern.

## 🎨 Design System Overview

### Design Principles
- **Arabic-First**: Default RTL layout with seamless LTR switching
- **Accessibility**: WCAG 2.1 AA compliance
- **Consistency**: Unified visual language across platform
- **Performance**: Optimized components with minimal bundle impact
- **Responsiveness**: Mobile-first approach with breakpoint system

### Technology Stack
- **UI Framework**: React 19 with TypeScript
- **Styling**: Tailwind CSS with custom RTL directives
- **Icons**: Lucide React with custom Arabic-specific icons
- **Animations**: Framer Motion for smooth transitions
- **Forms**: React Hook Form with Zod validation

---

## 📁 Component Organization

```
components/
├── ui/                     # Base UI components
│   ├── Button/
│   ├── Input/
│   ├── Card/
│   └── Modal/
├── forms/                  # Form-specific components
│   ├── LoginForm/
│   ├── CourseForm/
│   └── ExamForm/
├── layout/                 # Layout components
│   ├── Header/
│   ├── Sidebar/
│   └── Footer/
├── features/               # Feature-specific components
│   ├── course/
│   ├── examination/
│   └── dashboard/
└── common/                 # Shared utility components
    ├── Loading/
    ├── ErrorBoundary/
    └── LanguageSwitcher/
```

---

## 🧱 Base UI Components

### Button Component

```typescript
interface ButtonProps {
  variant: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
  size: 'sm' | 'md' | 'lg' | 'xl'
  isLoading?: boolean
  disabled?: boolean
  fullWidth?: boolean
  children: React.ReactNode
  onClick?: () => void
  type?: 'button' | 'submit' | 'reset'
  className?: string
}

// Usage Examples
<Button variant="primary" size="md">
  {t('common.save')}
</Button>

<Button variant="outline" size="sm" isLoading={isSubmitting}>
  {t('common.submit')}
</Button>
```

**RTL Considerations:**
- Icon positioning automatically adjusts
- Text alignment follows language direction
- Margin/padding spacing adjusts for RTL

### Input Component

```typescript
interface InputProps {
  label: string
  placeholder?: string
  type?: 'text' | 'email' | 'password' | 'number' | 'url'
  value: string
  onChange: (value: string) => void
  error?: string
  required?: boolean
  disabled?: boolean
  helperText?: string
  startIcon?: React.ReactNode
  endIcon?: React.ReactNode
  dir?: 'ltr' | 'rtl' | 'auto'
}

// Usage Examples
<Input
  label={t('auth.email')}
  type="email"
  value={email}
  onChange={setEmail}
  error={errors.email}
  required
/>

<Input
  label={t('course.price')}
  type="number"
  value={price}
  onChange={setPrice}
  startIcon={<CurrencyIcon />}
  helperText={t('course.priceHelper')}
  dir="ltr" // Force LTR for numbers
/>
```

### Card Component

```typescript
interface CardProps {
  children: React.ReactNode
  variant?: 'default' | 'outlined' | 'elevated'
  padding?: 'sm' | 'md' | 'lg'
  className?: string
  onClick?: () => void
  hoverable?: boolean
}

// Usage Examples
<Card variant="elevated" padding="lg" hoverable>
  <CourseContent />
</Card>

<Card variant="outlined" onClick={onCardClick}>
  <ExaminationSummary />
</Card>
```

### Modal Component

```typescript
interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
  showCloseButton?: boolean
  closeOnOverlayClick?: boolean
  className?: string
}

// Usage Examples
<Modal
  isOpen={isDeleteModalOpen}
  onClose={() => setIsDeleteModalOpen(false)}
  title={t('course.deleteConfirmation')}
  size="sm"
>
  <DeleteConfirmationContent />
</Modal>
```

---

## 📋 Form Components

### FormField Component

```typescript
interface FormFieldProps {
  label: string
  children: React.ReactNode
  error?: string
  required?: boolean
  helperText?: string
  className?: string
}

// Wrapper for consistent form field styling
<FormField
  label={t('course.title')}
  error={errors.title}
  required
  helperText={t('course.titleHelper')}
>
  <Input
    value={title}
    onChange={setTitle}
    placeholder={t('course.titlePlaceholder')}
  />
</FormField>
```

### Select Component

```typescript
interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

interface SelectProps {
  options: SelectOption[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  searchable?: boolean
  multiple?: boolean
  label: string
  error?: string
  required?: boolean
}

// Usage Examples
<Select
  label={t('course.category')}
  options={categories}
  value={selectedCategory}
  onChange={setSelectedCategory}
  searchable
  required
/>

<Select
  label={t('course.languages')}
  options={languageOptions}
  value={selectedLanguages}
  onChange={setSelectedLanguages}
  multiple
/>
```

### FileUpload Component

```typescript
interface FileUploadProps {
  label: string
  accept: string
  maxSize: number // in bytes
  multiple?: boolean
  onUpload: (files: File[]) => Promise<string[]>
  value?: string[]
  onChange: (urls: string[]) => void
  error?: string
  helperText?: string
}

// Usage Examples
<FileUpload
  label={t('course.thumbnail')}
  accept="image/*"
  maxSize={5 * 1024 * 1024} // 5MB
  onUpload={uploadToSupabase}
  value={thumbnailUrls}
  onChange={setThumbnailUrls}
  helperText={t('course.thumbnailHelper')}
/>

<FileUpload
  label={t('subscription.paymentProof')}
  accept="image/*,application/pdf"
  maxSize={10 * 1024 * 1024} // 10MB
  multiple
  onUpload={uploadPaymentProof}
  value={proofUrls}
  onChange={setProofUrls}
/>
```

---

## 🎯 Feature-Specific Components

### Course Components

#### CourseCard

```typescript
interface CourseCardProps {
  course: {
    id: string
    title: string
    description: string
    thumbnail?: string
    price?: number
    currency?: string
    averageRating?: number
    enrollmentCount: number
    organization: {
      name: string
      logo?: string
    }
  }
  variant?: 'default' | 'featured' | 'compact'
  showEnrollButton?: boolean
  onEnroll?: () => void
}

// Usage Examples
<CourseCard
  course={course}
  variant="featured"
  showEnrollButton
  onEnroll={handleEnroll}
/>
```

#### LessonViewer

```typescript
interface LessonViewerProps {
  lesson: {
    id: string
    title: string
    content?: string
    videoUrl?: string
    videoDuration?: number
    attachments?: Array<{
      name: string
      url: string
      size: number
    }>
  }
  onComplete: () => void
  onNext?: () => void
  onPrevious?: () => void
  canTakeNotes?: boolean
  canBookmark?: boolean
}
```

#### ProgressTracker

```typescript
interface ProgressTrackerProps {
  totalItems: number
  completedItems: number
  currentItem?: number
  variant?: 'linear' | 'circular' | 'steps'
  showPercentage?: boolean
  showLabels?: boolean
}

// Usage Examples
<ProgressTracker
  totalItems={course.totalLessons}
  completedItems={course.completedLessons}
  currentItem={currentLessonIndex}
  variant="linear"
  showPercentage
/>
```

### Examination Components

#### ExaminationInterface

```typescript
interface ExaminationInterfaceProps {
  examination: {
    id: string
    title: string
    timeLimit?: number
    questions: Question[]
  }
  onSubmit: (answers: Answer[]) => void
  onSaveProgress: (answers: Answer[]) => void
  autoSaveInterval?: number // milliseconds
}
```

#### QuestionRenderer

```typescript
interface QuestionRendererProps {
  question: {
    id: string
    type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'ESSAY' | 'SHORT_ANSWER'
    questionText: string
    options?: Array<{
      id: string
      text: string
    }>
    points: number
  }
  answer?: Answer
  onAnswerChange: (questionId: string, answer: Answer) => void
  readonly?: boolean
  showFeedback?: boolean
}
```

#### ExamTimer

```typescript
interface ExamTimerProps {
  timeLimit: number // in seconds
  onTimeUp: () => void
  warningThreshold?: number // seconds before warning
  variant?: 'minimal' | 'prominent'
}
```

### Dashboard Components

#### StatsCard

```typescript
interface StatsCardProps {
  title: string
  value: string | number
  change?: {
    value: number
    type: 'increase' | 'decrease'
    period: string
  }
  icon?: React.ReactNode
  trend?: Array<{ date: string; value: number }>
  loading?: boolean
}

// Usage Examples
<StatsCard
  title={t('dashboard.totalStudents')}
  value={1234}
  change={{ value: 12, type: 'increase', period: 'this month' }}
  icon={<UsersIcon />}
/>
```

#### DataTable

```typescript
interface DataTableProps<T> {
  data: T[]
  columns: Array<{
    key: keyof T
    title: string
    render?: (value: any, row: T) => React.ReactNode
    sortable?: boolean
    width?: string
  }>
  loading?: boolean
  pagination?: {
    page: number
    pageSize: number
    total: number
    onPageChange: (page: number) => void
  }
  selection?: {
    selectedRows: T[]
    onSelectionChange: (rows: T[]) => void
  }
}
```

---

## 🌐 Internationalization Components

### LanguageSwitcher

```typescript
interface LanguageSwitcherProps {
  currentLanguage: 'ar' | 'en' | 'es' | 'fr'
  onLanguageChange: (language: string) => void
  variant?: 'dropdown' | 'buttons' | 'flags'
  showLabels?: boolean
}
```

### TranslatedText

```typescript
interface TranslatedTextProps {
  translations: Record<string, string>
  fallback?: string
  currentLanguage: string
  className?: string
  as?: keyof JSX.IntrinsicElements
}

// Usage Examples
<TranslatedText
  translations={{
    ar: 'مرحبا بكم في منصتنا التعليمية',
    en: 'Welcome to our educational platform',
    es: 'Bienvenido a nuestra plataforma educativa',
    fr: 'Bienvenue sur notre plateforme éducative'
  }}
  currentLanguage={currentLang}
  as="h1"
/>
```

---

## 🎨 Layout Components

### Header

```typescript
interface HeaderProps {
  user?: User | null
  navigation: Array<{
    label: string
    href: string
    isActive?: boolean
  }>
  showSearch?: boolean
  showLanguageSwitcher?: boolean
  onSearch?: (query: string) => void
  onLogout?: () => void
}
```

### Sidebar

```typescript
interface SidebarProps {
  navigation: Array<{
    label: string
    href: string
    icon?: React.ReactNode
    isActive?: boolean
    badge?: {
      text: string
      variant: 'info' | 'warning' | 'success' | 'error'
    }
  }>
  isCollapsed?: boolean
  onToggleCollapse?: () => void
  footer?: React.ReactNode
}
```

### PageLayout

```typescript
interface PageLayoutProps {
  children: React.ReactNode
  title?: string
  subtitle?: string
  breadcrumbs?: Array<{
    label: string
    href?: string
  }>
  actions?: React.ReactNode
  sidebar?: React.ReactNode
  className?: string
}

// Usage Examples
<PageLayout
  title={t('courses.management')}
  subtitle={t('courses.managementDescription')}
  breadcrumbs={[
    { label: t('dashboard.title'), href: '/admin' },
    { label: t('courses.title') }
  ]}
  actions={<Button>{t('courses.create')}</Button>}
>
  <CourseList />
</PageLayout>
```

---

## 🔧 Utility Components

### Loading States

```typescript
// LoadingSpinner
interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  variant?: 'primary' | 'secondary'
  text?: string
}

// LoadingSkeleton
interface LoadingSkeletonProps {
  height?: number
  width?: number | string
  count?: number
  variant?: 'text' | 'rectangular' | 'circular'
}

// Usage Examples
<LoadingSpinner size="lg" text={t('common.loading')} />
<LoadingSkeleton height={20} count={3} variant="text" />
```

### Error States

```typescript
interface ErrorBoundaryProps {
  children: React.ReactNode
  fallback?: React.ComponentType<{ error: Error }>
  onError?: (error: Error, errorInfo: ErrorInfo) => void
}

interface ErrorMessageProps {
  error: string | Error
  retry?: () => void
  variant?: 'banner' | 'card' | 'inline'
}
```

### Empty States

```typescript
interface EmptyStateProps {
  title: string
  description?: string
  icon?: React.ReactNode
  action?: {
    label: string
    onClick: () => void
  }
  variant?: 'default' | 'minimal'
}

// Usage Examples
<EmptyState
  title={t('courses.noCourses')}
  description={t('courses.noCoursesDescription')}
  icon={<BookIcon />}
  action={{
    label: t('courses.createFirst'),
    onClick: handleCreateCourse
  }}
/>
```

---

## 🎨 Theming & Styling

### Color Palette

```css
/* Primary Colors */
--color-primary-50: #f0f9ff;
--color-primary-500: #3b82f6;
--color-primary-600: #2563eb;
--color-primary-900: #1e3a8a;

/* Neutral Colors */
--color-gray-50: #f9fafb;
--color-gray-500: #6b7280;
--color-gray-900: #111827;

/* Semantic Colors */
--color-success-500: #10b981;
--color-warning-500: #f59e0b;
--color-error-500: #ef4444;
```

### RTL/LTR Utilities

```css
/* Tailwind CSS RTL utilities */
.rtl\:text-right { text-align: right; }
.rtl\:text-left { text-align: left; }
.rtl\:ml-4 { margin-left: 1rem; }
.rtl\:mr-4 { margin-right: 1rem; }
.rtl\:space-x-reverse { --tw-space-x-reverse: 1; }

/* Custom RTL directives */
.logical-margin-start-4 { margin-inline-start: 1rem; }
.logical-margin-end-4 { margin-inline-end: 1rem; }
.logical-padding-start-6 { padding-inline-start: 1.5rem; }
```

### Breakpoints

```typescript
const breakpoints = {
  sm: '640px',
  md: '768px', 
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px'
} as const;

// Usage in components
const isMobile = useMediaQuery(`(max-width: ${breakpoints.md})`);
```

---

## 📱 Responsive Design Patterns

### Mobile-First Components

```typescript
// Example: Responsive navigation
const Navigation = () => {
  const isMobile = useMediaQuery('(max-width: 768px)');
  
  return isMobile ? <MobileNavigation /> : <DesktopNavigation />;
};

// Example: Responsive data display
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  {courses.map(course => (
    <CourseCard key={course.id} course={course} />
  ))}
</div>
```

### Touch-Friendly Interactions

```typescript
// Minimum touch target sizes (44px)
const touchTargetClasses = "min-h-[44px] min-w-[44px]";

// Touch-optimized button spacing
const mobileButtonClasses = "px-6 py-4 text-lg";
```

---

## ♿ Accessibility Guidelines

### ARIA Labels and Roles

```typescript
// Example: Accessible button
<Button
  aria-label={t('course.enrollInCourse', { courseTitle })}
  role="button"
  tabIndex={0}
>
  {t('common.enroll')}
</Button>

// Example: Accessible form field
<Input
  label={t('auth.password')}
  type="password"
  aria-describedby="password-help"
  aria-invalid={!!errors.password}
  aria-required
/>
<div id="password-help" className="sr-only">
  {t('auth.passwordRequirements')}
</div>
```

### Keyboard Navigation

```typescript
// Focus management
const useFocusManagement = () => {
  const focusableElements = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
  
  const trapFocus = (container: HTMLElement) => {
    // Focus trap implementation
  };
  
  return { trapFocus };
};
```

### Screen Reader Support

```css
/* Screen reader only text */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
```

---

## 🔄 State Management Integration

### Component State Patterns

```typescript
// Using React Query with components
const CourseList = () => {
  const { data: courses, isLoading, error } = api.course.getPublicCourses.useQuery();
  
  if (isLoading) return <LoadingSpinner />;
  if (error) return <ErrorMessage error={error} />;
  if (!courses?.length) return <EmptyState title={t('courses.noCourses')} />;
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {courses.map(course => (
        <CourseCard key={course.id} course={course} />
      ))}
    </div>
  );
};

// Using Zustand for global state
const useUIStore = create<UIState>((set) => ({
  sidebarCollapsed: false,
  currentLanguage: 'ar',
  theme: 'light',
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setLanguage: (language) => set({ currentLanguage: language }),
}));
```

This component library provides a comprehensive foundation for building the educational platform with consistent, accessible, and performant UI components that support Arabic RTL layout and multi-language functionality.