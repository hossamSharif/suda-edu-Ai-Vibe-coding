'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { 
  Check, 
  X, 
  Sparkles, 
  Star, 
  CreditCard, 
  Upload,
  Shield,
  Clock,
  Users,
  Award,
  Zap
} from 'lucide-react';

interface SubscriptionPlan {
  id: string;
  type: 'FREE' | 'PAID' | 'OFFLINE_PAYMENT';
  name: string;
  nameTranslations: Record<string, string>;
  description: string;
  descriptionTranslations: Record<string, string>;
  price: number | null;
  currency: string;
  originalPrice?: number; // For showing discounts
  features: string[];
  featuresTranslations: Record<string, string[]>;
  popular?: boolean;
  badge?: string;
  badgeTranslations?: Record<string, string>;
  limitations?: string[];
  limitationsTranslations?: Record<string, string[]>;
}

interface SubscriptionPlansProps {
  plans: SubscriptionPlan[];
  currentPlan?: string;
  onSelectPlan: (planId: string, planType: 'FREE' | 'PAID' | 'OFFLINE_PAYMENT') => void;
  loading?: boolean;
  courseId?: string;
  className?: string;
}

export function SubscriptionPlans({
  plans,
  currentPlan,
  onSelectPlan,
  loading = false,
  courseId,
  className = ''
}: SubscriptionPlansProps) {
  const t = useTranslations('subscription');
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  const getPlanIcon = (type: string) => {
    switch (type) {
      case 'FREE':
        return <Users className="h-8 w-8 text-green-600" />;
      case 'PAID':
        return <Sparkles className="h-8 w-8 text-blue-600" />;
      case 'OFFLINE_PAYMENT':
        return <Shield className="h-8 w-8 text-purple-600" />;
      default:
        return <Star className="h-8 w-8 text-gray-600" />;
    }
  };

  const getPlanColor = (type: string) => {
    switch (type) {
      case 'FREE':
        return {
          border: 'border-green-200',
          bg: 'bg-green-50',
          text: 'text-green-700',
          button: 'bg-green-600 hover:bg-green-700',
          badge: 'bg-green-100 text-green-800'
        };
      case 'PAID':
        return {
          border: 'border-blue-200',
          bg: 'bg-blue-50',
          text: 'text-blue-700',
          button: 'bg-blue-600 hover:bg-blue-700',
          badge: 'bg-blue-100 text-blue-800'
        };
      case 'OFFLINE_PAYMENT':
        return {
          border: 'border-purple-200',
          bg: 'bg-purple-50',
          text: 'text-purple-700',
          button: 'bg-purple-600 hover:bg-purple-700',
          badge: 'bg-purple-100 text-purple-800'
        };
      default:
        return {
          border: 'border-gray-200',
          bg: 'bg-gray-50',
          text: 'text-gray-700',
          button: 'bg-gray-600 hover:bg-gray-700',
          badge: 'bg-gray-100 text-gray-800'
        };
    }
  };

  const formatPrice = (price: number | null, currency: string) => {
    if (price === null || price === 0) {
      return t('free');
    }

    return new Intl.NumberFormat('ar-SA', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(price);
  };

  const getButtonText = (plan: SubscriptionPlan) => {
    if (currentPlan === plan.id) {
      return t('currentPlan');
    }

    switch (plan.type) {
      case 'FREE':
        return t('selectFree');
      case 'PAID':
        return t('purchaseOnline');
      case 'OFFLINE_PAYMENT':
        return t('payOffline');
      default:
        return t('selectPlan');
    }
  };

  const getPaymentMethodIcon = (type: string) => {
    switch (type) {
      case 'PAID':
        return <CreditCard className="h-4 w-4" />;
      case 'OFFLINE_PAYMENT':
        return <Upload className="h-4 w-4" />;
      default:
        return <Zap className="h-4 w-4" />;
    }
  };

  return (
    <div className={`space-y-8 ${className}`} dir="rtl">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">
          {t('choosePlan')}
        </h2>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          {t('choosePlanDescription')}
        </p>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
        {plans.map((plan) => {
          const colors = getPlanColor(plan.type);
          const isSelected = selectedPlan === plan.id;
          const isCurrent = currentPlan === plan.id;
          
          return (
            <div
              key={plan.id}
              className={`
                relative bg-white rounded-2xl shadow-sm border-2 transition-all duration-300
                ${isSelected ? `${colors.border} shadow-lg scale-105` : 'border-gray-200 hover:border-gray-300'}
                ${plan.popular ? 'ring-2 ring-blue-500 ring-opacity-50' : ''}
              `}
            >
              {/* Popular Badge */}
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="inline-flex items-center gap-1 px-4 py-1 bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-medium rounded-full">
                    <Star className="h-3 w-3" />
                    {plan.badgeTranslations?.ar || plan.badge || t('popular')}
                  </span>
                </div>
              )}

              <div className="p-8">
                {/* Plan Header */}
                <div className="text-center mb-8">
                  <div className={`inline-flex items-center justify-center w-16 h-16 ${colors.bg} rounded-2xl mb-4`}>
                    {getPlanIcon(plan.type)}
                  </div>
                  
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">
                    {plan.nameTranslations?.ar || plan.name}
                  </h3>
                  
                  <p className="text-gray-600 text-sm">
                    {plan.descriptionTranslations?.ar || plan.description}
                  </p>
                </div>

                {/* Pricing */}
                <div className="text-center mb-8">
                  <div className="flex items-baseline justify-center gap-2">
                    {plan.originalPrice && plan.price && plan.originalPrice > plan.price && (
                      <span className="text-lg text-gray-400 line-through">
                        {formatPrice(plan.originalPrice, plan.currency)}
                      </span>
                    )}
                    <span className="text-4xl font-bold text-gray-900">
                      {formatPrice(plan.price, plan.currency)}
                    </span>
                  </div>
                  
                  {plan.price && plan.price > 0 && (
                    <p className="text-sm text-gray-500 mt-1">
                      {t('oneTimePayment')}
                    </p>
                  )}
                </div>

                {/* Features */}
                <div className="space-y-4 mb-8">
                  <h4 className="font-semibold text-gray-900 text-sm">
                    {t('features')}
                  </h4>
                  
                  <ul className="space-y-3">
                    {(plan.featuresTranslations?.ar || plan.features).map((feature, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <Check className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                        <span className="text-sm text-gray-700">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Limitations */}
                  {plan.limitations && plan.limitations.length > 0 && (
                    <div className="pt-4 border-t border-gray-100">
                      <h5 className="font-medium text-gray-700 text-xs mb-3">
                        {t('limitations')}
                      </h5>
                      <ul className="space-y-2">
                        {(plan.limitationsTranslations?.ar || plan.limitations).map((limitation, index) => (
                          <li key={index} className="flex items-start gap-3">
                            <X className="h-4 w-4 text-red-400 flex-shrink-0 mt-0.5" />
                            <span className="text-xs text-gray-500">{limitation}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Action Button */}
                <button
                  onClick={() => {
                    setSelectedPlan(plan.id);
                    onSelectPlan(plan.id, plan.type);
                  }}
                  disabled={loading || isCurrent}
                  className={`
                    w-full py-3 px-6 rounded-xl font-medium text-sm transition-all duration-200
                    flex items-center justify-center gap-2
                    ${isCurrent 
                      ? 'bg-gray-100 text-gray-500 cursor-not-allowed'
                      : `${colors.button} text-white hover:scale-105 hover:shadow-md`
                    }
                    ${loading ? 'opacity-50 cursor-not-allowed' : ''}
                  `}
                >
                  {loading && selectedPlan === plan.id ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      {t('processing')}
                    </>
                  ) : (
                    <>
                      {getPaymentMethodIcon(plan.type)}
                      {getButtonText(plan)}
                    </>
                  )}
                </button>

                {/* Payment Method Info */}
                <div className="mt-4 text-center">
                  <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
                    {plan.type === 'PAID' && (
                      <>
                        <Shield className="h-3 w-3" />
                        <span>{t('securePayment')}</span>
                      </>
                    )}
                    {plan.type === 'OFFLINE_PAYMENT' && (
                      <>
                        <Clock className="h-3 w-3" />
                        <span>{t('manualVerification')}</span>
                      </>
                    )}
                    {plan.type === 'FREE' && (
                      <>
                        <Zap className="h-3 w-3" />
                        <span>{t('instantAccess')}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Additional Information */}
      <div className="bg-gray-50 rounded-xl p-6 max-w-4xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
          <div className="space-y-2">
            <div className="inline-flex items-center justify-center w-10 h-10 bg-blue-100 rounded-lg">
              <Award className="h-5 w-5 text-blue-600" />
            </div>
            <h4 className="font-medium text-gray-900">{t('certificateIncluded')}</h4>
            <p className="text-sm text-gray-600">{t('certificateDescription')}</p>
          </div>
          
          <div className="space-y-2">
            <div className="inline-flex items-center justify-center w-10 h-10 bg-green-100 rounded-lg">
              <Clock className="h-5 w-5 text-green-600" />
            </div>
            <h4 className="font-medium text-gray-900">{t('lifetimeAccess')}</h4>
            <p className="text-sm text-gray-600">{t('lifetimeDescription')}</p>
          </div>
          
          <div className="space-y-2">
            <div className="inline-flex items-center justify-center w-10 h-10 bg-purple-100 rounded-lg">
              <Shield className="h-5 w-5 text-purple-600" />
            </div>
            <h4 className="font-medium text-gray-900">{t('moneyBack')}</h4>
            <p className="text-sm text-gray-600">{t('moneyBackDescription')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Default plans for development/testing
export const DEFAULT_SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'free-plan',
    type: 'FREE',
    name: 'خطة مجانية',
    nameTranslations: {
      ar: 'خطة مجانية',
      en: 'Free Plan'
    },
    description: 'للمتعلمين المبتدئين',
    descriptionTranslations: {
      ar: 'للمتعلمين المبتدئين',
      en: 'For beginner learners'
    },
    price: null,
    currency: 'SAR',
    features: [
      'الوصول إلى المحتوى الأساسي',
      'شهادة إتمام بسيطة',
      'دعم المجتمع'
    ],
    featuresTranslations: {
      ar: [
        'الوصول إلى المحتوى الأساسي',
        'شهادة إتمام بسيطة',
        'دعم المجتمع'
      ],
      en: [
        'Access to basic content',
        'Basic completion certificate',
        'Community support'
      ]
    },
    limitations: [
      'لا يتضمن المحتوى المتقدم',
      'دعم محدود'
    ],
    limitationsTranslations: {
      ar: [
        'لا يتضمن المحتوى المتقدم',
        'دعم محدود'
      ],
      en: [
        'No advanced content',
        'Limited support'
      ]
    }
  },
  {
    id: 'paid-plan',
    type: 'PAID',
    name: 'خطة مميزة',
    nameTranslations: {
      ar: 'خطة مميزة',
      en: 'Premium Plan'
    },
    description: 'للمتعلمين الجادين',
    descriptionTranslations: {
      ar: 'للمتعلمين الجادين',
      en: 'For serious learners'
    },
    price: 299,
    originalPrice: 399,
    currency: 'SAR',
    popular: true,
    badge: 'الأكثر شعبية',
    badgeTranslations: {
      ar: 'الأكثر شعبية',
      en: 'Most Popular'
    },
    features: [
      'الوصول إلى جميع المحتويات',
      'شهادة معتمدة احترافية',
      'دعم فني متقدم 24/7',
      'مواد إضافية وتمارين',
      'جلسات تفاعلية مباشرة'
    ],
    featuresTranslations: {
      ar: [
        'الوصول إلى جميع المحتويات',
        'شهادة معتمدة احترافية',
        'دعم فني متقدم 24/7',
        'مواد إضافية وتمارين',
        'جلسات تفاعلية مباشرة'
      ],
      en: [
        'Access to all content',
        'Professional certified certificate',
        '24/7 advanced technical support',
        'Additional materials and exercises',
        'Live interactive sessions'
      ]
    }
  },
  {
    id: 'offline-plan',
    type: 'OFFLINE_PAYMENT',
    name: 'خطة الدفع التقليدي',
    nameTranslations: {
      ar: 'خطة الدفع التقليدي',
      en: 'Offline Payment Plan'
    },
    description: 'للدفع بالطرق التقليدية',
    descriptionTranslations: {
      ar: 'للدفع بالطرق التقليدية',
      en: 'For traditional payment methods'
    },
    price: 299,
    currency: 'SAR',
    features: [
      'نفس مميزات الخطة المدفوعة',
      'الدفع عبر التحويل البنكي',
      'مراجعة يدوية للمدفوعات',
      'تأكيد الاشتراك خلال 24-48 ساعة'
    ],
    featuresTranslations: {
      ar: [
        'نفس مميزات الخطة المدفوعة',
        'الدفع عبر التحويل البنكي',
        'مراجعة يدوية للمدفوعات',
        'تأكيد الاشتراك خلال 24-48 ساعة'
      ],
      en: [
        'Same features as premium plan',
        'Payment via bank transfer',
        'Manual payment verification',
        'Subscription confirmation within 24-48 hours'
      ]
    }
  }
];