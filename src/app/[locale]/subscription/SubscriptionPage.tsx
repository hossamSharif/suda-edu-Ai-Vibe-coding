'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { SubscriptionPlans, DEFAULT_SUBSCRIPTION_PLANS } from '@/components/subscription/SubscriptionPlans';
import { PaymentForm, PaymentFormData } from '@/components/subscription/PaymentForm';
import { SubscriptionStatus } from '@/components/subscription/SubscriptionStatus';
import { 
  ArrowLeft, 
  ShieldCheck, 
  Clock, 
  Star, 
  Users,
  BookOpen 
} from 'lucide-react';

interface SubscriptionPageProps {
  courseId: string;
  currentSubscriptionId?: string;
}

interface Course {
  id: string;
  title: string;
  description: string;
  thumbnail?: string;
  organization: {
    name: string;
    logo?: string;
  };
  subscriptionType: 'FREE' | 'PAID' | 'OFFLINE_PAYMENT';
  price?: number;
  currency: string;
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  estimatedDuration?: number;
}

interface Subscription {
  id: string;
  status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'ACTIVE' | 'EXPIRED';
  subscriptionType: 'FREE' | 'PAID' | 'OFFLINE_PAYMENT';
  paymentMethod?: 'STRIPE' | 'BANK_TRANSFER' | 'CASH' | 'FREE';
  paymentStatus?: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
  amount?: number;
  currency?: string;
  createdAt: string;
  approvedAt?: string;
  approvedBy?: string;
  adminNotes?: string;
  paymentProof?: string[];
  course: {
    id: string;
    title: string;
    organization?: {
      name: string;
    };
  };
}

