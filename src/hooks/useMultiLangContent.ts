/**
 * React hook for managing multi-language content
 * Provides utilities for fetching, editing, and displaying localized content
 */

import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { api } from '@/lib/api';
import {
  type SupportedLanguage,
  type MultiLangText,
  getLocalizedText,
  getTranslationCompleteness,
} from '@/lib/multilang-content';

export interface UseMultiLangContentOptions {
  contentType: 'course' | 'lesson' | 'category' | 'organization' | 'testimonial' | 'cms_content';
  contentId: string;
  fieldName?: string;
  fallbackLanguage?: SupportedLanguage;
}

export function useMultiLangContent({
  contentType,
  contentId,
  fieldName,
  fallbackLanguage = 'ar',
}: UseMultiLangContentOptions) {
  const locale = useLocale() as SupportedLanguage;
  const [translations, setTranslations] = useState<MultiLangText>({});

  // Fetch translations
  const { 
    data: translationsData, 
    isLoading,
    error,
    refetch,
  } = api.multilang.getContentTranslations.useQuery({
    contentType,
    contentId,
    fieldName,
  });

  // Update local state when data changes
  useEffect(() => {
    if (translationsData && Array.isArray(translationsData)) {
      const translationMap: Record<string, MultiLangText> = {};
      
      for (const item of translationsData) {
        if ('fieldName' in item && 'translations' in item) {
          translationMap[item.fieldName] = item.translations;
        }
      }
      
      if (fieldName && translationMap[fieldName]) {
        setTranslations(translationMap[fieldName]);
      } else if (!fieldName) {
        // If no specific field requested, return the first translation
        const firstField = Object.keys(translationMap)[0];
        if (firstField) {
          setTranslations(translationMap[firstField]);
        }
      }
    }
  }, [translationsData, fieldName]);

  // Get text in current locale
  const getText = (customTranslations?: MultiLangText) => {
    const source = customTranslations || translations;
    return getLocalizedText(source, locale, fallbackLanguage);
  };

  // Get text in specific language
  const getTextInLanguage = (language: SupportedLanguage, customTranslations?: MultiLangText) => {
    const source = customTranslations || translations;
    return getLocalizedText(source, language, fallbackLanguage);
  };

  // Get all translations
  const getAllTranslations = () => translations;

  // Get translation completeness
  const getCompleteness = (customTranslations?: MultiLangText) => {
    const source = customTranslations || translations;
    return getTranslationCompleteness(source);
  };

  // Check if content exists in current language
  const hasCurrentLanguage = () => {
    return !!(translations[locale] && translations[locale]!.trim().length > 0);
  };

  // Check if content exists in any language
  const hasAnyLanguage = () => {
    return Object.values(translations).some(text => text && text.trim().length > 0);
  };

  return {
    // Data
    translations,
    isLoading,
    error,
    
    // Text getters
    getText,
    getTextInLanguage,
    getAllTranslations,
    
    // Status checkers
    hasCurrentLanguage,
    hasAnyLanguage,
    getCompleteness,
    
    // Current locale
    currentLocale: locale,
    fallbackLanguage,
    
    // Refetch function
    refetch,
  };
}

/**
 * Hook for managing multiple fields of multi-language content
 */
export interface UseMultiLangFieldsOptions {
  contentType: 'course' | 'lesson' | 'category' | 'organization' | 'testimonial' | 'cms_content';
  contentId: string;
  fallbackLanguage?: SupportedLanguage;
}

