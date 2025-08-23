# Admin Workflows Documentation

This document details step-by-step workflows for all administrative processes in the educational platform.

## 🔄 Workflow Overview

### Core Admin Responsibilities
1. **Course Management**: Course creation, approval, organization assignment
2. **Manual Evaluation**: Examination evaluation and certificate generation  
3. **Subscription Management**: Payment approval and access control
4. **User Management**: Account verification and role management
5. **Content Control**: Landing page, categories, and review moderation
6. **Analytics & Reporting**: Platform performance and business metrics

---

## 📚 Course Management Workflows

### 1. Course Creation & Setup

```mermaid
graph TD
    A[Admin Creates Course] --> B[Fill Basic Information]
    B --> C[Set Organization Assignment]
    C --> D[Configure Subscription Model]
    D --> E[Create Modules & Lessons]
    E --> F[Upload Content & Media]
    F --> G[Set Visibility Settings]
    G --> H[Course Review & Approval]
    H --> I[Publish Course]
```

**Step-by-step Process:**

1. **Initial Course Creation**
   - Navigate to Admin Dashboard → Course Management → Create Course
   - Fill required fields:
     - Title (Arabic & translations)
     - Description (Arabic & translations)
     - Category selection
     - Instructor information
   - Upload course thumbnail
   - Set estimated duration and difficulty level

2. **Organization Assignment**
   - Select organization from dropdown
   - Verify organization branding will appear correctly
   - Confirm contact information for student inquiries
   - Set organization-specific course settings

3. **Subscription Configuration**
   - Choose subscription type: FREE, PAID, OFFLINE_PAYMENT
   - For PAID courses: Set price and currency (default: SAR)
   - Configure access duration (lifetime vs. time-limited)
   - Set enrollment prerequisites if any

4. **Content Structure Setup**
   - Create modules (course chapters)
   - Add lessons within each module
   - Set lesson order and preview status
   - Upload video content to Supabase Storage
   - Add downloadable materials and attachments

5. **Visibility & Approval**
   - Set course visibility: Private, Public, Featured
   - Configure public catalog appearance
   - Review all content for quality assurance
   - Submit for final approval if needed
   - Publish course to make it live

**Quality Checklist:**
- [ ] All content properly translated
- [ ] Videos properly uploaded and playable
- [ ] Course structure logical and well-organized
- [ ] Preview lessons selected for guest users
- [ ] Organization information accurate
- [ ] Pricing and subscription settings correct

### 2. Course Approval Workflow

```mermaid
graph TD
    A[Course Submitted] --> B{Quality Review}
    B -->|Pass| C[Approve Course]
    B -->|Fail| D[Reject with Notes]
    C --> E[Course Goes Live]
    D --> F[Creator Receives Feedback]
    F --> G[Revisions Made]
    G --> B
```

**Approval Process:**

1. **Review Queue Management**
   - Access pending courses in Admin Dashboard
   - Sort by submission date and priority
   - Assign courses to review team members

2. **Quality Assessment**
   - Content accuracy and completeness
   - Multi-language translation quality
   - Media quality (videos, images, documents)
   - Course structure and learning progression
   - Organization assignment accuracy

3. **Decision & Communication**
   - **Approve**: Course immediately goes live
   - **Reject**: Detailed feedback provided to course creator
   - **Request Changes**: Specific improvement suggestions

4. **Post-Approval Actions**
   - Course appears in public catalog (if public)
   - Organization branding applied
   - SEO metadata generated
   - Analytics tracking enabled

---

## 📝 Manual Evaluation Workflows

### 1. Examination Creation

```mermaid
graph TD
    A[Create Examination] --> B[Set Exam Parameters]
    B --> C[Create Question Bank]
    C --> D[Configure Questions]
    D --> E[Set Evaluation Rubrics]
    E --> F[Test & Review]
    F --> G[Publish Examination]
```

**Examination Setup Process:**

1. **Basic Configuration**
   - Navigate to Course → Examinations → Create New
   - Set examination title and descriptions (multi-language)
   - Configure time limits and passing score
   - Set maximum attempts allowed
   - Define availability window

2. **Question Creation**
   - Add questions by type:
     - **Multiple Choice**: Options with partial credit settings
     - **True/False**: With explanation requirements
     - **Essay**: Rich text with evaluation rubrics
     - **Short Answer**: Keyword-based scoring criteria
   - Set point values for each question
   - Create evaluation guidelines for each question
   - Define expected keywords for automated assistance

3. **Quality Assurance**
   - Preview examination from student perspective
   - Test all question types and navigation
   - Verify time limits and auto-save functionality
   - Review evaluation rubrics for clarity
   - Ensure multi-language support works correctly

### 2. Manual Evaluation Process

