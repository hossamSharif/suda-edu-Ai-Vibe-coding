import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

// Base interface for email data
interface BaseEmailData {
  userEmail: string;
  userName?: string;
  userId: string;
}

// Welcome email data
interface WelcomeEmailData extends BaseEmailData {
  language: 'ar' | 'en' | 'es' | 'fr';
}

// Evaluation status email data
interface EvaluationEmailData extends BaseEmailData {
  submissionId: string;
  examTitle: string;
  courseName: string;
  status: 'SUBMITTED' | 'UNDER_EVALUATION' | 'EVALUATION_COMPLETE';
  score?: number;
  totalPoints?: number;
  feedback?: string;
  passed?: boolean;
}

// Certificate email data
interface CertificateEmailData extends BaseEmailData {
  certificateId: string;
  courseName: string;
  organizationName: string;
  certificateUrl: string;
  verificationCode: string;
}

// Course enrollment reminder data
interface EnrollmentReminderData extends BaseEmailData {
  courseTitle: string;
  courseId: string;
  daysInCart: number;
}

// Password reset data
interface PasswordResetData extends BaseEmailData {
  resetToken: string;
  resetUrl: string;
}

// Email verification data
interface EmailVerificationData extends BaseEmailData {
  verificationToken: string;
  verificationUrl: string;
}

// Subscription status email data
interface SubscriptionStatusData extends BaseEmailData {
  subscriptionId: string;
  courseName: string;
  status: 'APPROVED' | 'REJECTED' | 'UNDER_REVIEW' | 'EXPIRED';
  paymentMethod?: string;
  adminNotes?: string;
  courseUrl?: string;
}

// Course reminder email data
interface CourseReminderData extends BaseEmailData {
  courseName: string;
  courseId: string;
  reminderType: 'DEADLINE' | 'NEW_LESSON' | 'PROGRESS_REMINDER';
  dueDate?: string;
  currentProgress?: number;
}

// Course announcement email data
interface CourseAnnouncementData extends BaseEmailData {
  courseName: string;
  courseId: string;
  organizationName: string;
  announcementTitle: string;
  announcementContent: string;
  courseUrl: string;
}

// Exam reminder email data
interface ExamReminderData extends BaseEmailData {
  examTitle: string;
  courseName: string;
  examDate: string;
  timeRemaining: string;
  examUrl: string;
}

/**
 * Main email service class for sending all types of notifications
 */
class EmailService {
  private resend: Resend;

  constructor() {
    this.resend = new Resend(process.env.RESEND_API_KEY);
  }

  private getFromEmail(): string {
    return process.env.RESEND_FROM_EMAIL || 'noreply@yourdomain.com';
  }

  private shouldSkipEmail(): boolean {
    if (!process.env.RESEND_API_KEY) {
      console.warn('Resend API key not configured, skipping email notification');
      return true;
    }
    return false;
  }

  /**
   * Send welcome email to new users
   */
  async sendWelcomeEmail(data: WelcomeEmailData) {
    if (this.shouldSkipEmail()) return;

    try {
      const { data: emailData, error } = await this.resend.emails.send({
        from: this.getFromEmail(),
        to: [data.userEmail],
        subject: data.language === 'ar' ? 'مرحباً بك في منصتنا التعليمية!' : 'Welcome to our Educational Platform!',
        html: this.generateWelcomeEmailHTML(data),
      });

      if (error) {
        console.error('Error sending welcome email:', error);
        throw error;
      }

      console.log('Welcome email sent successfully:', emailData?.id);
      return emailData;

    } catch (error) {
      console.error('Failed to send welcome email:', error);
      throw error;
    }
  }

  /**
   * Send evaluation status update emails
   */
  async sendEvaluationStatusEmail(data: EvaluationEmailData) {
    if (this.shouldSkipEmail()) return;

    let subject: string;
    let html: string;

    switch (data.status) {
      case 'SUBMITTED':
        subject = 'تم استلام إجاباتك - Examination Submitted';
        html = this.generateExamSubmittedEmailHTML(data);
        break;
      case 'UNDER_EVALUATION':
        subject = 'جاري تقييم إجاباتك - Under Evaluation';
        html = this.generateUnderEvaluationEmailHTML(data);
        break;
      case 'EVALUATION_COMPLETE':
        subject = data.passed ? 'تهانينا! نجحت في الامتحان - Congratulations! You Passed' : 'نتائج الامتحان - Examination Results';
        html = this.generateEvaluationCompleteEmailHTML(data);
        break;
      default:
        throw new Error(`Unknown evaluation status: ${data.status}`);
    }

    try {
      const { data: emailData, error } = await this.resend.emails.send({
        from: this.getFromEmail(),
        to: [data.userEmail],
        subject,
        html,
      });

      if (error) {
        console.error('Error sending evaluation status email:', error);
        throw error;
      }

      console.log('Evaluation status email sent successfully:', emailData?.id);
      return emailData;

    } catch (error) {
      console.error('Failed to send evaluation status email:', error);
      throw error;
    }
  }