export function useMultiLangFields({
  contentType,
  contentId,
  fallbackLanguage = 'ar',
}: UseMultiLangFieldsOptions) {
  const locale = useLocale() as SupportedLanguage;
  const [fieldsData, setFieldsData] = useState<Record<string, MultiLangText>>({});

  // Fetch all translations for the content
  const { 
    data: translationsData, 
    isLoading,
    error,
    refetch,
  } = api.multilang.getContentTranslations.useQuery({
    contentType,
    contentId,
  });

  // Update local state when data changes
  useEffect(() => {
    if (translationsData && Array.isArray(translationsData)) {
      const translationMap: Record<string, MultiLangText> = {};
      
      for (const item of translationsData) {
        if ('fieldName' in item && 'translations' in item) {
          translationMap[item.fieldName] = item.translations;
        }
      }
      
      setFieldsData(translationMap);
    }
  }, [translationsData]);

  // Get text for a specific field
  const getFieldText = (fieldName: string, language?: SupportedLanguage) => {
    const fieldTranslations = fieldsData[fieldName];
    if (!fieldTranslations) return '';
    
    const targetLanguage = language || locale;
    return getLocalizedText(fieldTranslations, targetLanguage, fallbackLanguage);
  };

  // Get all translations for a field
  const getFieldTranslations = (fieldName: string) => {
    return fieldsData[fieldName] || {};
  };

  // Get completeness for all fields
  const getAllCompleteness = () => {
    const completeness: Record<string, ReturnType<typeof getTranslationCompleteness>> = {};
    
    for (const [fieldName, translations] of Object.entries(fieldsData)) {
      completeness[fieldName] = getTranslationCompleteness(translations);
    }
    
    return completeness;
  };

  // Get overall completeness across all fields
  const getOverallCompleteness = () => {
    const allFields = Object.keys(fieldsData);
    if (allFields.length === 0) return { percentage: 0, completed: [], missing: [] };

    let totalTranslations = 0;
    let completedTranslations = 0;

    for (const fieldName of allFields) {
      const fieldCompleteness = getTranslationCompleteness(fieldsData[fieldName]);
      totalTranslations += 4; // 4 supported languages
      completedTranslations += fieldCompleteness.completed.length;
    }

    const percentage = totalTranslations > 0 ? Math.round((completedTranslations / totalTranslations) * 100) : 0;
    
    return { 
      percentage,
      totalFields: allFields.length,
      totalTranslations,
      completedTranslations,
    };
  };

  // Check if a field has content in current language
  const fieldHasCurrentLanguage = (fieldName: string) => {
    const fieldTranslations = fieldsData[fieldName];
    return !!(fieldTranslations?.[locale] && fieldTranslations[locale]!.trim().length > 0);
  };

  // Get list of available fields
  const getAvailableFields = () => {
    return Object.keys(fieldsData);
  };

  return {
    // Data
    fieldsData,
    isLoading,
    error,
    
    // Field-specific getters
    getFieldText,
    getFieldTranslations,
    fieldHasCurrentLanguage,
    getAvailableFields,
    
    // Completeness analysis
    getAllCompleteness,
    getOverallCompleteness,
    
    // Current locale
    currentLocale: locale,
    fallbackLanguage,
    
    // Refetch function
    refetch,
  };
}

/**
 * Hook for admin translation management
 */
export function useTranslationManagement() {
  const [stats, setStats] = useState<any>(null);

  // Get translation statistics
  const { data: translationStats, refetch: refetchStats } = api.multilang.getTranslationStats.useQuery({});

  useEffect(() => {
    if (translationStats) {
      setStats(translationStats);
    }
  }, [translationStats]);

  // Get content needing translation
  const getContentNeedingTranslation = (
    language: SupportedLanguage,
    contentType?: 'course' | 'lesson' | 'category' | 'organization' | 'testimonial' | 'cms_content'
  ) => {
    return api.multilang.getContentNeedingTranslation.useQuery({
      language,
      contentType,
      limit: 50,
    });
  };

  // Export translations
  const exportTranslations = api.multilang.exportTranslations.useMutation();

  // Batch update translations
  const batchUpdateTranslations = api.multilang.batchUpdateTranslations.useMutation({
    onSuccess: () => {
      refetchStats();
    },
  });

  const handleExport = async (options: {
    contentType?: 'course' | 'lesson' | 'category' | 'organization' | 'testimonial' | 'cms_content';
    sourceLanguage?: SupportedLanguage;
    targetLanguages: SupportedLanguage[];
    format?: 'json' | 'csv';
  }) => {
    try {
      const result = await exportTranslations.mutateAsync(options);
      
      // Create downloadable file
      const dataStr = JSON.stringify(result.data, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `translations-${Date.now()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      URL.revokeObjectURL(url);
      
      return result;
    } catch (error) {
      console.error('Export failed:', error);
      throw error;
    }
  };

  return {
    // Statistics
    stats,
    refetchStats,
    
    // Content management
    getContentNeedingTranslation,
    
    // Batch operations
    handleExport,
    batchUpdateTranslations,
    
    // Loading states
    isExporting: exportTranslations.isLoading,
    isUpdating: batchUpdateTranslations.isLoading,
  };
}