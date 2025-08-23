/**
 * Multi-language content storage and management system
 * Handles translation management using Supabase MCP server
 */

// Supported languages
export const SUPPORTED_LANGUAGES = ['ar', 'en', 'es', 'fr'] as const;
export type SupportedLanguage = typeof SUPPORTED_LANGUAGES[number];

// Default language
export const DEFAULT_LANGUAGE: SupportedLanguage = 'ar';

/**
 * Multi-language text structure
 */
export interface MultiLangText {
  ar?: string;
  en?: string;
  es?: string;
  fr?: string;
}

/**
 * Multi-language content structure for database storage
 */
export interface MultiLangContent {
  id: string;
  content_type: 'course' | 'lesson' | 'category' | 'organization' | 'testimonial' | 'cms_content';
  content_id: string; // Reference to the main content record
  field_name: string; // Which field this translation is for (title, description, etc.)
  translations: MultiLangText;
  created_at?: string;
  updated_at?: string;
  created_by?: string;
}

/**
 * Interface for content that supports translations
 */
export interface TranslatableContent {
  id: string;
  title?: MultiLangText;
  description?: MultiLangText;
  content?: MultiLangText;
  [key: string]: any;
}

/**
 * Content field configuration for translations
 */
export interface ContentFieldConfig {
  fieldName: string;
  isRequired: boolean;
  maxLength?: number;
  contentType: 'text' | 'html' | 'markdown';
  placeholder?: MultiLangText;
}

/**
 * Content type definitions with translatable fields
 */
export const CONTENT_TYPE_CONFIGS: Record<string, ContentFieldConfig[]> = {
  course: [
    {
      fieldName: 'title',
      isRequired: true,
      maxLength: 200,
      contentType: 'text',
      placeholder: {
        ar: 'عنوان الدورة',
        en: 'Course Title',
        es: 'Título del Curso',
        fr: 'Titre du Cours',
      },
    },
    {
      fieldName: 'description',
      isRequired: true,
      maxLength: 1000,
      contentType: 'html',
      placeholder: {
        ar: 'وصف تفصيلي للدورة',
        en: 'Detailed course description',
        es: 'Descripción detallada del curso',
        fr: 'Description détaillée du cours',
      },
    },
    {
      fieldName: 'syllabus',
      isRequired: false,
      contentType: 'markdown',
      placeholder: {
        ar: 'منهاج الدورة',
        en: 'Course syllabus',
        es: 'Programa del curso',
        fr: 'Programme du cours',
      },
    },
  ],
  lesson: [
    {
      fieldName: 'title',
      isRequired: true,
      maxLength: 200,
      contentType: 'text',
      placeholder: {
        ar: 'عنوان الدرس',
        en: 'Lesson Title',
        es: 'Título de la Lección',
        fr: 'Titre de la Leçon',
      },
    },
    {
      fieldName: 'content',
      isRequired: false,
      contentType: 'html',
      placeholder: {
        ar: 'محتوى الدرس',
        en: 'Lesson content',
        es: 'Contenido de la lección',
        fr: 'Contenu de la leçon',
      },
    },
  ],
  category: [
    {
      fieldName: 'name',
      isRequired: true,
      maxLength: 100,
      contentType: 'text',
      placeholder: {
        ar: 'اسم التصنيف',
        en: 'Category Name',
        es: 'Nombre de la Categoría',
        fr: 'Nom de la Catégorie',
      },
    },
    {
      fieldName: 'description',
      isRequired: false,
      maxLength: 500,
      contentType: 'text',
      placeholder: {
        ar: 'وصف التصنيف',
        en: 'Category description',
        es: 'Descripción de la categoría',
        fr: 'Description de la catégorie',
      },
    },
  ],
  organization: [
    {
      fieldName: 'name',
      isRequired: true,
      maxLength: 200,
      contentType: 'text',
      placeholder: {
        ar: 'اسم المؤسسة',
        en: 'Organization Name',
        es: 'Nombre de la Organización',
        fr: 'Nom de l\'Organisation',
      },
    },
    {
      fieldName: 'description',
      isRequired: false,
      maxLength: 1000,
      contentType: 'html',
      placeholder: {
        ar: 'وصف المؤسسة',
        en: 'Organization description',
        es: 'Descripción de la organización',
        fr: 'Description de l\'organisation',
      },
    },
  ],
  cms_content: [
    {
      fieldName: 'hero_title',
      isRequired: true,
      maxLength: 100,
      contentType: 'text',
      placeholder: {
        ar: 'العنوان الرئيسي',
        en: 'Main Title',
        es: 'Título Principal',
        fr: 'Titre Principal',
      },
    },
    {
      fieldName: 'hero_subtitle',
      isRequired: false,
      maxLength: 300,
      contentType: 'text',
      placeholder: {
        ar: 'العنوان الفرعي',
        en: 'Subtitle',
        es: 'Subtítulo',
        fr: 'Sous-titre',
      },
    },
    {
      fieldName: 'cta_button_text',
      isRequired: false,
      maxLength: 50,
      contentType: 'text',
      placeholder: {
        ar: 'نص الزر',
        en: 'Button Text',
        es: 'Texto del Botón',
        fr: 'Texte du Bouton',
      },
    },
  ],
};

