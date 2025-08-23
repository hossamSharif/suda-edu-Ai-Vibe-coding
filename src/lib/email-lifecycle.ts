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

// Subscription lifecycle email notification functions
export async function sendSubscriptionExpiryWarning(
  subscription: SubscriptionNotificationData, 
  daysUntilExpiry: number
) {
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
      subject: `تذكير: اشتراكك ينتهي خلال ${daysUntilExpiry} أيام - Subscription Expiry Reminder`,
      html: generateExpiryWarningEmailHTML({
        userName,
        courseTitle,
        daysUntilExpiry,
        subscriptionId: subscription.id,
        expiryDate: subscription.access_expires_at,
      }),
    });

    if (error) {
      console.error('Error sending expiry warning email:', error);
      throw error;
    }

    console.log('Expiry warning email sent successfully:', data?.id);
    return data;

  } catch (error) {
    console.error('Failed to send expiry warning email:', error);
    throw error;
  }
}

export async function sendSubscriptionExpired(subscription: SubscriptionNotificationData) {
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
      subject: 'انتهت صلاحية اشتراكك - Subscription Expired',
      html: generateSubscriptionExpiredEmailHTML({
        userName,
        courseTitle,
        subscriptionId: subscription.id,
        expiryDate: subscription.access_expires_at,
      }),
    });

    if (error) {
      console.error('Error sending subscription expired email:', error);
      throw error;
    }

    console.log('Subscription expired email sent successfully:', data?.id);
    return data;

  } catch (error) {
    console.error('Failed to send subscription expired email:', error);
    throw error;
  }
}

export async function sendSubscriptionRenewed(subscription: SubscriptionNotificationData) {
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
      subject: 'تم تجديد اشتراكك بنجاح - Subscription Renewed Successfully',
      html: generateSubscriptionRenewedEmailHTML({
        userName,
        courseTitle,
        subscriptionId: subscription.id,
        newExpiryDate: subscription.access_expires_at,
      }),
    });

    if (error) {
      console.error('Error sending subscription renewed email:', error);
      throw error;
    }

    console.log('Subscription renewed email sent successfully:', data?.id);
    return data;

  } catch (error) {
    console.error('Failed to send subscription renewed email:', error);
    throw error;
  }
}