  /**
   * Send certificate generated email
   */
  async sendCertificateGeneratedEmail(data: CertificateEmailData) {
    if (this.shouldSkipEmail()) return;

    try {
      const { data: emailData, error } = await this.resend.emails.send({
        from: this.getFromEmail(),
        to: [data.userEmail],
        subject: 'تم إصدار شهادتك! - Your Certificate is Ready!',
        html: this.generateCertificateEmailHTML(data),
      });

      if (error) {
        console.error('Error sending certificate email:', error);
        throw error;
      }

      console.log('Certificate email sent successfully:', emailData?.id);
      return emailData;

    } catch (error) {
      console.error('Failed to send certificate email:', error);
      throw error;
    }
  }

  /**
   * Send course enrollment reminder
   */
  async sendEnrollmentReminder(data: EnrollmentReminderData) {
    if (this.shouldSkipEmail()) return;

    try {
      const { data: emailData, error } = await this.resend.emails.send({
        from: this.getFromEmail(),
        to: [data.userEmail],
        subject: 'لا تفوت الفرصة! أكمل التسجيل - Complete Your Enrollment!',
        html: this.generateEnrollmentReminderHTML(data),
      });

      if (error) {
        console.error('Error sending enrollment reminder:', error);
        throw error;
      }

      console.log('Enrollment reminder sent successfully:', emailData?.id);
      return emailData;

    } catch (error) {
      console.error('Failed to send enrollment reminder:', error);
      throw error;
    }
  }

  /**
   * Send password reset email
   */
  async sendPasswordResetEmail(data: PasswordResetData) {
    if (this.shouldSkipEmail()) return;

    try {
      const { data: emailData, error } = await this.resend.emails.send({
        from: this.getFromEmail(),
        to: [data.userEmail],
        subject: 'إعادة تعيين كلمة المرور - Password Reset Request',
        html: this.generatePasswordResetEmailHTML(data),
      });

      if (error) {
        console.error('Error sending password reset email:', error);
        throw error;
      }

      console.log('Password reset email sent successfully:', emailData?.id);
      return emailData;

    } catch (error) {
      console.error('Failed to send password reset email:', error);
      throw error;
    }
  }

  /**
   * Send email verification
   */
  async sendEmailVerificationEmail(data: EmailVerificationData) {
    if (this.shouldSkipEmail()) return;

    try {
      const { data: emailData, error } = await this.resend.emails.send({
        from: this.getFromEmail(),
        to: [data.userEmail],
        subject: 'تأكيد البريد الإلكتروني - Email Verification',
        html: this.generateEmailVerificationHTML(data),
      });

      if (error) {
        console.error('Error sending email verification:', error);
        throw error;
      }

      console.log('Email verification sent successfully:', emailData?.id);
      return emailData;

    } catch (error) {
      console.error('Failed to send email verification:', error);
      throw error;
    }
  }

  // Email template generators
  private generateWelcomeEmailHTML(data: WelcomeEmailData): string {
    const isArabic = data.language === 'ar';
    return `
<!DOCTYPE html>
<html dir="${isArabic ? 'rtl' : 'ltr'}" lang="${data.language}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${isArabic ? 'مرحباً بك' : 'Welcome'}</title>
  ${this.getEmailStyles()}
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="welcome-icon">👋</div>
      <h1>${isArabic ? 'مرحباً بك في منصتنا التعليمية!' : 'Welcome to our Educational Platform!'}</h1>
    </div>
    
    <div class="content">
      <h2>${isArabic ? `مرحباً ${data.userName || 'عزيزي الطالب'}،` : `Hello ${data.userName || 'Dear Student'},`}</h2>
      <p>
        ${isArabic 
          ? 'نرحب بك في منصتنا التعليمية المتميزة! نحن سعداء لانضمامك إلينا في رحلة التعلم والنمو.' 
          : 'Welcome to our distinguished educational platform! We are happy to have you join us on this journey of learning and growth.'
        }
      </p>
      
      <div class="features">
        <h3>${isArabic ? 'ما يمكنك فعله الآن:' : 'What you can do now:'}</h3>
        <ul>
          <li>${isArabic ? 'استكشف الدورات التعليمية المتاحة' : 'Explore available courses'}</li>
          <li>${isArabic ? 'اشترك في الدورات المجانية فوراً' : 'Subscribe to free courses instantly'}</li>
          <li>${isArabic ? 'تابع تقدمك في لوحة التحكم الشخصية' : 'Track your progress in the personal dashboard'}</li>
          <li>${isArabic ? 'احصل على شهادات معتمدة بعد إتمام الامتحانات' : 'Get certified after completing examinations'}</li>
        </ul>
      </div>
      
      <div style="text-align: center;">
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/courses" class="button">
          ${isArabic ? 'استكشف الدورات' : 'Explore Courses'}
        </a>
      </div>
      
      <p>
        ${isArabic 
          ? 'إذا كان لديك أي استفسار، لا تتردد في التواصل معنا.' 
          : 'If you have any questions, don\'t hesitate to contact us.'
        }
      </p>
    </div>
    
    ${this.getEmailFooter(isArabic)}
  </div>
</body>
</html>`;
  }