/**
 * Get text in specific language with fallback
 */
export function getLocalizedText(
  multiLangText: MultiLangText | undefined | null,
  language: SupportedLanguage = DEFAULT_LANGUAGE,
  fallbackLanguage: SupportedLanguage = DEFAULT_LANGUAGE
): string {
  if (!multiLangText) return '';
  
  // Try requested language first
  if (multiLangText[language]) {
    return multiLangText[language]!;
  }
  
  // Try fallback language
  if (fallbackLanguage !== language && multiLangText[fallbackLanguage]) {
    return multiLangText[fallbackLanguage]!;
  }
  
  // Try any available language
  for (const lang of SUPPORTED_LANGUAGES) {
    if (multiLangText[lang]) {
      return multiLangText[lang]!;
    }
  }
  
  return '';
}

/**
 * Create empty multi-language text structure
 */
export function createEmptyMultiLangText(): MultiLangText {
  return {
    ar: '',
    en: '',
    es: '',
    fr: '',
  };
}

/**
 * Check if multi-language text is empty
 */
export function isMultiLangTextEmpty(multiLangText: MultiLangText): boolean {
  return !SUPPORTED_LANGUAGES.some(lang => 
    multiLangText[lang] && multiLangText[lang]!.trim().length > 0
  );
}

/**
 * Validate multi-language content
 */
export function validateMultiLangContent(
  content: MultiLangText,
  config: ContentFieldConfig,
  requiredLanguages: SupportedLanguage[] = [DEFAULT_LANGUAGE]
): { isValid: boolean; errors: Record<SupportedLanguage, string[]> } {
  const errors: Record<SupportedLanguage, string[]> = {
    ar: [],
    en: [],
    es: [],
    fr: [],
  };
  
  let isValid = true;
  
  // Check required languages
  for (const lang of requiredLanguages) {
    const text = content[lang];
    
    if (config.isRequired && (!text || text.trim().length === 0)) {
      errors[lang].push(`${config.fieldName} is required in ${lang.toUpperCase()}`);
      isValid = false;
    }
    
    if (text && config.maxLength && text.length > config.maxLength) {
      errors[lang].push(`${config.fieldName} exceeds maximum length of ${config.maxLength} characters`);
      isValid = false;
    }
  }
  
  // Check optional languages
  for (const lang of SUPPORTED_LANGUAGES) {
    if (requiredLanguages.includes(lang)) continue;
    
    const text = content[lang];
    if (text && config.maxLength && text.length > config.maxLength) {
      errors[lang].push(`${config.fieldName} exceeds maximum length of ${config.maxLength} characters`);
      isValid = false;
    }
  }
  
  return { isValid, errors };
}

/**
 * Sanitize multi-language text based on content type
 */
export function sanitizeMultiLangText(
  content: MultiLangText,
  contentType: ContentFieldConfig['contentType']
): MultiLangText {
  const sanitized: MultiLangText = {};
  
  for (const lang of SUPPORTED_LANGUAGES) {
    const text = content[lang];
    if (!text) continue;
    
    switch (contentType) {
      case 'text':
        // Strip HTML tags and normalize whitespace
        sanitized[lang] = text
          .replace(/<[^>]*>/g, '')
          .replace(/\s+/g, ' ')
          .trim();
        break;
        
      case 'html':
        // Basic HTML sanitization (in a real app, use a proper sanitizer like DOMPurify)
        sanitized[lang] = text
          .replace(/<script[^>]*>.*?<\/script>/gi, '')
          .replace(/<style[^>]*>.*?<\/style>/gi, '')
          .replace(/on\w+="[^"]*"/gi, '')
          .trim();
        break;
        
      case 'markdown':
        // Basic markdown sanitization
        sanitized[lang] = text
          .replace(/<script[^>]*>.*?<\/script>/gi, '')
          .trim();
        break;
        
      default:
        sanitized[lang] = text.trim();
    }
  }
  
  return sanitized;
}

/**
 * Convert old single-language content to multi-language format
 */
export function migrateToMultiLang(
  singleLangContent: string,
  language: SupportedLanguage = DEFAULT_LANGUAGE
): MultiLangText {
  const multiLang = createEmptyMultiLangText();
  multiLang[language] = singleLangContent;
  return multiLang;
}