```mermaid
graph TD
    A[Student Submits] --> B[Enters Evaluation Queue]
    B --> C[Admin Assigns Evaluator]
    C --> D[Evaluator Reviews Submission]
    D --> E[Question-by-Question Evaluation]
    E --> F[Overall Feedback & Scoring]
    F --> G{Pass/Fail Decision}
    G -->|Pass| H[Generate Certificate]
    G -->|Fail| I[Provide Improvement Plan]
    H --> J[Notify Student]
    I --> J
```

**Step-by-step Evaluation:**

1. **Queue Management**
   - Access Evaluation Dashboard
   - View submissions by priority:
     - High priority: Deadline-sensitive exams
     - Medium priority: Standard submissions
     - Low priority: Practice assessments
   - Assign evaluations based on evaluator expertise and workload

2. **Individual Evaluation Process**
   - Open submission in evaluation interface
   - Review student information and exam context
   - Evaluate each question individually:
     - **Multiple Choice**: Verify answers, award partial credit
     - **True/False**: Check reasoning and explanations
     - **Essay**: Apply rubric systematically, provide detailed feedback
     - **Short Answer**: Check for keywords and conceptual understanding

3. **Scoring & Feedback**
   - Calculate total points and percentage
   - Write overall performance feedback
   - Provide specific improvement suggestions
   - Highlight strengths and areas for development
   - Set resubmission permissions if applicable

4. **Quality Assurance**
   - Peer review for borderline cases
   - Consistency checks across evaluators
   - Feedback quality review
   - Appeal process for student disputes

### 3. Certificate Generation

**Automatic Certificate Generation:**
1. System detects passing evaluation
2. Generates certificate with:
   - Student name and course information
   - Organization branding
   - Unique verification code and QR code
   - Multi-language support
3. PDF generated and stored in Supabase Storage
4. Student receives notification with download link
5. Certificate added to student's profile

---

## 💳 Subscription Management Workflows

### 1. Offline Payment Approval

```mermaid
graph TD
    A[Student Submits Request] --> B[Upload Payment Proof]
    B --> C[Admin Review Queue]
    C --> D[Verify Payment Evidence]
    D --> E{Payment Valid?}
    E -->|Yes| F[Approve Subscription]
    E -->|No| G[Reject with Reason]
    F --> H[Grant Course Access]
    G --> I[Student Resubmission Option]
    H --> J[Send Confirmation]
    I --> B
```

**Offline Payment Processing:**

1. **Review Pending Requests**
   - Access Subscription Management → Pending Approvals
   - Filter by payment method and date
   - Prioritize based on submission date and course start dates

2. **Payment Verification**
   - Download and review payment proof documents
   - Verify payment amounts match course pricing
   - Check payment dates against submission dates
   - Validate bank transfer details or receipt authenticity
   - Cross-reference with accounting records

3. **Decision Process**
   - **Approve**: 
     - Update subscription status to APPROVED
     - Grant immediate course access
     - Generate payment confirmation receipt
     - Send welcome email to student
   
   - **Reject**:
     - Document rejection reason clearly
     - Provide specific feedback for resubmission
     - Allow student to upload corrected documentation
     - Set resubmission deadline

4. **Post-Approval Actions**
   - Update financial records
   - Add student to course communication lists
   - Enable examination access
   - Track subscription expiration dates

### 2. Stripe Payment Monitoring

**Automated Webhook Processing:**
1. Monitor Stripe webhook events
2. Handle payment status changes
3. Automatic subscription activation for successful payments
4. Failed payment retry logic and customer notification
5. Refund processing and access revocation

---

## 👥 User Management Workflows

### 1. User Verification Process

```mermaid
graph TD
    A[New User Registration] --> B[Email Verification]
    B --> C[Profile Review]
    C --> D{Verification Required?}
    D -->|Yes| E[Manual Verification]
    D -->|No| F[Auto-Approve]
    E --> G[Admin Review]
    G --> H{Approve User?}
    H -->|Yes| I[Verify Account]
    H -->|No| J[Request More Info]
    F --> K[Account Active]
    I --> K
    J --> L[User Provides Info]
    L --> G
```

**User Verification Steps:**

1. **Automated Processing**
   - Email verification required for all users
   - Basic profile validation
   - Spam and duplicate account detection
   - Automatic approval for standard cases

2. **Manual Review Triggers**
   - Suspicious profile information
   - Corporate or institutional email addresses
   - Bulk registration patterns
   - Payment disputes or refund requests

3. **Verification Process**
   - Review user profile completeness
   - Verify contact information
   - Check for policy compliance
   - Approve or request additional information

### 2. Role Management

**Role Assignment Process:**
1. **USER** (default): Standard course access
2. **ORGANIZATION_ADMIN**: Limited admin for specific organization
3. **ADMIN**: Full platform administration access

**Role Change Workflow:**
1. Review role change request
2. Verify user qualifications and authorization
3. Update user role in database
4. Send notification of role change
5. Provide role-specific onboarding materials