export function SubscriptionPage({ 
  courseId, 
  currentSubscriptionId 
}: SubscriptionPageProps) {
  const t = useTranslations('subscription');
  const router = useRouter();
  
  const [course, setCourse] = useState<Course | null>(null);
  const [currentSubscription, setCurrentSubscription] = useState<Subscription | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [selectedPlanType, setSelectedPlanType] = useState<'FREE' | 'PAID' | 'OFFLINE_PAYMENT' | null>(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  // Load course and subscription data
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        
        // Mock course data - in real implementation, use: const courseData = await api.course.getPublicCourseById.query({ id: courseId });
        const mockCourse: Course = {
          id: courseId,
          title: 'أساسيات البرمجة بلغة JavaScript',
          description: 'تعلم أساسيات البرمجة بلغة JavaScript من الصفر حتى الاحتراف مع التطبيقات العملية والمشاريع الحقيقية',
          thumbnail: '/images/course-js.jpg',
          organization: {
            name: 'جامعة الملك سعود',
            logo: '/images/ksu-logo.png'
          },
          subscriptionType: 'PAID',
          price: 299,
          currency: 'SAR',
          level: 'BEGINNER',
          estimatedDuration: 40
        };
        
        setCourse(mockCourse);

        // Load current subscription if exists
        if (currentSubscriptionId) {
          // Mock subscription data - in real implementation, use: const subscriptionData = await api.subscription.getSubscriptionStatus.query({ subscriptionId: currentSubscriptionId });
          const mockSubscription: Subscription = {
            id: currentSubscriptionId,
            status: 'UNDER_REVIEW',
            subscriptionType: 'OFFLINE_PAYMENT',
            paymentMethod: 'BANK_TRANSFER',
            paymentStatus: 'PENDING',
            amount: 299,
            currency: 'SAR',
            createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
            paymentProof: [
              'https://storage.supabase.co/payment-proofs/proof-1.jpg',
              'https://storage.supabase.co/payment-proofs/proof-2.pdf'
            ],
            course: {
              id: courseId,
              title: mockCourse.title,
              organization: {
                name: mockCourse.organization.name
              }
            }
          };
          
          setCurrentSubscription(mockSubscription);
        }
        
      } catch (error) {
        console.error('Error loading subscription data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [courseId, currentSubscriptionId]);

  const handleSelectPlan = (planId: string, planType: 'FREE' | 'PAID' | 'OFFLINE_PAYMENT') => {
    setSelectedPlan(planId);
    setSelectedPlanType(planType);
    
    if (planType === 'FREE') {
      handleCreateSubscription({
        paymentMethod: 'FREE' as any,
        customerInfo: {
          name: 'Current User',
          email: 'user@example.com'
        }
      });
    } else {
      setShowPaymentForm(true);
    }
  };

  const handleCreateSubscription = async (paymentData: PaymentFormData) => {
    if (!course || !selectedPlanType) return;

    try {
      setProcessing(true);
      
      // Mock subscription creation - in real implementation, use: const result = await api.subscription.createSubscription.mutate({ ... });
      console.log('Creating subscription with data:', {
        courseId,
        planType: selectedPlanType,
        paymentData
      });

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Mock successful response
      const newSubscription: Subscription = {
        id: `sub-${Date.now()}`,
        status: selectedPlanType === 'FREE' ? 'ACTIVE' : 'PENDING',
        subscriptionType: selectedPlanType,
        paymentMethod: paymentData.paymentMethod.toUpperCase() as any,
        paymentStatus: selectedPlanType === 'FREE' ? 'COMPLETED' : 'PENDING',
        amount: selectedPlanType === 'FREE' ? 0 : course.price,
        currency: course.currency,
        createdAt: new Date().toISOString(),
        paymentProof: paymentData.paymentProofUrls,
        course: {
          id: course.id,
          title: course.title,
          organization: course.organization
        }
      };

      setCurrentSubscription(newSubscription);
      setShowPaymentForm(false);
      setSelectedPlan(null);
      setSelectedPlanType(null);

      // Show success message
      alert(t('subscriptionCreatedSuccessfully'));

      // Redirect to course if approved immediately
      if (newSubscription.status === 'ACTIVE') {
        setTimeout(() => {
          router.push(`/courses/${courseId}`);
        }, 2000);
      }

    } catch (error) {
      console.error('Error creating subscription:', error);
      alert(t('subscriptionCreationFailed'));
    } finally {
      setProcessing(false);
    }
  };

  const handleRetrySubscription = () => {
    setCurrentSubscription(null);
    setShowPaymentForm(false);
    setSelectedPlan(null);
    setSelectedPlanType(null);
  };

  const handleViewCourse = () => {
    router.push(`/courses/${courseId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center" dir="rtl">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">{t('loading')}</p>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center" dir="rtl">
        <div className="text-center">
          <p className="text-red-600">{t('courseNotFound')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Back Button */}
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('back')}
        </button>

        {/* Course Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <div className="flex items-start gap-6">
            <div className="w-24 h-24 bg-gray-200 rounded-lg flex items-center justify-center">
              {course.thumbnail ? (
                <img 
                  src={course.thumbnail} 
                  alt={course.title}
                  className="w-full h-full object-cover rounded-lg"
                />
              ) : (
                <BookOpen className="h-10 w-10 text-gray-400" />
              )}
            </div>
            
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                {course.title}
              </h1>
              <p className="text-gray-600 mb-4">
                {course.description}
              </p>
              
              <div className="flex items-center gap-6 text-sm text-gray-500">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  <span>{course.organization.name}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <Star className="h-4 w-4" />
                  <span>{t(`level.${course.level.toLowerCase()}`)}</span>
                </div>
                
                {course.estimatedDuration && (
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    <span>{course.estimatedDuration} {t('hours')}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Current Subscription Status */}
        {currentSubscription && (
          <div className="mb-8">
            <SubscriptionStatus
              subscription={currentSubscription}
              onRetry={handleRetrySubscription}
              onViewCourse={handleViewCourse}
            />
          </div>
        )}

        {/* Payment Form */}
        {showPaymentForm && selectedPlanType && (
          <div className="mb-8">
            <PaymentForm
              planType={selectedPlanType}
              planPrice={course.price || 0}
              planCurrency={course.currency}
              planName={t(`planType.${selectedPlanType.toLowerCase()}`)}
              courseId={courseId}
              onSubmit={handleCreateSubscription}
              onCancel={() => {
                setShowPaymentForm(false);
                setSelectedPlan(null);
                setSelectedPlanType(null);
              }}
              loading={processing}
            />
          </div>
        )}

        {/* Subscription Plans */}
        {!currentSubscription && !showPaymentForm && (
          <SubscriptionPlans
            plans={DEFAULT_SUBSCRIPTION_PLANS.map(plan => ({
              ...plan,
              price: plan.type === 'FREE' ? null : course.price,
              currency: course.currency
            }))}
            currentPlan={currentSubscription?.id}
            onSelectPlan={handleSelectPlan}
            loading={processing}
            courseId={courseId}
          />
        )}

        {/* Trust Indicators */}
        <div className="mt-12 bg-white rounded-lg shadow-sm p-6">
          <div className="text-center mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {t('whyChooseUs')}
            </h3>
            <p className="text-gray-600">
              {t('whyChooseUsDescription')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg mb-3">
                <ShieldCheck className="h-6 w-6 text-blue-600" />
              </div>
              <h4 className="font-medium text-gray-900 mb-1">{t('securePayments')}</h4>
              <p className="text-sm text-gray-600">{t('securePaymentsDescription')}</p>
            </div>

            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-green-100 rounded-lg mb-3">
                <Star className="h-6 w-6 text-green-600" />
              </div>
              <h4 className="font-medium text-gray-900 mb-1">{t('qualityContent')}</h4>
              <p className="text-sm text-gray-600">{t('qualityContentDescription')}</p>
            </div>

            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-purple-100 rounded-lg mb-3">
                <Users className="h-6 w-6 text-purple-600" />
              </div>
              <h4 className="font-medium text-gray-900 mb-1">{t('expertSupport')}</h4>
              <p className="text-sm text-gray-600">{t('expertSupportDescription')}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}