  private generateExamSubmittedEmailHTML(data: EvaluationEmailData): string {
    return `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>تم استلام إجاباتك</title>
  ${this.getEmailStyles()}
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="success-icon">📝</div>
      <h1>تم استلام إجاباتك بنجاح!</h1>
      <p>Examination Submitted Successfully!</p>
    </div>
    
    <div class="content">
      <h2>مرحباً ${data.userName || 'عزيزي الطالب'},</h2>
      <p>تم استلام إجاباتك لامتحان "${data.examTitle}" في دورة "${data.courseName}" بنجاح.</p>
      <p>Your answers for the examination "${data.examTitle}" in course "${data.courseName}" have been successfully received.</p>
      
      <div class="details">
        <h3>تفاصيل الامتحان - Examination Details</h3>
        <p><strong>الامتحان - Examination:</strong> ${data.examTitle}</p>
        <p><strong>الدورة - Course:</strong> ${data.courseName}</p>
        <p><strong>رقم المحاولة - Submission ID:</strong> ${data.submissionId}</p>
        <p><strong>تاريخ التسليم - Submission Date:</strong> ${new Date().toLocaleDateString('ar-SA')}</p>
      </div>
      
      <div class="info-box">
        <p><strong>الخطوات التالية:</strong></p>
        <p>سيتم تقييم إجاباتك من قِبل المدربين المتخصصين وستحصل على النتائج قريباً.</p>
        <br>
        <p><strong>Next Steps:</strong></p>
        <p>Your answers will be evaluated by specialized instructors and you will receive results soon.</p>
      </div>
      
      <div style="text-align: center;">
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/examinations" class="button">
          متابعة النتائج - Track Results
        </a>
      </div>
    </div>
    
    ${this.getEmailFooter(true)}
  </div>
</body>
</html>`;
  }

  private generateUnderEvaluationEmailHTML(data: EvaluationEmailData): string {
    return `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>جاري تقييم إجاباتك</title>
  ${this.getEmailStyles()}
</head>
<body>
  <div class="container">
    <div class="header" style="background: linear-gradient(135deg, #f59e0b, #d97706);">
      <div class="evaluation-icon">⏳</div>
      <h1>جاري تقييم إجاباتك</h1>
      <p>Under Evaluation</p>
    </div>
    
    <div class="content">
      <h2>مرحباً ${data.userName || 'عزيزي الطالب'},</h2>
      <p>بدأ المدربون المتخصصون في تقييم إجاباتك لامتحان "${data.examTitle}".</p>
      <p>Specialized instructors have started evaluating your answers for the "${data.examTitle}" examination.</p>
      
      <div class="details">
        <h3>تفاصيل التقييم - Evaluation Details</h3>
        <p><strong>الامتحان - Examination:</strong> ${data.examTitle}</p>
        <p><strong>الدورة - Course:</strong> ${data.courseName}</p>
        <p><strong>رقم المحاولة - Submission ID:</strong> ${data.submissionId}</p>
        <p><strong>الحالة - Status:</strong> قيد التقييم - Under Evaluation</p>
      </div>
      
      <div class="info-box">
        <p><strong>وقت التقييم المتوقع:</strong> 24-48 ساعة</p>
        <p><strong>Expected Evaluation Time:</strong> 24-48 hours</p>
        <br>
        <p>سيتم إرسال إشعار فوري عند اكتمال التقييم.</p>
        <p>You will receive an immediate notification when evaluation is complete.</p>
      </div>
      
      <div style="text-align: center;">
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/examinations" class="button">
          متابعة الحالة - Check Status
        </a>
      </div>
    </div>
    
    ${this.getEmailFooter(true)}
  </div>
</body>
</html>`;
  }

