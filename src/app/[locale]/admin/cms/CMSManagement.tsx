'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { 
  Layout, 
  Globe, 
  Star, 
  MessageSquare, 
  BarChart3, 
  Save,
  Plus,
  Edit,
  Trash2,
  Eye,
  RefreshCw
} from 'lucide-react';
import { api } from '@/lib/api';

// Tab types for the CMS interface
type CMSTab = 'hero' | 'featured' | 'testimonials' | 'stats';

interface CMSManagementProps {}

export function CMSManagement({}: CMSManagementProps) {
  const t = useTranslations('admin.cms');
  const [activeTab, setActiveTab] = useState<CMSTab>('hero');

  // Get landing page content
  const { 
    data: landingContent, 
    isLoading, 
    refetch 
  } = api.cms.getLandingPageContent.useQuery();

  const tabs = [
    {
      id: 'hero' as CMSTab,
      label: t('tabs.hero'),
      icon: Layout,
      description: t('tabs.heroDescription'),
    },
    {
      id: 'featured' as CMSTab,
      label: t('tabs.featured'),
      icon: Star,
      description: t('tabs.featuredDescription'),
    },
    {
      id: 'testimonials' as CMSTab,
      label: t('tabs.testimonials'),
      icon: MessageSquare,
      description: t('tabs.testimonialsDescription'),
    },
    {
      id: 'stats' as CMSTab,
      label: t('tabs.stats'),
      icon: BarChart3,
      description: t('tabs.statsDescription'),
    },
  ];

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="flex justify-between items-center">
          <div className="h-8 bg-gray-200 rounded w-64"></div>
          <div className="h-10 bg-gray-200 rounded w-32"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-gray-200 rounded"></div>
          ))}
        </div>
        <div className="h-96 bg-gray-200 rounded"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {t('title')}
          </h1>
          <p className="text-gray-600">
            {t('description')}
          </p>
        </div>
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <button
            onClick={() => refetch()}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4 mr-2 rtl:ml-2 rtl:mr-0" />
            {t('refresh')}
          </button>
          <button
            onClick={() => window.open('/', '_blank')}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            <Eye className="w-4 h-4 mr-2 rtl:ml-2 rtl:mr-0" />
            {t('preview')}
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Globe className="w-5 h-5 text-blue-600" />
            </div>
            <div className="ml-4 rtl:mr-4 rtl:ml-0">
              <p className="text-sm font-medium text-gray-600">{t('overview.totalVisitors')}</p>
              <p className="text-2xl font-bold text-gray-900">
                {landingContent?.platformStats?.total_students?.toLocaleString() || '0'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <Layout className="w-5 h-5 text-green-600" />
            </div>
            <div className="ml-4 rtl:mr-4 rtl:ml-0">
              <p className="text-sm font-medium text-gray-600">{t('overview.totalCourses')}</p>
              <p className="text-2xl font-bold text-gray-900">
                {landingContent?.platformStats?.total_courses?.toLocaleString() || '0'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Star className="w-5 h-5 text-yellow-600" />
            </div>
            <div className="ml-4 rtl:mr-4 rtl:ml-0">
              <p className="text-sm font-medium text-gray-600">{t('overview.featuredCourses')}</p>
              <p className="text-2xl font-bold text-gray-900">
                {landingContent?.featuredCourses?.length || '0'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <MessageSquare className="w-5 h-5 text-purple-600" />
            </div>
            <div className="ml-4 rtl:mr-4 rtl:ml-0">
              <p className="text-sm font-medium text-gray-600">{t('overview.testimonials')}</p>
              <p className="text-2xl font-bold text-gray-900">
                {landingContent?.testimonials?.length || '0'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex" aria-label="Tabs">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    flex-1 py-4 px-6 text-center border-b-2 font-medium text-sm transition-colors
                    ${isActive
                      ? 'border-blue-500 text-blue-600 bg-blue-50'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }
                  `}
                >
                  <div className="flex items-center justify-center space-x-2 rtl:space-x-reverse">
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1 hidden sm:block">
                    {tab.description}
                  </p>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'hero' && (
            <HeroContentEditor 
              heroContent={landingContent?.heroContent}
              onUpdate={() => refetch()}
            />
          )}
          {activeTab === 'featured' && (
            <FeaturedCoursesManager 
              featuredCourses={landingContent?.featuredCourses || []}
              onUpdate={() => refetch()}
            />
          )}
          {activeTab === 'testimonials' && (
            <TestimonialsManager 
              testimonials={landingContent?.testimonials || []}
              onUpdate={() => refetch()}
            />
          )}
          {activeTab === 'stats' && (
            <StatsManager 
              platformStats={landingContent?.platformStats}
              onUpdate={() => refetch()}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// Hero Content Editor Component
function HeroContentEditor({ heroContent, onUpdate }: { 
  heroContent: any; 
  onUpdate: () => void; 
}) {
  const t = useTranslations('admin.cms.hero');
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    title: heroContent?.title || '',
    subtitle: heroContent?.subtitle || '',
    description: heroContent?.description || '',
    ctaButtonText: heroContent?.cta_button_text || '',
    ctaButtonUrl: heroContent?.cta_button_url || '',
    backgroundImage: heroContent?.background_image || '',
  });

  const updateHeroMutation = api.cms.updateHeroContent.useMutation({
    onSuccess: () => {
      setIsEditing(false);
      onUpdate();
    },
  });

  const handleSave = () => {
    updateHeroMutation.mutate({
      title: formData.title,
      subtitle: formData.subtitle,
      description: formData.description,
      ctaButtonText: formData.ctaButtonText,
      ctaButtonUrl: formData.ctaButtonUrl,
      backgroundImage: formData.backgroundImage,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900">{t('title')}</h3>
        <div className="flex space-x-3 rtl:space-x-reverse">
          {isEditing ? (
            <>
              <button
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                disabled={updateHeroMutation.isPending}
              >
                {t('cancel')}
              </button>
              <button
                onClick={handleSave}
                disabled={updateHeroMutation.isPending}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {updateHeroMutation.isPending ? (
                  <RefreshCw className="w-4 h-4 mr-2 rtl:ml-2 rtl:mr-0 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2 rtl:ml-2 rtl:mr-0" />
                )}
                {t('save')}
              </button>
            </>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
            >
              <Edit className="w-4 h-4 mr-2 rtl:ml-2 rtl:mr-0" />
              {t('edit')}
            </button>
          )}
        </div>
      </div>

      {isEditing ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('fields.title')}
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                placeholder={t('placeholders.title')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('fields.subtitle')}
              </label>
              <input
                type="text"
                value={formData.subtitle}
                onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                placeholder={t('placeholders.subtitle')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('fields.description')}
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                placeholder={t('placeholders.description')}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('fields.ctaButtonText')}
              </label>
              <input
                type="text"
                value={formData.ctaButtonText}
                onChange={(e) => setFormData({ ...formData, ctaButtonText: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                placeholder={t('placeholders.ctaButtonText')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('fields.ctaButtonUrl')}
              </label>
              <input
                type="url"
                value={formData.ctaButtonUrl}
                onChange={(e) => setFormData({ ...formData, ctaButtonUrl: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                placeholder={t('placeholders.ctaButtonUrl')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('fields.backgroundImage')}
              </label>
              <input
                type="url"
                value={formData.backgroundImage}
                onChange={(e) => setFormData({ ...formData, backgroundImage: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                placeholder={t('placeholders.backgroundImage')}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-gray-50 rounded-lg p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">{t('fields.title')}</h4>
              <p className="text-gray-600 mb-4">{heroContent?.title || t('noContent')}</p>
              
              <h4 className="font-medium text-gray-900 mb-2">{t('fields.subtitle')}</h4>
              <p className="text-gray-600 mb-4">{heroContent?.subtitle || t('noContent')}</p>
              
              <h4 className="font-medium text-gray-900 mb-2">{t('fields.description')}</h4>
              <p className="text-gray-600">{heroContent?.description || t('noContent')}</p>
            </div>

            <div>
              <h4 className="font-medium text-gray-900 mb-2">{t('fields.ctaButtonText')}</h4>
              <p className="text-gray-600 mb-4">{heroContent?.cta_button_text || t('noContent')}</p>
              
              <h4 className="font-medium text-gray-900 mb-2">{t('fields.ctaButtonUrl')}</h4>
              <p className="text-gray-600 mb-4">{heroContent?.cta_button_url || t('noContent')}</p>
              
              <h4 className="font-medium text-gray-900 mb-2">{t('fields.backgroundImage')}</h4>
              <p className="text-gray-600">{heroContent?.background_image || t('noContent')}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Placeholder components for other tabs
function FeaturedCoursesManager({ featuredCourses, onUpdate }: { 
  featuredCourses: any[]; 
  onUpdate: () => void; 
}) {
  const t = useTranslations('admin.cms.featured');
  
  return (
    <div className="text-center py-12">
      <Star className="w-16 h-16 text-gray-400 mx-auto mb-4" />
      <h3 className="text-lg font-medium text-gray-900 mb-2">
        {t('title')}
      </h3>
      <p className="text-gray-500 mb-6">
        {t('description')}
      </p>
      <p className="text-sm text-gray-400">
        Currently showing {featuredCourses.length} featured courses
      </p>
    </div>
  );
}

function TestimonialsManager({ testimonials, onUpdate }: { 
  testimonials: any[]; 
  onUpdate: () => void; 
}) {
  const t = useTranslations('admin.cms.testimonials');
  
  return (
    <div className="text-center py-12">
      <MessageSquare className="w-16 h-16 text-gray-400 mx-auto mb-4" />
      <h3 className="text-lg font-medium text-gray-900 mb-2">
        {t('title')}
      </h3>
      <p className="text-gray-500 mb-6">
        {t('description')}
      </p>
      <p className="text-sm text-gray-400">
        Currently showing {testimonials.length} testimonials
      </p>
    </div>
  );
}

function StatsManager({ platformStats, onUpdate }: { 
  platformStats: any; 
  onUpdate: () => void; 
}) {
  const t = useTranslations('admin.cms.stats');
  
  return (
    <div className="text-center py-12">
      <BarChart3 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
      <h3 className="text-lg font-medium text-gray-900 mb-2">
        {t('title')}
      </h3>
      <p className="text-gray-500 mb-6">
        {t('description')}
      </p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm text-gray-600">Students</p>
          <p className="text-xl font-bold text-gray-900">
            {platformStats?.total_students || 0}
          </p>
        </div>
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm text-gray-600">Courses</p>
          <p className="text-xl font-bold text-gray-900">
            {platformStats?.total_courses || 0}
          </p>
        </div>
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm text-gray-600">Organizations</p>
          <p className="text-xl font-bold text-gray-900">
            {platformStats?.total_organizations || 0}
          </p>
        </div>
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm text-gray-600">Certificates</p>
          <p className="text-xl font-bold text-gray-900">
            {platformStats?.total_certificates || 0}
          </p>
        </div>
      </div>
    </div>
  );
}