function generateExpiryWarningEmailHTML({
  userName,
  courseTitle,
  daysUntilExpiry,
  subscriptionId,
  expiryDate,
}: {
  userName?: string;
  courseTitle: string;
  daysUntilExpiry: number;
  subscriptionId: string;
  expiryDate?: string;
}) {
  const isUrgent = daysUntilExpiry <= 1;
  return `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>تذكير انتهاء الاشتراك</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, ${isUrgent ? '#dc2626, #b91c1c' : '#f59e0b, #d97706'}); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { padding: 30px; }
    .warning-icon { font-size: 48px; margin-bottom: 20px; }
    .details { background: #f1f5f9; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .footer { text-align: center; padding: 20px; color: #64748b; font-size: 14px; }
    .button { display: inline-block; background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
    .countdown { background: ${isUrgent ? '#fee2e2' : '#fef3c7'}; color: ${isUrgent ? '#dc2626' : '#d97706'}; padding: 15px; border-radius: 6px; margin: 15px 0; text-align: center; font-size: 18px; font-weight: bold; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="warning-icon">${isUrgent ? '🚨' : '⏰'}</div>
      <h1>تذكير: اشتراكك ينتهي قريباً</h1>
      <p>Reminder: Your Subscription Expires Soon</p>
    </div>
    
    <div class="content">
      <h2>مرحباً ${userName || 'عزيزي الطالب'},</h2>
      <p>نذكرك بأن اشتراكك في الدورة التعليمية سينتهي قريباً.</p>
      <p>We remind you that your course subscription will expire soon.</p>
      
      <div class="countdown">
        ${daysUntilExpiry === 1 ? 'ينتهي غداً!' : `ينتهي خلال ${daysUntilExpiry} أيام`}
        <br>
        ${daysUntilExpiry === 1 ? 'Expires Tomorrow!' : `Expires in ${daysUntilExpiry} days`}
      </div>
      
      <div class="details">
        <h3>تفاصيل الاشتراك - Subscription Details</h3>
        <p><strong>الدورة - Course:</strong> ${courseTitle}</p>
        <p><strong>رقم الاشتراك - Subscription ID:</strong> ${subscriptionId}</p>
        ${expiryDate ? `<p><strong>تاريخ الانتهاء - Expiry Date:</strong> ${new Date(expiryDate).toLocaleDateString('ar-SA')}</p>` : ''}
      </div>
      
      <p>${isUrgent ? 'يجب التجديد فوراً لتجنب انقطاع الوصول للمحتوى!' : 'جدد اشتراكك الآن لضمان الوصول المستمر للمحتوى.'}</p>
      <p>${isUrgent ? 'Please renew immediately to avoid losing access!' : 'Renew your subscription now to ensure continued access to the content.'}</p>
      
      <div style="text-align: center;">
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/subscriptions" class="button">
          تجديد الاشتراك - Renew Subscription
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

function generateSubscriptionExpiredEmailHTML({
  userName,
  courseTitle,
  subscriptionId,
  expiryDate,
}: {
  userName?: string;
  courseTitle: string;
  subscriptionId: string;
  expiryDate?: string;
}) {
  return `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>انتهت صلاحية الاشتراك</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #6b7280, #4b5563); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { padding: 30px; }
    .expired-icon { font-size: 48px; margin-bottom: 20px; }
    .details { background: #f1f5f9; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .footer { text-align: center; padding: 20px; color: #64748b; font-size: 14px; }
    .button { display: inline-block; background: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
    .expired-notice { background: #fee2e2; color: #dc2626; padding: 15px; border-radius: 6px; margin: 15px 0; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="expired-icon">⏳</div>
      <h1>انتهت صلاحية اشتراكك</h1>
      <p>Your Subscription Has Expired</p>
    </div>
    
    <div class="content">
      <h2>مرحباً ${userName || 'عزيزي الطالب'},</h2>
      <p>انتهت صلاحية اشتراكك في الدورة التعليمية.</p>
      <p>Your course subscription has expired.</p>
      
      <div class="expired-notice">
        <strong>لم تعد قادراً على الوصول للمحتوى حتى يتم التجديد</strong>
        <br>
        <strong>You no longer have access to the content until renewal</strong>
      </div>
      
      <div class="details">
        <h3>تفاصيل الاشتراك - Subscription Details</h3>
        <p><strong>الدورة - Course:</strong> ${courseTitle}</p>
        <p><strong>رقم الاشتراك - Subscription ID:</strong> ${subscriptionId}</p>
        ${expiryDate ? `<p><strong>تاريخ الانتهاء - Expired On:</strong> ${new Date(expiryDate).toLocaleDateString('ar-SA')}</p>` : ''}
      </div>
      
      <p>جدد اشتراكك الآن لاستعادة الوصول الكامل للمحتوى وجميع الميزات.</p>
      <p>Renew your subscription now to restore full access to content and all features.</p>
      
      <div style="text-align: center;">
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/subscriptions" class="button">
          تجديد الاشتراك - Renew Subscription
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

function generateSubscriptionRenewedEmailHTML({
  userName,
  courseTitle,
  subscriptionId,
  newExpiryDate,
}: {
  userName?: string;
  courseTitle: string;
  subscriptionId: string;
  newExpiryDate?: string;
}) {
  return `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>تم تجديد الاشتراك</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #059669, #047857); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { padding: 30px; }
    .success-icon { font-size: 48px; margin-bottom: 20px; }
    .details { background: #f1f5f9; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .footer { text-align: center; padding: 20px; color: #64748b; font-size: 14px; }
    .button { display: inline-block; background: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
    .renewal-success { background: #dcfce7; color: #166534; padding: 15px; border-radius: 6px; margin: 15px 0; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="success-icon">🎉</div>
      <h1>تم تجديد اشتراكك بنجاح!</h1>
      <p>Subscription Renewed Successfully!</p>
    </div>
    
    <div class="content">
      <h2>مرحباً ${userName || 'عزيزي الطالب'},</h2>
      <p>تم تجديد اشتراكك في الدورة التعليمية بنجاح.</p>
      <p>Your course subscription has been successfully renewed.</p>
      
      <div class="renewal-success">
        <strong>يمكنك الآن الوصول للمحتوى حتى التاريخ الجديد</strong>
        <br>
        <strong>You now have access to content until the new expiry date</strong>
      </div>
      
      <div class="details">
        <h3>تفاصيل التجديد - Renewal Details</h3>
        <p><strong>الدورة - Course:</strong> ${courseTitle}</p>
        <p><strong>رقم الاشتراك - Subscription ID:</strong> ${subscriptionId}</p>
        ${newExpiryDate ? `<p><strong>ينتهي في - New Expiry Date:</strong> ${new Date(newExpiryDate).toLocaleDateString('ar-SA')}</p>` : ''}
        <p><strong>تاريخ التجديد - Renewal Date:</strong> ${new Date().toLocaleDateString('ar-SA')}</p>
      </div>
      
      <p>يمكنك الآن الاستمرار في التعلم والوصول لجميع محتويات الدورة.</p>
      <p>You can now continue learning and access all course content.</p>
      
      <div style="text-align: center;">
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard" class="button">
          متابعة التعلم - Continue Learning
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