  private generateEvaluationCompleteEmailHTML(data: EvaluationEmailData): string {
    const passed = data.passed;
    const headerColor = passed ? '#059669, #047857' : '#dc2626, #b91c1c';
    const icon = passed ? '🎉' : '📚';
    
    return `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>نتائج الامتحان</title>
  ${this.getEmailStyles()}
</head>
<body>
  <div class="container">
    <div class="header" style="background: linear-gradient(135deg, ${headerColor});">
      <div class="result-icon">${icon}</div>
      <h1>${passed ? 'تهانينا! نجحت في الامتحان!' : 'تم إتمام التقييم'}</h1>
      <p>${passed ? 'Congratulations! You Passed!' : 'Evaluation Complete'}</p>
    </div>
    
    <div class="content">
      <h2>مرحباً ${data.userName || 'عزيزي الطالب'},</h2>
      <p>تم إتمام تقييم إجاباتك لامتحان "${data.examTitle}" في دورة "${data.courseName}".</p>
      <p>Your answers for the "${data.examTitle}" examination in course "${data.courseName}" have been evaluated.</p>
      
      <div class="details">
        <h3>نتائج التقييم - Evaluation Results</h3>
        <p><strong>الامتحان - Examination:</strong> ${data.examTitle}</p>
        <p><strong>الدورة - Course:</strong> ${data.courseName}</p>
        <p><strong>رقم المحاولة - Submission ID:</strong> ${data.submissionId}</p>
        ${data.score && data.totalPoints ? `
          <div class="score-display">
            <strong>النتيجة - Score:</strong> ${data.score}/${data.totalPoints} (${Math.round((data.score / data.totalPoints) * 100)}%)
          </div>
        ` : ''}
        <p><strong>النتيجة النهائية - Final Result:</strong> 
          <span style="color: ${passed ? '#059669' : '#dc2626'}; font-weight: bold;">
            ${passed ? 'نجح - Passed' : 'لم ينجح - Did not pass'}
          </span>
        </p>
      </div>
      
      ${data.feedback ? `
      <div class="feedback-box">
        <h3>ملاحظات المدرب - Instructor Feedback</h3>
        <p>${data.feedback}</p>
      </div>
      ` : ''}
      
      <div class="info-box">
        ${passed ? `
          <p><strong>مبروك!</strong> لقد نجحت في الامتحان وستحصل على الشهادة قريباً.</p>
          <p><strong>Congratulations!</strong> You passed the examination and will receive your certificate soon.</p>
        ` : `
          <p>يمكنك المحاولة مرة أخرى لتحسين نتيجتك.</p>
          <p>You can try again to improve your score.</p>
        `}
      </div>
      
      <div style="text-align: center;">
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/examinations" class="button">
          ${passed ? 'عرض النتائج والشهادة' : 'عرض النتائج'} - View Results
        </a>
      </div>
    </div>
    
    ${this.getEmailFooter(true)}
  </div>
</body>
</html>`;
  }

  private generateCertificateEmailHTML(data: CertificateEmailData): string {
    return `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>تم إصدار شهادتك</title>
  ${this.getEmailStyles()}
</head>
<body>
  <div class="container">
    <div class="header" style="background: linear-gradient(135deg, #7c3aed, #6d28d9);">
      <div class="certificate-icon">🏆</div>
      <h1>تم إصدار شهادتك!</h1>
      <p>Your Certificate is Ready!</p>
    </div>
    
    <div class="content">
      <h2>مرحباً ${data.userName || 'عزيزي الطالب'},</h2>
      <p>تهانينا! تم إصدار شهادتك الرسمية لإتمام دورة "${data.courseName}" من ${data.organizationName}.</p>
      <p>Congratulations! Your official certificate for completing "${data.courseName}" from ${data.organizationName} has been issued.</p>
      
      <div class="details">
        <h3>تفاصيل الشهادة - Certificate Details</h3>
        <p><strong>الدورة - Course:</strong> ${data.courseName}</p>
        <p><strong>المؤسسة - Organization:</strong> ${data.organizationName}</p>
        <p><strong>رقم الشهادة - Certificate ID:</strong> ${data.certificateId}</p>
        <p><strong>رمز التحقق - Verification Code:</strong> ${data.verificationCode}</p>
        <p><strong>تاريخ الإصدار - Issue Date:</strong> ${new Date().toLocaleDateString('ar-SA')}</p>
      </div>
      
      <div class="certificate-actions">
        <div style="text-align: center; margin: 30px 0;">
          <a href="${data.certificateUrl}" class="button" style="background: #7c3aed; margin: 10px;">
            تحميل الشهادة PDF - Download Certificate
          </a>
          <br>
          <a href="${process.env.NEXT_PUBLIC_APP_URL}/verify-certificate?code=${data.verificationCode}" class="button" style="background: #059669; margin: 10px;">
            تحقق من صحة الشهادة - Verify Certificate
          </a>
        </div>
      </div>
      
      <div class="info-box">
        <h4>مشاركة إنجازك:</h4>
        <p>يمكنك مشاركة شهادتك على وسائل التواصل الاجتماعي أو إضافتها لملفك المهني على LinkedIn.</p>
        <br>
        <h4>Share Your Achievement:</h4>
        <p>You can share your certificate on social media or add it to your professional profile on LinkedIn.</p>
      </div>
    </div>
    
    ${this.getEmailFooter(true)}
  </div>
</body>
</html>`;
  }

