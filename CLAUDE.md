# CLAUDE.md

This file provides guidance to Claude Code when working with this educational platform codebase.

## Project Context

**Single full-stack educational platform** built with Next.js 15, TypeScript, and Supabase. **Arabic is the default language** with full RTL support and multi-language capabilities.

## Technology Stack

- **Frontend**: Next.js 15 (App Router) + React 19 + TypeScript (strict)
- **Styling**: Tailwind CSS v3.4.17 with RTL/LTR support
- **Backend**: Supabase (PostgreSQL + Auth + Storage + Realtime)
- **Database**: Prisma ORM with Supabase PostgreSQL
- **APIs**: tRPC for type-safe end-to-end APIs
- **State**: Zustand + React Query (TanStack Query)
- **Payments**: Stripe integration
- **Email**: Resend
- **i18n**: next-intl for internationalization

## Tailwind CSS Configuration ⚠️ **IMPORTANT**

**Current Version**: Tailwind CSS v3.4.17 (stable)

### Syntax Guidelines
- **CSS Imports**: Use `@tailwind base; @tailwind components; @tailwind utilities;` (NOT v4 syntax)
- **Configuration**: Standard `tailwind.config.js` with `module.exports` format
- **CSS Variables**: Integrated via `colors: { background: 'var(--background)' }` in config
- **PostCSS**: Standard configuration with `tailwindcss: {}` and `autoprefixer: {}`

### Key Patterns to Follow
```javascript
// ✅ CORRECT Tailwind v3 config pattern
colors: {
  primary: {
    DEFAULT: 'var(--primary)',
    foreground: 'var(--primary-foreground)',
    500: '#3b82f6', // Direct hex values
  }
}

// ❌ AVOID v4 syntax in CSS
@import "tailwindcss";        // Wrong for v3
@theme inline { ... }         // v4 only
```

### Compatibility Notes
- Compatible with Next.js 15.4.6
- Works with React 19
- Supports Arabic RTL layouts
- CSS variables for design system tokens
- Build time: ~66 seconds (production), ~55 seconds (development)

## 🔧 **MCP Server Integration** ⚠️ **CRITICAL**

### **Supabase MCP Server Usage** 
- **MANDATORY**: Use `mcp__supabase__*` tools for ALL database operations
- **AUTOMATIC**: Claude Code will use Supabase MCP server without asking
- **NO EXCEPTIONS**: Never use Prisma client, raw SQL, or other database access methods

### **Available MCP Tools:**
```typescript
// Database Operations
mcp__supabase__create_record    // Create new records
mcp__supabase__read_records     // Query/read data
mcp__supabase__update_record    // Update existing records  
mcp__supabase__delete_record    // Delete records

// File Storage
mcp__supabase__upload_file      // Upload files to Storage
mcp__supabase__download_file    // Download files from Storage

// User Management
mcp__supabase__create_user      // Create new users
mcp__supabase__update_user      // Update user profiles
mcp__supabase__delete_user      // Delete users

// Authentication & Auth Management
mcp__supabase__get_user         // Get user details
mcp__supabase__list_users       // List all users

// Project Management
mcp__supabase__list_projects    // List Supabase projects
mcp__supabase__get_project      // Get project details
```

### **MCP Usage Examples:**
```typescript
// ✅ Creating a course
await mcp__supabase__create_record({
  table: 'courses',
  data: {
    title: 'Introduction to Programming',
    description: 'Learn programming basics',
    organization_id: 'uuid-here',
    subscription_type: 'FREE'
  }
});

// ✅ Reading courses with filters
await mcp__supabase__read_records({
  table: 'courses',
  filter: { is_public: true, is_approved: true },
  select: ['id', 'title', 'description', 'thumbnail']
});

// ✅ Updating course
await mcp__supabase__update_record({
  table: 'courses',
  filter: { id: 'course-uuid' },
  data: { is_approved: true }
});
```

## Core Development Principles

