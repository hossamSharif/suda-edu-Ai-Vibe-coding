import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

interface SubscriptionNotificationData {
  id: string;
  user_id: string;
  course_id: string;
  status: string;
  payment_status: string;
  amount?: number;
  currency?: string;
  created_at: string;
  access_expires_at?: string;
  user_profiles?: {
    name: string;
    email: string;
  };
  courses?: {
    title: string;
    title_translations: any;
  };
}

export async function sendPaymentSuccessEmail(subscription: SubscriptionNotificationData) {
  if (!process.env.RESEND_API_KEY) {
    console.warn('Resend API key not configured, skipping email notification');
    return;
  }

  try {
    const userEmail = subscription.user_profiles?.email;
    const userName = subscription.user_profiles?.name;
    const courseTitle = subscription.courses?.title || 'Course';

    if (!userEmail) {
      console.error('User email not found for subscription:', subscription.id);
      return;
    }

    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || 'noreply@yourdomain.com',
      to: [userEmail],
      subject: 'تأكيد الدفع - Payment Confirmation',
      html: generatePaymentSuccessEmailHTML({
        userName,
        courseTitle,
        amount: subscription.amount,
        currency: subscription.currency,
        subscriptionId: subscription.id,
      }),
    });

    if (error) {
      console.error('Error sending payment success email:', error);
      throw error;
    }

    console.log('Payment success email sent successfully:', data?.id);
    return data;

  } catch (error) {
    console.error('Failed to send payment success email:', error);
    throw error;
  }
}

export async function sendPaymentFailureEmail(subscription: SubscriptionNotificationData, errorMessage?: string) {
  if (!process.env.RESEND_API_KEY) {
    console.warn('Resend API key not configured, skipping email notification');
    return;
  }

  try {
    const userEmail = subscription.user_profiles?.email;
    const userName = subscription.user_profiles?.name;
    const courseTitle = subscription.courses?.title || 'Course';

    if (!userEmail) {
      console.error('User email not found for subscription:', subscription.id);
      return;
    }

    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || 'noreply@yourdomain.com',
      to: [userEmail],
      subject: 'فشل في الدفع - Payment Failed',
      html: generatePaymentFailureEmailHTML({
        userName,
        courseTitle,
        errorMessage,
        subscriptionId: subscription.id,
      }),
    });

    if (error) {
      console.error('Error sending payment failure email:', error);
      throw error;
    }

    console.log('Payment failure email sent successfully:', data?.id);
    return data;

  } catch (error) {
    console.error('Failed to send payment failure email:', error);
    throw error;
  }
}

export async function sendSubscriptionApprovalEmail(subscription: SubscriptionNotificationData) {
  if (!process.env.RESEND_API_KEY) {
    console.warn('Resend API key not configured, skipping email notification');
    return;
  }

  try {
    const userEmail = subscription.user_profiles?.email;
    const userName = subscription.user_profiles?.name;
    const courseTitle = subscription.courses?.title || 'Course';

    if (!userEmail) {
      console.error('User email not found for subscription:', subscription.id);
      return;
    }

    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || 'noreply@yourdomain.com',
      to: [userEmail],
      subject: 'تم اعتماد اشتراكك - Subscription Approved',
      html: generateSubscriptionApprovalEmailHTML({
        userName,
        courseTitle,
        subscriptionId: subscription.id,
      }),
    });

    if (error) {
      console.error('Error sending subscription approval email:', error);
      throw error;
    }

    console.log('Subscription approval email sent successfully:', data?.id);
    return data;

  } catch (error) {
    console.error('Failed to send subscription approval email:', error);
    throw error;
  }
}

// Email template generators
function generatePaymentSuccessEmailHTML({
  userName,
  courseTitle,
  amount,
  currency,
  subscriptionId,
}: {
  userName?: string;
  courseTitle: string;
  amount?: number;
  currency?: string;
  subscriptionId: string;
}) {
  return `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>تأكيد الدفع</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #3b82f6, #1d4ed8); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { padding: 30px; }
    .success-icon { font-size: 48px; margin-bottom: 20px; }
    .amount { font-size: 24px; font-weight: bold; color: #059669; margin: 20px 0; }
    .details { background: #f1f5f9; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .footer { text-align: center; padding: 20px; color: #64748b; font-size: 14px; }
    .button { display: inline-block; background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="success-icon">✅</div>
      <h1>تم الدفع بنجاح!</h1>
      <p>Payment Successful!</p>
    </div>
    
    <div class="content">
      <h2>مرحباً ${userName || 'عزيزي الطالب'},</h2>
      <p>تم تأكيد دفعتك بنجاح وأصبح بإمكانك الآن الوصول إلى الدورة التعليمية.</p>
      <p>Your payment has been confirmed successfully and you now have access to the course.</p>
      
      <div class="details">
        <h3>تفاصيل الاشتراك - Subscription Details</h3>
        <p><strong>الدورة - Course:</strong> ${courseTitle}</p>
        ${amount ? `<div class="amount">${amount / 100} ${(currency || 'SAR').toUpperCase()}</div>` : ''}
        <p><strong>رقم الاشتراك - Subscription ID:</strong> ${subscriptionId}</p>
        <p><strong>التاريخ - Date:</strong> ${new Date().toLocaleDateString('ar-SA')}</p>
      </div>
      
      <div style="text-align: center;">
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard" class="button">
          بدء التعلم - Start Learning
        </a>
      </div>
      
      <p>شكراً لاختيارك منصتنا التعليمية!</p>
      <p>Thank you for choosing our educational platform!</p>
    </div>
    
    <div class="footer">
      <p>هذا إيميل آلي، لا تحتاج للرد عليه</p>
      <p>This is an automated email, no reply needed</p>
    </div>
  </div>
</body>
</html>`;
}