  private generateEnrollmentReminderHTML(data: EnrollmentReminderData): string {
    const urgency = data.daysInCart >= 7 ? 'high' : 'medium';
    return `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>أكمل التسجيل</title>
  ${this.getEmailStyles()}
</head>
<body>
  <div class="container">
    <div class="header" style="background: linear-gradient(135deg, #f59e0b, #d97706);">
      <div class="reminder-icon">⏰</div>
      <h1>لا تفوت الفرصة!</h1>
      <p>Don't Miss Out!</p>
    </div>
    
    <div class="content">
      <h2>مرحباً ${data.userName || 'عزيزي الطالب'},</h2>
      <p>لاحظنا أنك مهتم بدورة "${data.courseTitle}" ولكن لم تكمل التسجيل بعد.</p>
      <p>We noticed you're interested in the "${data.courseTitle}" course but haven't completed enrollment yet.</p>
      
      <div class="reminder-box">
        <p><strong>الدورة في انتظارك منذ ${data.daysInCart} أيام!</strong></p>
        <p><strong>The course has been waiting for you for ${data.daysInCart} days!</strong></p>
      </div>
      
      <div class="benefits">
        <h3>لماذا يجب أن تكمل التسجيل الآن:</h3>
        <ul>
          <li>ابدأ رحلة التعلم فوراً</li>
          <li>احصل على شهادة معتمدة</li>
          <li>تعلم من خبراء متخصصين</li>
          <li>انضم لمجتمع الطلاب</li>
        </ul>
      </div>
      
      <div style="text-align: center;">
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/courses/${data.courseId}" class="button">
          إكمال التسجيل - Complete Enrollment
        </a>
      </div>
      
      <p style="color: #64748b; font-size: 14px; margin-top: 30px;">
        إذا لم تعد مهتماً، يمكنك تجاهل هذا الإيميل.
        <br>
        If you're no longer interested, you can ignore this email.
      </p>
    </div>
    
    ${this.getEmailFooter(true)}
  </div>
</body>
</html>`;
  }

  private generatePasswordResetEmailHTML(data: PasswordResetData): string {
    return `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>إعادة تعيين كلمة المرور</title>
  ${this.getEmailStyles()}
</head>
<body>
  <div class="container">
    <div class="header" style="background: linear-gradient(135deg, #3b82f6, #1d4ed8);">
      <div class="security-icon">🔐</div>
      <h1>إعادة تعيين كلمة المرور</h1>
      <p>Password Reset Request</p>
    </div>
    
    <div class="content">
      <h2>مرحباً ${data.userName || 'عزيزي المستخدم'},</h2>
      <p>تلقينا طلباً لإعادة تعيين كلمة المرور لحسابك.</p>
      <p>We received a request to reset the password for your account.</p>
      
      <div class="security-notice">
        <p><strong>إذا لم تطلب هذا، يرجى تجاهل هذا الإيميل.</strong></p>
        <p><strong>If you didn't request this, please ignore this email.</strong></p>
      </div>
      
      <div style="text-align: center; margin: 30px 0;">
        <a href="${data.resetUrl}" class="button">
          إعادة تعيين كلمة المرور - Reset Password
        </a>
      </div>
      
      <div class="info-box">
        <p><strong>ملاحظة مهمة:</strong></p>
        <p>هذا الرابط صالح لمدة 15 دقيقة فقط لأسباب أمنية.</p>
        <br>
        <p><strong>Important Note:</strong></p>
        <p>This link is valid for only 15 minutes for security reasons.</p>
      </div>
      
      <p style="color: #64748b; font-size: 14px;">
        إذا واجهت مشكلة، انسخ الرابط التالي والصقه في متصفحك:
        <br>
        ${data.resetUrl}
      </p>
    </div>
    
    ${this.getEmailFooter(true)}
  </div>
</body>
</html>`;
  }

  private generateEmailVerificationHTML(data: EmailVerificationData): string {
    return `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>تأكيد البريد الإلكتروني</title>
  ${this.getEmailStyles()}
</head>
<body>
  <div class="container">
    <div class="header" style="background: linear-gradient(135deg, #059669, #047857);">
      <div class="verification-icon">✅</div>
      <h1>تأكيد البريد الإلكتروني</h1>
      <p>Email Verification</p>
    </div>
    
    <div class="content">
      <h2>مرحباً ${data.userName || 'عزيزي المستخدم'},</h2>
      <p>شكراً لتسجيلك في منصتنا التعليمية! يرجى تأكيد بريدك الإلكتروني للمتابعة.</p>
      <p>Thank you for registering on our educational platform! Please confirm your email address to continue.</p>
      
      <div style="text-align: center; margin: 30px 0;">
        <a href="${data.verificationUrl}" class="button">
          تأكيد البريد الإلكتروني - Verify Email
        </a>
      </div>
      
      <div class="info-box">
        <p><strong>لماذا نحتاج لتأكيد البريد الإلكتروني؟</strong></p>
        <ul>
          <li>لحماية حسابك</li>
          <li>لإرسال الإشعارات المهمة</li>
          <li>لإرسال الشهادات والنتائج</li>
        </ul>
        <br>
        <p><strong>Why do we need email verification?</strong></p>
        <ul>
          <li>To protect your account</li>
          <li>To send important notifications</li>
          <li>To send certificates and results</li>
        </ul>
      </div>
      
      <p style="color: #64748b; font-size: 14px;">
        إذا واجهت مشكلة، انسخ الرابط التالي والصقه في متصفحك:
        <br>
        ${data.verificationUrl}
      </p>
    </div>
    
    ${this.getEmailFooter(true)}
  </div>
</body>
</html>`;
  }

