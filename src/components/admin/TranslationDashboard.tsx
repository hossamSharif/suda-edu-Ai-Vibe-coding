'use client';

/**
 * Translation management dashboard for admins
 * Provides overview of translation status and bulk management tools
 */

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { 
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from '@/lib/multilang-content';
import { useTranslationManagement } from '@/hooks/useMultiLangContent';

const LANGUAGE_INFO = {
  ar: { name: 'العربية', flag: '🇸🇦', nativeName: 'العربية' },
  en: { name: 'English', flag: '🇺🇸', nativeName: 'English' },
  es: { name: 'Español', flag: '🇪🇸', nativeName: 'Español' },
  fr: { name: 'Français', flag: '🇫🇷', nativeName: 'Français' },
};

const CONTENT_TYPE_LABELS = {
  course: 'Courses',
  lesson: 'Lessons', 
  category: 'Categories',
  organization: 'Organizations',
  testimonial: 'Testimonials',
  cms_content: 'CMS Content',
};

export function TranslationDashboard() {
  const t = useTranslations('admin.translations');
  const [selectedContentType, setSelectedContentType] = useState<string>('all');
  const [selectedLanguage, setSelectedLanguage] = useState<SupportedLanguage>('en');
  
  const {
    stats,
    refetchStats,
    getContentNeedingTranslation,
    handleExport,
    isExporting,
  } = useTranslationManagement();

  // Get content needing translation for selected language
  const { data: needingTranslation, isLoading: isLoadingContent } = 
    getContentNeedingTranslation(
      selectedLanguage,
      selectedContentType === 'all' ? undefined : selectedContentType as any
    );

  const handleExportTranslations = async () => {
    try {
      await handleExport({
        contentType: selectedContentType === 'all' ? undefined : selectedContentType as any,
        sourceLanguage: 'ar',
        targetLanguages: [selectedLanguage],
        format: 'json',
      });
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  if (!stats) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
          <div className="h-64 bg-gray-200 rounded-lg"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {t('dashboard.title')}
          </h1>
          <p className="text-gray-600 mt-1">
            {t('dashboard.subtitle')}
          </p>
        </div>
        
        <button
          onClick={() => refetchStats()}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          {t('refresh')}
        </button>
      </div>

      {/* Language Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {SUPPORTED_LANGUAGES.map((language) => {
          const langStats = stats.overall[language];
          const langInfo = LANGUAGE_INFO[language];
          
          return (
            <div key={language} className="bg-white p-6 rounded-lg border border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <span className="text-2xl">{langInfo.flag}</span>
                  <div>
                    <h3 className="font-semibold text-gray-900">{langInfo.name}</h3>
                    <p className="text-sm text-gray-600">{langInfo.nativeName}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-gray-900">
                    {langStats.percentage}%
                  </div>
                  <div className="text-sm text-gray-500">
                    {langStats.completed}/{langStats.total}
                  </div>
                </div>
              </div>
              
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all ${
                    langStats.percentage >= 80 ? 'bg-green-500' :
                    langStats.percentage >= 50 ? 'bg-yellow-500' :
                    'bg-red-500'
                  }`}
                  style={{ width: `${langStats.percentage}%` }}
                ></div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Content Type Breakdown */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          {t('contentTypeBreakdown')}
        </h2>
        
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 px-3 text-sm font-medium text-gray-700">
                  {t('contentType')}
                </th>
                <th className="text-center py-2 px-3 text-sm font-medium text-gray-700">
                  {t('total')}
                </th>
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <th key={lang} className="text-center py-2 px-3 text-sm font-medium text-gray-700">
                    <div className="flex items-center justify-center space-x-1">
                      <span>{LANGUAGE_INFO[lang].flag}</span>
                      <span>{lang.toUpperCase()}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {Object.entries(stats.contentTypes).map(([contentType, data]) => (
                <tr key={contentType}>
                  <td className="py-3 px-3 text-sm text-gray-900">
                    {CONTENT_TYPE_LABELS[contentType as keyof typeof CONTENT_TYPE_LABELS] || contentType}
                  </td>
                  <td className="py-3 px-3 text-center text-sm text-gray-900 font-medium">
                    {(data as any).total}
                  </td>
                  {SUPPORTED_LANGUAGES.map((lang) => {
                    const completed = (data as any).languages[lang];
                    const total = (data as any).total;
                    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
                    
                    return (
                      <td key={lang} className="py-3 px-3 text-center">
                        <div className="flex flex-col items-center">
                          <span className="text-sm text-gray-900">
                            {completed}/{total}
                          </span>
                          <span className={`text-xs ${
                            percentage >= 80 ? 'text-green-600' :
                            percentage >= 50 ? 'text-yellow-600' :
                            'text-red-600'
                          }`}>
                            ({percentage}%)
                          </span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Translation Management Tools */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          {t('managementTools')}
        </h2>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Export Tools */}
          <div className="space-y-4">
            <h3 className="font-medium text-gray-900">{t('exportTools')}</h3>
            
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('contentType')}
                </label>
                <select
                  value={selectedContentType}
                  onChange={(e) => setSelectedContentType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">{t('allContentTypes')}</option>
                  {Object.entries(CONTENT_TYPE_LABELS).map(([type, label]) => (
                    <option key={type} value={type}>{label}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('targetLanguage')}
                </label>
                <select
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value as SupportedLanguage)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {SUPPORTED_LANGUAGES.filter(lang => lang !== 'ar').map((language) => (
                    <option key={language} value={language}>
                      {LANGUAGE_INFO[language].flag} {LANGUAGE_INFO[language].name}
                    </option>
                  ))}
                </select>
              </div>
              
              <button
                onClick={handleExportTranslations}
                disabled={isExporting}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isExporting ? t('exporting') : t('exportTranslations')}
              </button>
            </div>
          </div>

          {/* Content Needing Translation */}
          <div className="space-y-4">
            <h3 className="font-medium text-gray-900">
              {t('needingTranslation', { 
                language: LANGUAGE_INFO[selectedLanguage].name 
              })}
            </h3>
            
            <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg">
              {isLoadingContent ? (
                <div className="p-4 text-center text-gray-500">
                  {t('loading')}
                </div>
              ) : needingTranslation && needingTranslation.length > 0 ? (
                <div className="divide-y divide-gray-200">
                  {needingTranslation.slice(0, 10).map((item, index) => (
                    <div key={index} className="p-3">
                      <div className="flex items-center justify-between">
                        <div className="text-sm">
                          <div className="font-medium text-gray-900">
                            {item.contentType} - {item.fieldName}
                          </div>
                          <div className="text-gray-600 truncate" style={{ maxWidth: '200px' }}>
                            {item.sourceText}
                          </div>
                        </div>
                        <span className="px-2 py-1 text-xs bg-yellow-100 text-yellow-800 rounded">
                          {t('pending')}
                        </span>
                      </div>
                    </div>
                  ))}
                  {needingTranslation.length > 10 && (
                    <div className="p-3 text-center text-sm text-gray-500">
                      {t('andMore', { count: needingTranslation.length - 10 })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 text-center text-gray-500">
                  {t('allTranslationsComplete')}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}