function generatePaymentFailureEmailHTML({
  userName,
  courseTitle,
  errorMessage,
  subscriptionId,
}: {
  userName?: string;
  courseTitle: string;
  errorMessage?: string;
  subscriptionId: string;
}) {
  return `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>فشل في الدفع</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #ef4444, #dc2626); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { padding: 30px; }
    .error-icon { font-size: 48px; margin-bottom: 20px; }
    .details { background: #f1f5f9; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .footer { text-align: center; padding: 20px; color: #64748b; font-size: 14px; }
    .button { display: inline-block; background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
    .error-message { background: #fee2e2; color: #dc2626; padding: 15px; border-radius: 6px; margin: 15px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="error-icon">❌</div>
      <h1>فشل في الدفع</h1>
      <p>Payment Failed</p>
    </div>
    
    <div class="content">
      <h2>مرحباً ${userName || 'عزيزي الطالب'},</h2>
      <p>للأسف، لم نتمكن من معالجة دفعتك للدورة التعليمية.</p>
      <p>Unfortunately, we couldn't process your payment for the course.</p>
      
      <div class="details">
        <h3>تفاصيل المحاولة - Attempt Details</h3>
        <p><strong>الدورة - Course:</strong> ${courseTitle}</p>
        <p><strong>رقم الاشتراك - Subscription ID:</strong> ${subscriptionId}</p>
        <p><strong>التاريخ - Date:</strong> ${new Date().toLocaleDateString('ar-SA')}</p>
      </div>
      
      ${errorMessage ? `
      <div class="error-message">
        <h4>سبب الفشل - Failure Reason:</h4>
        <p>${errorMessage}</p>
      </div>
      ` : ''}
      
      <p>يمكنك المحاولة مرة أخرى أو التواصل مع خدمة العملاء للمساعدة.</p>
      <p>You can try again or contact customer service for assistance.</p>
      
      <div style="text-align: center;">
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/courses/${courseTitle}" class="button">
          المحاولة مرة أخرى - Try Again
        </a>
      </div>
    </div>
    
    <div class="footer">
      <p>هذا إيميل آلي، لا تحتاج للرد عليه</p>
      <p>This is an automated email, no reply needed</p>
    </div>
  </div>
</body>
</html>`;
}

function generateSubscriptionApprovalEmailHTML({
  userName,
  courseTitle,
  subscriptionId,
}: {
  userName?: string;
  courseTitle: string;
  subscriptionId: string;
}) {
  return `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>تم اعتماد اشتراكك</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #059669, #047857); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { padding: 30px; }
    .approval-icon { font-size: 48px; margin-bottom: 20px; }
    .details { background: #f1f5f9; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .footer { text-align: center; padding: 20px; color: #64748b; font-size: 14px; }
    .button { display: inline-block; background: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="approval-icon">🎉</div>
      <h1>تم اعتماد اشتراكك!</h1>
      <p>Subscription Approved!</p>
    </div>
    
    <div class="content">
      <h2>مرحباً ${userName || 'عزيزي الطالب'},</h2>
      <p>تم اعتماد اشتراكك في الدورة وأصبح بإمكانك البدء في التعلم الآن!</p>
      <p>Your subscription has been approved and you can now start learning!</p>
      
      <div class="details">
        <h3>تفاصيل الاشتراك - Subscription Details</h3>
        <p><strong>الدورة - Course:</strong> ${courseTitle}</p>
        <p><strong>رقم الاشتراك - Subscription ID:</strong> ${subscriptionId}</p>
        <p><strong>تاريخ الاعتماد - Approval Date:</strong> ${new Date().toLocaleDateString('ar-SA')}</p>
      </div>
      
      <div style="text-align: center;">
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard" class="button">
          بدء التعلم - Start Learning
        </a>
      </div>
      
      <p>شكراً لاختيارك منصتنا التعليمية!</p>
      <p>Thank you for choosing our educational platform!</p>
    </div>
    
    <div class="footer">
      <p>هذا إيميل آلي، لا تحتاج للرد عليه</p>
      <p>This is an automated email, no reply needed</p>
    </div>
  </div>
</body>
</html>`;
}