  private getEmailStyles(): string {
    return `
<style>
  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; }
  .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
  .header { background: linear-gradient(135deg, #3b82f6, #1d4ed8); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
  .content { padding: 30px; }
  .welcome-icon, .success-icon, .evaluation-icon, .result-icon, .certificate-icon, .reminder-icon, .security-icon, .verification-icon { font-size: 48px; margin-bottom: 20px; }
  .details { background: #f1f5f9; padding: 20px; border-radius: 8px; margin: 20px 0; }
  .info-box { background: #dbeafe; border-left: 4px solid #3b82f6; padding: 15px; margin: 20px 0; border-radius: 4px; }
  .feedback-box { background: #f0fdf4; border: 1px solid #bbf7d0; padding: 15px; margin: 20px 0; border-radius: 4px; }
  .reminder-box { background: #fef3c7; border: 1px solid #fbbf24; padding: 15px; margin: 20px 0; border-radius: 4px; text-align: center; }
  .security-notice { background: #fee2e2; border: 1px solid #fca5a5; padding: 15px; margin: 20px 0; border-radius: 4px; text-align: center; }
  .features ul, .benefits ul { padding-right: 20px; }
  .features li, .benefits li { margin: 8px 0; }
  .score-display { font-size: 20px; color: #059669; text-align: center; margin: 15px 0; padding: 10px; background: #dcfce7; border-radius: 6px; }
  .certificate-actions { margin: 30px 0; }
  .button { display: inline-block; background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 10px; font-weight: 500; }
  .footer { text-align: center; padding: 20px; color: #64748b; font-size: 14px; border-top: 1px solid #e2e8f0; margin-top: 0; }
</style>`;
  }

  private getEmailFooter(isArabic: boolean = true): string {
    return `
<div class="footer">
  ${isArabic ? `
    <p>هذا إيميل آلي، لا تحتاج للرد عليه</p>
    <p>This is an automated email, no reply needed</p>
    <p style="margin-top: 15px;">
      <a href="${process.env.NEXT_PUBLIC_APP_URL}" style="color: #3b82f6; text-decoration: none;">منصتنا التعليمية - Educational Platform</a>
    </p>
  ` : `
    <p>This is an automated email, no reply needed</p>
    <p style="margin-top: 15px;">
      <a href="${process.env.NEXT_PUBLIC_APP_URL}" style="color: #3b82f6; text-decoration: none;">Educational Platform</a>
    </p>
  `}
</div>`;
  }

  // Send subscription status update email
  async sendSubscriptionStatusEmail(data: SubscriptionStatusData) {
    try {
      const subject = this.getSubscriptionStatusSubject(data.status);
      const htmlContent = this.generateSubscriptionStatusHTML(data);

      const { data: emailData, error } = await resend.emails.send({
        from: 'نظام الإشعارات <notifications@suda-edu.com>',
        to: [data.userEmail],
        subject,
        html: htmlContent,
      });

      if (error) {
        console.error('Error sending subscription status email:', error);
        throw error;
      }

      console.log('Subscription status email sent successfully:', emailData?.id);
      return emailData;

    } catch (error) {
      console.error('Failed to send subscription status email:', error);
      throw error;
    }
  }

  // Send course reminder email
  async sendCourseReminderEmail(data: CourseReminderData) {
    try {
      const subject = this.getCourseReminderSubject(data.reminderType, data.courseName);
      const htmlContent = this.generateCourseReminderHTML(data);

      const { data: emailData, error } = await resend.emails.send({
        from: 'تذكيرات الدورات <reminders@suda-edu.com>',
        to: [data.userEmail],
        subject,
        html: htmlContent,
      });

      if (error) {
        console.error('Error sending course reminder email:', error);
        throw error;
      }

      console.log('Course reminder email sent successfully:', emailData?.id);
      return emailData;

    } catch (error) {
      console.error('Failed to send course reminder email:', error);
      throw error;
    }
  }

  // Send course announcement email
  async sendCourseAnnouncementEmail(data: CourseAnnouncementData) {
    try {
      const subject = `📢 ${data.announcementTitle} - ${data.courseName}`;
      const htmlContent = this.generateCourseAnnouncementHTML(data);

      const { data: emailData, error } = await resend.emails.send({
        from: 'إعلانات الدورات <announcements@suda-edu.com>',
        to: [data.userEmail],
        subject,
        html: htmlContent,
      });

      if (error) {
        console.error('Error sending course announcement email:', error);
        throw error;
      }

      console.log('Course announcement email sent successfully:', emailData?.id);
      return emailData;

    } catch (error) {
      console.error('Failed to send course announcement email:', error);
      throw error;
    }
  }

  // Send exam reminder email
  async sendExamReminderEmail(data: ExamReminderData) {
    try {
      const subject = `⏰ تذكير: امتحان ${data.examTitle} قريباً`;
      const htmlContent = this.generateExamReminderHTML(data);

      const { data: emailData, error } = await resend.emails.send({
        from: 'تذكيرات الامتحانات <exams@suda-edu.com>',
        to: [data.userEmail],
        subject,
        html: htmlContent,
      });

      if (error) {
        console.error('Error sending exam reminder email:', error);
        throw error;
      }

      console.log('Exam reminder email sent successfully:', emailData?.id);
      return emailData;

    } catch (error) {
      console.error('Failed to send exam reminder email:', error);
      throw error;
    }
  }