### 1. **Arabic-First & RTL Support**
- Default language is Arabic with RTL layout
- All UI components must support RTL/LTR switching
- Use proper CSS directives for RTL (text-right, space-x-reverse, etc.)
- Test all components in both Arabic and English

### 2. **Type Safety First**
- Strict TypeScript mode enabled
- Use tRPC for all API calls (no raw fetch)
- Leverage Prisma types for database operations
- Define proper TypeScript interfaces for all data structures

### 3. **Manual Evaluation System** ⭐ **CRITICAL BUSINESS LOGIC**
- **NO automatic scoring** - all evaluations are manual by admin
- Examination flow: SUBMITTED → UNDER_EVALUATION → EVALUATION_COMPLETE
- Real-time status updates using Supabase Realtime
- Question types: Multiple Choice, True/False, Essay, Short Answer

## Development Commands

```bash
# Development
npm run dev

# Database
npx prisma generate     # Generate Prisma client
npx prisma db push      # Push schema changes
npx prisma studio       # Database GUI

# Type checking & linting
npm run build           # Type check + build
npm run lint           # ESLint
```

## Architecture Patterns

### 1. **App Router Structure (Next.js 15)**
- Use app directory with layout.tsx files
- Server components by default, client components when needed
- API routes in app/api/ directory
- **IMPORTANT**: Many parameters are async in Next.js 15:
  ```typescript
  // ✅ CORRECT Next.js 15 pattern
  export default async function Layout({ params }: { params: Promise<{locale: string}> }) {
    const {locale} = await params;
  }
  
  // ✅ CORRECT Next.js 15 pattern
  export default async function Page({ params, searchParams }: { 
    params: Promise<{id: string}>
    searchParams: Promise<Record<string, string>>
  }) {
    const {id} = await params;
    const search = await searchParams;
  }
  ```

### 2. **tRPC API Patterns**
```typescript
// Use tRPC procedures for all API calls
const courses = api.course.getAll.useQuery()
const createCourse = api.course.create.useMutation()
```

### 3. **Database Operations** ⚠️ **MANDATORY PATTERN**
- **ALWAYS use Supabase MCP server** for ALL database operations (mcp__supabase__*)
- **NEVER use Prisma client directly** - use MCP server tools instead
- Follow existing schema patterns in prisma/schema.prisma for reference only
- Leverage Row Level Security (RLS) policies in Supabase

#### Database Operation Mapping:
```typescript
// ✅ CORRECT - Use MCP tools
mcp__supabase__create_record    // Instead of prisma.table.create()
mcp__supabase__read_records     // Instead of prisma.table.findMany()
mcp__supabase__update_record    // Instead of prisma.table.update()
mcp__supabase__delete_record    // Instead of prisma.table.delete()

// ❌ WRONG - Do not use Prisma client directly
// const user = await prisma.user.create({ data: { name: 'John' } })

// ✅ CORRECT - Use Supabase MCP
// mcp__supabase__create_record({ table: 'user_profiles', data: { name: 'John' } })
```

### 4. **State Management**
- Zustand for global client state
- React Query for server state caching
- Form state with react-hook-form

## Critical Features Affecting Development

### 1. **Guest User Experience** ⭐ **CORE ARCHITECTURE**
- Public course catalog (no auth required)
- SEO-optimized course detail pages with proper metadata
- Progressive disclosure for enrollment
- Coursera-style landing page with hero sections

### 2. **Manual Evaluation System** ⭐ **BUSINESS CRITICAL**
- Real-time auto-save during exams using Supabase Realtime
- Priority-based evaluation queue with workload distribution
- Question types: Multiple Choice (partial credit), True/False, Essay, Short Answer
- Evaluation workflow with detailed feedback system
- Inter-evaluator consistency tracking

### 3. **Certificate System** ⭐ **POST-EVALUATION TRIGGER**
- Certificates only issued after successful manual evaluation
- Multi-language professional certificates
- QR codes for digital verification
- PDF generation and file storage

