'use client';

/**
 * Multi-language content editor component
 * Provides interface for editing content in multiple languages with validation
 */

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { 
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
  type MultiLangText,
  type ContentFieldConfig,
  getLocalizedText,
  getTranslationCompleteness,
} from '@/lib/multilang-content';
import { api } from '@/lib/api';

interface MultiLangEditorProps {
  contentType: 'course' | 'lesson' | 'category' | 'organization' | 'testimonial' | 'cms_content';
  contentId: string;
  fieldName: string;
  initialTranslations?: MultiLangText;
  onSave?: (translations: MultiLangText) => void;
  className?: string;
  required?: boolean;
  disabled?: boolean;
}

const LANGUAGE_LABELS = {
  ar: { name: 'العربية', flag: '🇸🇦', dir: 'rtl' },
  en: { name: 'English', flag: '🇺🇸', dir: 'ltr' },
  es: { name: 'Español', flag: '🇪🇸', dir: 'ltr' },
  fr: { name: 'Français', flag: '🇫🇷', dir: 'ltr' },
};

export function MultiLangEditor({
  contentType,
  contentId,
  fieldName,
  initialTranslations,
  onSave,
  className = '',
  required = false,
  disabled = false,
}: MultiLangEditorProps) {
  const t = useTranslations('admin.multilang');
  const [translations, setTranslations] = useState<MultiLangText>(initialTranslations || {});
  const [activeLanguage, setActiveLanguage] = useState<SupportedLanguage>('ar');
  const [fieldConfig, setFieldConfig] = useState<ContentFieldConfig | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<SupportedLanguage, string[]>>({
    ar: [], en: [], es: [], fr: [],
  });

  // Get field configuration
  const { data: configs } = api.multilang.getContentFieldConfigs.useQuery({
    contentType,
  });

  useEffect(() => {
    if (configs && typeof configs === 'object' && 'fields' in configs) {
      const config = configs.fields.find((f: any) => f.fieldName === fieldName);
      setFieldConfig(config || null);
    }
  }, [configs, fieldName]);

  // Validate content mutation
  const validateMutation = api.multilang.validateContent.useMutation();

  // Save translations mutation
  const saveMutation = api.multilang.saveContentTranslations.useMutation({
    onSuccess: () => {
      setIsSaving(false);
      onSave?.(translations);
    },
    onError: (error) => {
      setIsSaving(false);
      console.error('Failed to save translations:', error);
    },
  });

  const handleTextChange = (language: SupportedLanguage, value: string) => {
    const newTranslations = { ...translations, [language]: value };
    setTranslations(newTranslations);
    
    // Clear errors for this language
    setErrors(prev => ({
      ...prev,
      [language]: [],
    }));
  };

  const handleSave = async () => {
    if (!fieldConfig) return;

    setIsSaving(true);

    try {
      // Validate content
      const validation = await validateMutation.mutateAsync({
        contentType,
        fieldName,
        translations,
        requiredLanguages: required ? ['ar'] : [],
      });

      if (!validation.isValid) {
        setErrors(validation.errors);
        setIsSaving(false);
        return;
      }

      // Save translations
      await saveMutation.mutateAsync({
        contentType,
        contentId,
        translations: [{
          fieldName,
          translations,
        }],
      });
    } catch (error) {
      setIsSaving(false);
      console.error('Failed to save:', error);
    }
  };

  const getCompleteness = () => {
    return getTranslationCompleteness(translations, SUPPORTED_LANGUAGES);
  };

  const completeness = getCompleteness();

  if (!fieldConfig) {
    return (
      <div className="animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
        <div className="h-32 bg-gray-200 rounded"></div>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header with completeness indicator */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <h3 className="text-lg font-medium text-gray-900">
            {t('fieldTitle', { field: fieldConfig.fieldName })}
          </h3>
          {required && <span className="text-red-500">*</span>}
        </div>
        
        <div className="flex items-center space-x-3">
          {/* Completeness indicator */}
          <div className="flex items-center space-x-2">
            <div className="text-sm text-gray-600">
              {completeness.completed.length}/{SUPPORTED_LANGUAGES.length} languages
            </div>
            <div className="w-20 bg-gray-200 rounded-full h-2">
              <div 
                className="bg-green-500 h-2 rounded-full transition-all"
                style={{ width: `${completeness.percentage}%` }}
              ></div>
            </div>
            <span className="text-sm font-medium text-gray-700">
              {completeness.percentage}%
            </span>
          </div>
          
          {/* Save button */}
          <button
            onClick={handleSave}
            disabled={isSaving || disabled}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? t('saving') : t('save')}
          </button>
        </div>
      </div>

      {/* Language tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8" aria-label="Tabs">
          {SUPPORTED_LANGUAGES.map((language) => {
            const isActive = activeLanguage === language;
            const hasContent = translations[language] && translations[language]!.trim().length > 0;
            const hasErrors = errors[language].length > 0;
            
            return (
              <button
                key={language}
                onClick={() => setActiveLanguage(language)}
                className={`
                  py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap flex items-center space-x-2
                  ${isActive
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }
                  ${hasErrors ? 'text-red-500 border-red-500' : ''}
                `}
              >
                <span>{LANGUAGE_LABELS[language].flag}</span>
                <span>{LANGUAGE_LABELS[language].name}</span>
                {hasContent && (
                  <span className="inline-block w-2 h-2 bg-green-500 rounded-full"></span>
                )}
                {hasErrors && (
                  <span className="inline-block w-2 h-2 bg-red-500 rounded-full"></span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Content editor */}
      <div className="space-y-4">
        {SUPPORTED_LANGUAGES.map((language) => {
          if (language !== activeLanguage) return null;
          
          const langConfig = LANGUAGE_LABELS[language];
          const currentValue = translations[language] || '';
          const placeholder = fieldConfig.placeholder?.[language] || '';
          const langErrors = errors[language] || [];
          
          return (
            <div key={language} className="space-y-2">
              {/* Language header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-2xl">{langConfig.flag}</span>
                  <span className="font-medium text-gray-900">{langConfig.name}</span>
                  <span className="text-sm text-gray-500" dir={langConfig.dir}>
                    ({language.toUpperCase()})
                  </span>
                </div>
                
                {fieldConfig.maxLength && (
                  <div className={`text-sm ${
                    currentValue.length > fieldConfig.maxLength 
                      ? 'text-red-500' 
                      : 'text-gray-500'
                  }`}>
                    {currentValue.length}/{fieldConfig.maxLength}
                  </div>
                )}
              </div>

              {/* Text input/textarea */}
              {fieldConfig.contentType === 'text' ? (
                <input
                  type="text"
                  value={currentValue}
                  onChange={(e) => handleTextChange(language, e.target.value)}
                  placeholder={placeholder}
                  disabled={disabled}
                  dir={langConfig.dir}
                  className={`
                    w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent
                    ${langErrors.length > 0 ? 'border-red-500' : ''}
                    ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}
                  `}
                  maxLength={fieldConfig.maxLength}
                />
              ) : (
                <textarea
                  value={currentValue}
                  onChange={(e) => handleTextChange(language, e.target.value)}
                  placeholder={placeholder}
                  disabled={disabled}
                  dir={langConfig.dir}
                  rows={fieldConfig.contentType === 'html' || fieldConfig.contentType === 'markdown' ? 8 : 4}
                  className={`
                    w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-vertical
                    ${langErrors.length > 0 ? 'border-red-500' : ''}
                    ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}
                  `}
                  maxLength={fieldConfig.maxLength}
                />
              )}

              {/* Errors */}
              {langErrors.length > 0 && (
                <div className="text-sm text-red-600 space-y-1">
                  {langErrors.map((error, index) => (
                    <div key={index}>{error}</div>
                  ))}
                </div>
              )}

              {/* Content type hint */}
              {fieldConfig.contentType === 'html' && (
                <div className="text-xs text-gray-500">
                  {t('htmlSupported')}
                </div>
              )}
              {fieldConfig.contentType === 'markdown' && (
                <div className="text-xs text-gray-500">
                  {t('markdownSupported')}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Missing translations warning */}
      {completeness.missing.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <span className="text-yellow-500 text-xl">⚠️</span>
            <div>
              <h4 className="text-sm font-medium text-yellow-800">
                {t('missingTranslations')}
              </h4>
              <div className="text-sm text-yellow-700 mt-1">
                {t('missingLanguages', { 
                  languages: completeness.missing
                    .map(lang => LANGUAGE_LABELS[lang].name)
                    .join(', ')
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}