---

## 📊 Content Management Workflows

### 1. Landing Page Management

**Content Update Process:**
1. **Hero Section Updates**
   - Update hero title/subtitle with multi-language support
   - Change hero images and call-to-action buttons
   - A/B test different messaging approaches

2. **Featured Courses Selection**
   - Analyze course performance metrics
   - Select high-quality, popular courses
   - Balance between free and paid offerings
   - Update featured course order based on conversion rates

3. **Testimonial Management**
   - Collect and verify student testimonials
   - Rotate testimonials for variety
   - Ensure testimonials represent diverse student base
   - Include instructor and organization testimonials

### 2. Category Management

**Category Organization:**
1. Create logical category hierarchy
2. Assign appropriate icons and colors
3. Set display order based on popularity
4. Monitor category usage and adjust as needed
5. Maintain category translations

### 3. Review Moderation

```mermaid
graph TD
    A[Review Submitted] --> B[Automated Screening]
    B --> C{Spam/Inappropriate?}
    C -->|Yes| D[Auto-Reject]
    C -->|No| E[Manual Review Queue]
    E --> F[Admin Reviews Content]
    F --> G{Approve Review?}
    G -->|Yes| H[Publish Review]
    G -->|No| I[Reject with Reason]
    D --> J[Notify User]
    H --> K[Update Course Rating]
    I --> J
```

**Review Moderation Process:**

1. **Automated Screening**
   - Spam detection algorithms
   - Inappropriate content filtering
   - Duplicate review detection
   - Language and sentiment analysis

2. **Manual Review**
   - Content quality assessment
   - Relevance to course content
   - Constructive feedback verification
   - Rating consistency check

3. **Moderation Actions**
   - Approve: Review goes live and affects course rating
   - Reject: Review hidden with explanation to author
   - Flag: Mark for further investigation
   - Edit: Minor corrections with author notification

---

## 📈 Analytics & Reporting Workflows

### 1. Daily Operations Monitoring

**Daily Admin Checklist:**
- [ ] Review evaluation queue (target: <24h evaluation time)
- [ ] Process pending subscription approvals
- [ ] Check platform performance metrics
- [ ] Review user support tickets
- [ ] Monitor course approval queue
- [ ] Check payment processing status
- [ ] Review security alerts and logs

### 2. Weekly Reporting

**Weekly Analytics Review:**
1. **Performance Metrics**
   - User engagement and growth
   - Course completion rates
   - Revenue and subscription trends
   - Platform performance and uptime

2. **Quality Metrics**
   - Evaluation consistency scores
   - Course approval times
   - User satisfaction ratings
   - Content quality assessments

3. **Business Intelligence**
   - Top-performing courses and categories
   - User behavior patterns
   - Conversion funnel analysis
   - Revenue optimization opportunities

### 3. Monthly Strategic Review

**Monthly Business Review:**
1. Platform growth and user acquisition
2. Revenue performance against targets
3. Course portfolio analysis
4. Evaluator performance and training needs
5. Technology infrastructure scaling
6. Competitive analysis and market positioning

---

## 🚨 Emergency Workflows

### 1. System Maintenance

**Planned Maintenance:**
1. Schedule during low-usage hours
2. Notify users 48 hours in advance
3. Enable maintenance mode
4. Perform updates and testing
5. Monitor system recovery
6. Notify users of completion

### 2. Security Incident Response

**Incident Response Process:**
1. Immediate threat assessment
2. System isolation if necessary
3. User notification and guidance
4. Investigation and resolution
5. Post-incident review and improvements
6. Documentation and reporting

### 3. Data Recovery

**Backup and Recovery:**
1. Regular automated backups
2. Disaster recovery testing
3. Recovery time objectives (RTO: 2 hours)
4. Recovery point objectives (RPO: 15 minutes)
5. Communication plan during recovery

---

## 🔧 Tools & Resources

### Admin Dashboard Access
- **URL**: `/admin/dashboard`
- **Required Role**: ADMIN
- **Key Sections**: Analytics, Course Management, User Management, Evaluation Queue

### Essential Admin Tools
1. **Course Management**: Creation, editing, approval workflows
2. **Evaluation Dashboard**: Queue management, scoring, feedback
3. **User Management**: Verification, roles, support
4. **Analytics**: Performance metrics, business intelligence
5. **Content Management**: Landing page, categories, reviews
6. **System Settings**: Configuration, maintenance, security

### Performance Standards
- **Evaluation SLA**: 24-48 hours
- **Subscription Approval**: 1-3 business days
- **Course Approval**: 3-5 business days
- **User Support Response**: 2-4 hours
- **System Uptime**: 99.9%

This workflow documentation ensures consistent, high-quality administrative processes that support the platform's educational mission while maintaining operational efficiency.