### 4. **User Learning Dashboard** ⭐ **MAJOR UI COMPONENT**
- Personalized dashboard with progress tracking
- Course navigation with lesson progression
- Note-taking system with lesson-specific annotations
- Real-time examination status updates
- Performance analytics and learning streaks

### 5. **Subscription Workflow** ⭐ **PAYMENT INTEGRATION**
- Free, paid (Stripe), offline payment options
- Manual admin approval workflow with file uploads
- Real-time status tracking: PENDING → UNDER_REVIEW → APPROVED/REJECTED
- Guest checkout for seamless enrollment

### 6. **Organization Assignment** ⭐ **CONTENT MANAGEMENT**
- Admin assigns organizational metadata to courses
- Organization branding on course pages and certificates
- Course filtering by organization

### 7. **Admin Dashboard** ⭐ **MANAGEMENT INTERFACE**
- Course management with approval workflow
- Question bank management with reusable questions
- Landing page content management (hero, testimonials)
- Category management with hierarchy
- Review moderation and user management

## File Organization

```
app/                    # Next.js App Router
├── (auth)/            # Auth-protected routes
├── (public)/          # Public routes (guest access)
├── api/               # API routes
├── admin/             # Admin dashboard
└── [locale]/          # Internationalized routes

components/            # Reusable components
├── ui/               # Base UI components (Tailwind)
├── forms/            # Form components
└── layout/           # Layout components

lib/                  # Utilities and configurations
├── api.ts           # tRPC client setup
├── db.ts            # Database connection
├── auth.ts          # Authentication helpers
└── utils.ts         # General utilities

prisma/              # Database schema and migrations
types/               # TypeScript type definitions
```

## Common Patterns

### 1. **Component Creation**
- Create components in appropriate directory
- Use TypeScript interfaces for props
- Support RTL layout from the start
- Include proper accessibility attributes

### 2. **API Endpoints**
- Use tRPC procedures in server/api/routers/
- Follow existing authentication patterns
- Include proper error handling
- **MANDATORY**: Use Supabase MCP server for ALL database operations in tRPC procedures

### 3. **Page Creation**
- Use Server Components when possible
- Implement proper metadata for SEO
- Support internationalization with next-intl
- Handle both authenticated and guest users

## Testing & Quality

- Run `npm run build` before commits to check types
- Test RTL layout in Arabic
- Verify manual evaluation workflow
- Test offline payment subscription flow

## Key Constraints

- **Manual evaluation only** - no automatic scoring
- **Arabic RTL support required** for all UI
- **Guest access** must work for course discovery
- **Real-time updates** for evaluation status using Supabase Realtime
- **Type safety** throughout the application
- **Auto-save functionality** for all forms (especially examinations)
- **Multi-language content** storage in database
- **File upload handling** for payment proofs and course materials

## Troubleshooting & Known Issues ⚠️

### **Next.js 15 + next-intl 404 Error** 🚨 **CRITICAL GOTCHA**

**Problem**: Routes `/ar` and `/en` return 404 errors, error stack points to `src/i18n/request.ts`

**Root Cause**: Next.js 15 breaking change in how next-intl passes locale parameters:
- **Old (Next.js 14)**: `getRequestConfig(async ({locale}) => { ... })`  
- **New (Next.js 15)**: `getRequestConfig(async ({requestLocale}) => { let locale = await requestLocale; ... })`

**Quick Fix**:
```typescript
// ❌ BROKEN in Next.js 15
export default getRequestConfig(async ({locale}) => {
  // locale is always undefined
}

// ✅ CORRECT for Next.js 15  
export default getRequestConfig(async ({requestLocale}) => {
  let locale = await requestLocale;
  // locale now correctly receives 'ar' or 'en'
}
```

**Complete Solution Checklist**:
1. **Update i18n request config** (`src/i18n/request.ts`):
   - Change `{locale}` to `{requestLocale}`
   - Add `let locale = await requestLocale;`
   - Add fallback: `if (!locale) { locale = defaultLocale; }`