/**
 * Merge partial updates into existing multi-language content
 */
export function mergeMultiLangUpdates(
  existing: MultiLangText,
  updates: Partial<MultiLangText>
): MultiLangText {
  return {
    ar: updates.ar ?? existing.ar,
    en: updates.en ?? existing.en,
    es: updates.es ?? existing.es,
    fr: updates.fr ?? existing.fr,
  };
}

/**
 * Get completion percentage for multi-language content
 */
export function getTranslationCompleteness(
  content: MultiLangText,
  requiredLanguages: SupportedLanguage[] = SUPPORTED_LANGUAGES
): { 
  percentage: number;
  completed: SupportedLanguage[];
  missing: SupportedLanguage[];
} {
  const completed = requiredLanguages.filter(lang => 
    content[lang] && content[lang]!.trim().length > 0
  );
  
  const missing = requiredLanguages.filter(lang => 
    !content[lang] || content[lang]!.trim().length === 0
  );
  
  const percentage = requiredLanguages.length > 0 
    ? Math.round((completed.length / requiredLanguages.length) * 100)
    : 0;
  
  return { percentage, completed, missing };
}

/**
 * Generate translation keys for frontend i18n
 */
export function generateI18nKeys(
  contentType: string,
  fieldName: string,
  contentId?: string
): {
  baseKey: string;
  langKeys: Record<SupportedLanguage, string>;
} {
  const baseKey = contentId 
    ? `${contentType}.${contentId}.${fieldName}`
    : `${contentType}.${fieldName}`;
  
  const langKeys: Record<SupportedLanguage, string> = {
    ar: `${baseKey}.ar`,
    en: `${baseKey}.en`,
    es: `${baseKey}.es`,
    fr: `${baseKey}.fr`,
  };
  
  return { baseKey, langKeys };
}

/**
 * Auto-translate text using external service (placeholder)
 * In a real application, this would integrate with Google Translate, DeepL, etc.
 */
export async function autoTranslate(
  text: string,
  fromLanguage: SupportedLanguage,
  toLanguage: SupportedLanguage
): Promise<string> {
  // This is a placeholder implementation
  // In production, integrate with translation services like:
  // - Google Translate API
  // - DeepL API
  // - Azure Translator
  
  console.log(`Auto-translate from ${fromLanguage} to ${toLanguage}: ${text}`);
  
  // Return original text with a note for now
  return `[Auto-translated from ${fromLanguage}] ${text}`;
}

/**
 * Batch auto-translate multi-language content
 */
export async function autoTranslateContent(
  content: MultiLangText,
  sourceLanguage: SupportedLanguage,
  targetLanguages: SupportedLanguage[]
): Promise<MultiLangText> {
  const sourceText = content[sourceLanguage];
  if (!sourceText) {
    throw new Error(`Source text in ${sourceLanguage} is empty`);
  }
  
  const result = { ...content };
  
  for (const targetLang of targetLanguages) {
    if (targetLang === sourceLanguage) continue;
    
    try {
      result[targetLang] = await autoTranslate(sourceText, sourceLanguage, targetLang);
    } catch (error) {
      console.warn(`Failed to auto-translate to ${targetLang}:`, error);
      // Keep existing translation if auto-translation fails
    }
  }
  
  return result;
}

/**
 * Export translations for external translation services
 */
export function exportTranslations(
  contents: Array<{
    id: string;
    type: string;
    fieldName: string;
    translations: MultiLangText;
  }>,
  sourceLanguage: SupportedLanguage = DEFAULT_LANGUAGE,
  targetLanguages: SupportedLanguage[]
): Array<{
  key: string;
  source: string;
  translations: Record<SupportedLanguage, string>;
}> {
  return contents.map(item => ({
    key: `${item.type}.${item.id}.${item.fieldName}`,
    source: item.translations[sourceLanguage] || '',
    translations: targetLanguages.reduce((acc, lang) => {
      acc[lang] = item.translations[lang] || '';
      return acc;
    }, {} as Record<SupportedLanguage, string>),
  }));
}

/**
 * Import translations from external translation services
 */
export function importTranslations(
  translationData: Array<{
    key: string;
    translations: Record<SupportedLanguage, string>;
  }>
): Map<string, MultiLangText> {
  const importMap = new Map<string, MultiLangText>();
  
  for (const item of translationData) {
    const multiLang: MultiLangText = {};
    
    for (const lang of SUPPORTED_LANGUAGES) {
      if (item.translations[lang]) {
        multiLang[lang] = item.translations[lang];
      }
    }
    
    importMap.set(item.key, multiLang);
  }
  
  return importMap;
}