  // Subject line helpers
  private getSubscriptionStatusSubject(status: SubscriptionStatusData['status']): string {
    switch (status) {
      case 'APPROVED':
        return '🎉 تمت الموافقة على اشتراكك!';
      case 'REJECTED':
        return '❌ تم رفض طلب الاشتراك';
      case 'UNDER_REVIEW':
        return '🔍 طلب اشتراكك قيد المراجعة';
      case 'EXPIRED':
        return '⏰ انتهت صلاحية اشتراكك';
      default:
        return 'تحديث حالة الاشتراك';
    }
  }

  private getCourseReminderSubject(type: CourseReminderData['reminderType'], courseName: string): string {
    switch (type) {
      case 'DEADLINE':
        return `⏰ تذكير: موعد نهائي في دورة ${courseName}`;
      case 'NEW_LESSON':
        return `📚 درس جديد متاح في دورة ${courseName}`;
      case 'PROGRESS_REMINDER':
        return `📈 تذكير متابعة التقدم في دورة ${courseName}`;
      default:
        return `تذكير دورة ${courseName}`;
    }
  }

  // HTML template generators for new email types
  private generateSubscriptionStatusHTML(data: SubscriptionStatusData): string {
    const getStatusMessage = (status: string) => {
      switch (status) {
        case 'APPROVED':
          return {
            title: 'تمت الموافقة على اشتراكك! 🎉',
            message: `تهانينا! تمت الموافقة على اشتراكك في دورة "${data.courseName}". يمكنك الآن الوصول إلى جميع محتويات الدورة.`,
            buttonText: 'ابدأ التعلم الآن',
            buttonColor: '#10b981'
          };
        case 'REJECTED':
          return {
            title: 'تم رفض طلب الاشتراك',
            message: `نأسف لإعلامك بأنه تم رفض طلب الاشتراك في دورة "${data.courseName}".`,
            buttonText: 'راجع متطلبات الدورة',
            buttonColor: '#ef4444'
          };
        case 'UNDER_REVIEW':
          return {
            title: 'طلب اشتراكك قيد المراجعة 🔍',
            message: `طلب اشتراكك في دورة "${data.courseName}" قيد المراجعة. سنراسلك بالنتيجة قريباً.`,
            buttonText: 'تابع حالة الطلب',
            buttonColor: '#f59e0b'
          };
        case 'EXPIRED':
          return {
            title: 'انتهت صلاحية اشتراكك ⏰',
            message: `انتهت صلاحية اشتراكك في دورة "${data.courseName}". قم بتجديد الاشتراك لمتابعة التعلم.`,
            buttonText: 'جدد الاشتراك',
            buttonColor: '#3b82f6'
          };
        default:
          return {
            title: 'تحديث حالة الاشتراك',
            message: `تم تحديث حالة اشتراكك في دورة "${data.courseName}".`,
            buttonText: 'عرض التفاصيل',
            buttonColor: '#6b7280'
          };
      }
    };

    const statusInfo = getStatusMessage(data.status);

    return `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${statusInfo.title}</title>
  ${this.getEmailStyles()}
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${statusInfo.title}</h1>
    </div>
    
    <div class="content">
      <p class="greeting">مرحباً ${data.userName || 'عزيزي الطالب'},</p>
      
      <p>${statusInfo.message}</p>
      
      ${data.adminNotes ? `
        <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin: 0 0 10px 0; color: #1f2937;">ملاحظات إدارية:</h3>
          <p style="margin: 0; color: #4b5563;">${data.adminNotes}</p>
        </div>
      ` : ''}
      
      ${data.paymentMethod ? `
        <p><strong>طريقة الدفع:</strong> ${this.getPaymentMethodLabel(data.paymentMethod)}</p>
      ` : ''}
      
      <div class="cta">
        <a href="${data.courseUrl || `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/subscriptions`}" 
           class="button" 
           style="background-color: ${statusInfo.buttonColor};">
          ${statusInfo.buttonText}
        </a>
      </div>
    </div>
    
    ${this.getEmailFooter()}
  </div>
</body>
</html>`;
  }