2. **Update Next.js config** (`next.config.ts`):
   - Change `createNextIntlPlugin()` to `createNextIntlPlugin('./src/i18n/request.ts')`

3. **Fix layout params** (`src/app/[locale]/layout.tsx`):
   - Change `const {locale} = params` to `const {locale} = await params`

4. **Clear build cache**: `rm -rf .next && npm run dev`

**Debug Strategy**:
Add debug logging in `src/i18n/request.ts`:
```typescript
console.log('🔍 i18n request config called with requestLocale:', locale);
```
If output shows `undefined`, you have the parameter naming issue.

**Related Issues to Watch**:
- Any async parameter handling in Next.js 15 (params, searchParams)
- Version mismatches between next-intl and Next.js
- Build cache corruption after version upgrades

### **General i18n Debug Process**
1. Check browser console for errors
2. Verify middleware configuration (`src/middleware.ts`)
3. Test both `/ar` and `/en` routes explicitly
4. Check message files exist (`messages/ar.json`, `messages/en.json`)
5. Clear build cache and restart dev server

## 🧠 **Critical Memory: Next.js 15 + next-intl Issues & Solutions** ⚠️

### **Known Issue Patterns & Root Causes:**

#### 1. **Async Parameters Breaking Change** 🚨 **CRITICAL**
```typescript
// ❌ WRONG (Next.js 14 style - BREAKS in Next.js 15)
export default async function Layout({ params }: { params: {locale: string} }) {
  const {locale} = params; // TypeError: locale is undefined
}

// ✅ CORRECT (Next.js 15 required pattern)
export default async function Layout({ params }: { params: Promise<{locale: string}> }) {
  const {locale} = await params; // Must await the promise
}

// ✅ Also applies to searchParams
export default async function Page({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
}
```

#### 2. **Module Resolution Errors**
```bash
# Error patterns to watch for:
⨯ [Error: Cannot find module './vendor-chunks/@formatjs.js'
⨯ SyntaxError: Unexpected end of JSON input at JSON.parse
⚠ Fast Refresh had to perform a full reload due to a runtime error
```

**Solution**: Always clear build cache when these occur:
```bash
rm -rf .next && npm run dev
```

#### 3. **Slow Compilation Times** ⏱️
- **Initial compilation**: 117+ seconds is normal for cold start
- **Route compilation**: 46+ seconds per route is normal
- **If > 120 seconds**: Restart the dev server

### **Prevention Commands & Scripts** 🛠️

#### **Essential package.json Scripts:**
```json
{
  "scripts": {
    "dev:clean": "rm -rf .next && next dev",
    "build:clean": "rm -rf .next && next build",
    "check": "npm run build && npm run lint",
    "restart": "pkill -f 'next dev' && npm run dev"
  }
}
```

#### **Development Workflow Commands:**
```bash
# Before starting work session
npm run dev:clean

# If compilation hangs (>60s for route)
Ctrl+C && npm run dev

# If getting module errors
rm -rf .next node_modules package-lock.json && npm install && npm run dev

# Before committing
npm run check
```

### **Error Monitoring Checklist** 📋

#### **Red Flag Errors (Immediate Action Required):**
1. `Cannot find module './vendor-chunks/@formatjs.js'` → Clear `.next` cache
2. `SyntaxError: Unexpected end of JSON input` → Check for JSON.parse() in localStorage code
3. `Fast Refresh had to perform a full reload` → Restart dev server
4. Route returns 500 then 200 repeatedly → Clear cache and restart

#### **Performance Thresholds:**
- **Cold start compilation**: < 3 minutes acceptable
- **Hot reload**: < 10 seconds acceptable
- **Route compilation**: < 60 seconds acceptable
- **JSON parsing errors**: 0 acceptable (indicates bug)

### **Code Patterns to ALWAYS Follow** ✅

#### **1. Async Parameter Handling:**
```typescript
// ALWAYS use this pattern in Next.js 15
export default async function AnyPageOrLayout({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  
  // Safe to use resolved values
  const { locale } = resolvedParams;
}
```

#### **2. Safe JSON Parsing:**
```typescript
// ALWAYS wrap JSON.parse with try-catch
const parseStoredData = (key: string) => {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : null;
  } catch (error) {
    console.error(`Failed to parse stored data for ${key}:`, error);
    localStorage.removeItem(key); // Clean up corrupted data
    return null;
  }
};
```

#### **3. Error Boundaries for i18n:**
```typescript
// ALWAYS wrap i18n components with error boundaries
export default function Layout({ children }) {
  return (
    <ErrorBoundary fallback={<div>Something went wrong</div>}>
      <NextIntlClientProvider messages={messages}>
        {children}
      </NextIntlClientProvider>
    </ErrorBoundary>
  );
}
```

### **Version Compatibility Matrix** 📊

#### **Current Working Stack:**
```json
{
  "next": "15.4.6",         // ✅ Current stable
  "next-intl": "^3.24.1",   // ✅ Compatible with Next.js 15
  "react": "19.0.0",        // ✅ Latest
  "typescript": "^5"        // ✅ Latest
}
```

#### **If Downgrade Needed (Emergency Only):**
```json
{
  "next": "14.2.15",        // Stable fallback
  "react": "18.3.1",        // Compatible with Next 14
  "next-intl": "^3.20.0"    // Compatible version
}
```

### **Debugging Commands Reference** 🔧

```bash
# Check what's running on ports
ss -tulpn | grep :300

# Kill all Next.js processes
pkill -f "next dev"

# Check server logs
tail -f server.log

# Test specific route
curl -v http://localhost:3000/ar/login

# Check compilation status
ls -la .next/server/app/
```

### **Emergency Recovery Procedure** 🆘

If the app completely breaks:

```bash
# Step 1: Nuclear option - clean everything
rm -rf .next node_modules package-lock.json

# Step 2: Fresh install
npm install

# Step 3: Test build
npm run build

# Step 4: If build fails, check for async/await issues in:
# - src/app/[locale]/layout.tsx
# - src/app/[locale]/page.tsx  
# - Any page using params/searchParams

# Step 5: Start clean dev server
npm run dev
```

### **When to Consider Downgrading** ⬇️

Only downgrade Next.js if:
1. Build completely fails after all fixes attempted
2. Client explicitly requests Next.js 14 for stability
3. Critical deadline and can't debug further

**Remember**: Current setup is working - these notes are preventive! 🚀

## Documentation Structure

**CLAUDE.md** (this file): Development guidance, technical patterns, core constraints
**projectOverview.md**: Comprehensive feature specifications and business requirements  
**Consider creating**:
- `docs/api.md` - API endpoint documentation
- `docs/database-schema.md` - Database design and relationships  
- `docs/user-stories.md` - Detailed user workflows and stories
- `docs/admin-workflows.md` - Admin dashboard procedures and workflows

## Documentation References
  - `docs/admin-workflows.md` - Admin dashboard procedures and workflows
  - `docs/api-endpoints.md` - API endpoint documentation and patterns
  - `docs/database-schema.md` - Database design and relationships
  - `docs/user-stories.md` - Detailed user workflows and requirements
  - `docs/component-library.md` - UI component standards and patterns

## 🌐 **INTERNATIONALIZATION (i18n) MANAGEMENT** ⚠️ **CRITICAL MEMORY**

### **MANDATORY TRANSLATION PROTOCOL** 🔴 **ALWAYS FOLLOW**

**WHENEVER creating new UI components, pages, or features:**

#### **Step 1: Create Translation Keys**
1. ✅ **ALWAYS** add translation keys to BOTH `messages/ar.json` AND `messages/en.json`
2. ✅ Follow the existing hierarchical structure (e.g., `common`, `auth`, `course`, etc.)
3. ✅ Use descriptive, semantic key names (not generic like `text1`, `text2`)
4. ✅ Group related keys under logical sections