  private generateCourseReminderHTML(data: CourseReminderData): string {
    const getReminderMessage = (type: string) => {
      switch (type) {
        case 'DEADLINE':
          return {
            icon: '⏰',
            title: 'تذكير موعد نهائي مهم',
            message: `لديك موعد نهائي مهم في دورة "${data.courseName}" بتاريخ ${data.dueDate}.`
          };
        case 'NEW_LESSON':
          return {
            icon: '📚',
            title: 'درس جديد متاح الآن',
            message: `درس جديد متاح الآن في دورة "${data.courseName}". تابع رحلة التعلم!`
          };
        case 'PROGRESS_REMINDER':
          return {
            icon: '📈',
            title: 'تذكير متابعة التقدم',
            message: `لم نرك منذ فترة في دورة "${data.courseName}". تقدمك الحالي: ${data.currentProgress || 0}%.`
          };
        default:
          return {
            icon: '💡',
            title: 'تذكير من الدورة',
            message: `تذكير مهم من دورة "${data.courseName}".`
          };
      }
    };

    const reminderInfo = getReminderMessage(data.reminderType);

    return `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${reminderInfo.title}</title>
  ${this.getEmailStyles()}
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${reminderInfo.icon} ${reminderInfo.title}</h1>
    </div>
    
    <div class="content">
      <p class="greeting">مرحباً ${data.userName || 'عزيزي الطالب'},</p>
      
      <p>${reminderInfo.message}</p>
      
      ${data.currentProgress ? `
        <div style="background-color: #f0f9ff; border-left: 4px solid #3b82f6; padding: 15px; margin: 20px 0;">
          <p style="margin: 0;"><strong>تقدمك في الدورة:</strong> ${data.currentProgress}%</p>
        </div>
      ` : ''}
      
      <div class="cta">
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/courses/${data.courseId}" class="button">
          متابعة الدورة
        </a>
      </div>
    </div>
    
    ${this.getEmailFooter()}
  </div>
</body>
</html>`;
  }

  private generateCourseAnnouncementHTML(data: CourseAnnouncementData): string {
    return `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${data.announcementTitle}</title>
  ${this.getEmailStyles()}
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📢 ${data.announcementTitle}</h1>
    </div>
    
    <div class="content">
      <p class="greeting">مرحباً ${data.userName || 'عزيزي الطالب'},</p>
      
      <div style="background-color: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <h2 style="color: #92400e; margin: 0 0 10px 0;">إعلان جديد من دورة ${data.courseName}</h2>
        <p style="color: #451a03; margin: 0; font-size: 16px; line-height: 1.6;">
          ${data.announcementContent}
        </p>
      </div>
      
      <p style="color: #6b7280;">
        <strong>من:</strong> ${data.organizationName}
      </p>
      
      <div class="cta">
        <a href="${data.courseUrl}" class="button">
          انتقل إلى الدورة
        </a>
      </div>
    </div>
    
    ${this.getEmailFooter()}
  </div>
</body>
</html>`;
  }

  private generateExamReminderHTML(data: ExamReminderData): string {
    return `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>تذكير امتحان ${data.examTitle}</title>
  ${this.getEmailStyles()}
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>⏰ تذكير امتحان مهم</h1>
    </div>
    
    <div class="content">
      <p class="greeting">مرحباً ${data.userName || 'عزيزي الطالب'},</p>
      
      <div style="background-color: #fef2f2; border: 1px solid #ef4444; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <h2 style="color: #991b1b; margin: 0 0 10px 0;">امتحان قريب!</h2>
        <p style="color: #7f1d1d; margin: 0 0 10px 0; font-size: 16px;">
          <strong>امتحان:</strong> ${data.examTitle}
        </p>
        <p style="color: #7f1d1d; margin: 0 0 10px 0;">
          <strong>الدورة:</strong> ${data.courseName}
        </p>
        <p style="color: #7f1d1d; margin: 0 0 10px 0;">
          <strong>موعد الامتحان:</strong> ${data.examDate}
        </p>
        <p style="color: #7f1d1d; margin: 0; font-size: 18px; font-weight: bold;">
          <strong>متبقي:</strong> ${data.timeRemaining}
        </p>
      </div>
      
      <div style="background-color: #f0f9ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
        <h3 style="color: #1e40af; margin: 0 0 10px 0;">نصائح للاستعداد:</h3>
        <ul style="color: #1e3a8a; margin: 0;">
          <li>راجع مواد الدورة جيداً</li>
          <li>تأكد من اتصال الإنترنت المستقر</li>
          <li>اختر مكاناً هادئاً للامتحان</li>
          <li>ادخل قبل الموعد بـ 10 دقائق على الأقل</li>
        </ul>
      </div>
      
      <div class="cta">
        <a href="${data.examUrl}" class="button" style="background-color: #ef4444;">
          الذهاب إلى الامتحان
        </a>
      </div>
    </div>
    
    ${this.getEmailFooter()}
  </div>
</body>
</html>`;
  }

  private getPaymentMethodLabel(method: string): string {
    switch (method) {
      case 'STRIPE':
        return 'بطاقة ائتمانية';
      case 'BANK_TRANSFER':
        return 'تحويل بنكي';
      case 'CASH':
        return 'دفع نقدي';
      case 'FREE':
        return 'مجاني';
      default:
        return method;
    }
  }
}

// Export singleton instance
export const emailService = new EmailService();

// Export individual functions for backward compatibility
export const {
  sendWelcomeEmail,
  sendEvaluationStatusEmail,
  sendCertificateGeneratedEmail,
  sendEnrollmentReminder,
  sendPasswordResetEmail,
  sendEmailVerificationEmail,
} = emailService;

// Export types
export type {
  WelcomeEmailData,
  EvaluationEmailData,
  CertificateEmailData,
  EnrollmentReminderData,
  PasswordResetData,
  EmailVerificationData,
};