#### **Step 2: Arabic Translation Requirements**
- ✅ **Arabic is the DEFAULT language** - prioritize Arabic translations
- ✅ Use proper Arabic text direction (RTL) considerations
- ✅ Ensure Arabic translations are culturally appropriate and professional
- ✅ Use formal Arabic (Fusha) for educational content

#### **Step 3: Message File Structure**
```json
// Example structure for new features
{
  "sectionName": {
    "subsection": {
      "keyName": "Translation text",
      "anotherKey": "Another translation"
    },
    "simpleKey": "Simple translation"
  }
}
```

#### **Step 4: Common Translation Sections**
- `common` - Shared UI elements (buttons, actions, status)
- `navigation` - Menu items, breadcrumbs, links  
- `auth` - Authentication forms and messages
- `course` - Course-related content and actions
- `dashboard` - User dashboard and analytics
- `exam/examination` - Testing and evaluation content
- `admin` - Administrative interface content
- `components` - Reusable component messages

#### **Step 5: Validation Checklist**
- [ ] Both Arabic and English translations added
- [ ] Keys follow semantic naming convention
- [ ] Arabic text supports RTL layout
- [ ] Translations match the UI context
- [ ] No hardcoded strings in components

### **🚨 CRITICAL ERROR PREVENTION**
**The recent issue:** Arabic translations were missing 540+ keys, causing app errors whenever Arabic strings were referenced but not found.

**Prevention strategy:**
1. ✅ **ALWAYS** check both message files when creating new features
2. ✅ **NEVER** commit code with hardcoded strings 
3. ✅ **TEST** the app in both Arabic and English before finishing
4. ✅ **USE** translation functions: `t('section.key')` in components

### **Translation Function Usage**
```typescript
// ✅ CORRECT - Using translation keys
import { useTranslations } from 'next-intl';

const Component = () => {
  const t = useTranslations('course');
  return <button>{t('enrollNow')}</button>;
};

// ❌ WRONG - Hardcoded strings
const Component = () => {
  return <button>Enroll Now</button>;
};
```

### **Recent Fix Applied**
- ✅ **COMPLETED**: Added 540+ missing Arabic translation keys across 17 major sections
- ✅ **COMPLETED**: Arabic messages file now matches English file structure
- ✅ **COMPLETED**: All current app functionality now has Arabic support

**File Status:**
- `messages/ar.json`: ✅ **COMPLETE** (680+ keys)
- `messages/en.json`: ✅ **COMPLETE** (680+ keys)

## 🔄 **MANDATORY DEVELOPMENT TRACKING PROTOCOL** ⚠️ **CRITICAL**

**ALWAYS EXECUTE AFTER COMPLETING ANY TASK:**

### **Step 1: Update @development-tasks.md**
1. ✅ Change task status from `🔴` to `🟢` 
2. ✅ Update completion counters (X/96 tasks completed)
3. ✅ Add completed tasks to "Recent Completions" section
4. ✅ Update "Next Priority Tasks" section

### **Step 2: Update @development-plan.md**  
1. ✅ Mark corresponding phase items as `[x] completed`
2. ✅ Update phase completion percentages
3. ✅ Update "Current Progress Summary" section
4. ✅ Update "Next Priority Tasks" with remaining items
5. ✅ Update overall project progress percentage

### **Step 3: Verification Checklist**
- [ ] Both files reflect actual completed work
- [ ] Progress percentages are accurate
- [ ] Next priority tasks are current
- [ ] Timeline remains realistic

### **🚨 AUTOMATED UPDATE TRIGGER**
**IMMEDIATELY** after using TodoWrite to mark any task as "completed", use Edit tool to update BOTH files:
- `@development-plan.md` 
- `@development-tasks.md`

**WHY THIS IS CRITICAL:** 
- Prevents loss of development progress tracking
- Maintains accurate project status for stakeholders  
- Ensures proper milestone and deliverable tracking
- Required for team coordination and planning