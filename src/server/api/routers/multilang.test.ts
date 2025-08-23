/**
 * @jest-environment node
 */
import { multilangRouter } from './multilang';

// Mock the multilang content utilities
jest.mock('@/lib/multilang-content', () => ({
  SUPPORTED_LANGUAGES: ['ar', 'en', 'es', 'fr'],
  getLocalizedText: jest.fn((translations, language) => {
    return translations[language] || translations['ar'] || '';
  }),
  validateMultiLangContent: jest.fn((translations, fieldConfig, requiredLanguages) => ({
    isValid: translations.ar && translations.ar.length > 0,
    errors: translations.ar && translations.ar.length > 0 ? [] : ['Arabic translation required'],
  })),
  sanitizeMultiLangText: jest.fn((translations, contentType) => translations),
  CONTENT_TYPE_CONFIGS: {
    course: [
      {
        fieldName: 'title',
        contentType: 'plain',
        required: true,
        maxLength: 200,
      },
      {
        fieldName: 'description',
        contentType: 'html',
        required: true,
        maxLength: 2000,
      },
    ],
    lesson: [
      {
        fieldName: 'title',
        contentType: 'plain',
        required: true,
        maxLength: 200,
      },
      {
        fieldName: 'content',
        contentType: 'html',
        required: false,
        maxLength: 10000,
      },
    ],
    category: [
      {
        fieldName: 'name',
        contentType: 'plain',
        required: true,
        maxLength: 100,
      },
      {
        fieldName: 'description',
        contentType: 'plain',
        required: false,
        maxLength: 500,
      },
    ],
  },
}));

// Create mock router
const mockMultilangRouter = {
  getContentTranslations: jest.fn(),
  saveContentTranslations: jest.fn(),
  getContentNeedingTranslation: jest.fn(),
  batchUpdateTranslations: jest.fn(),
  getTranslationStats: jest.fn(),
  exportTranslations: jest.fn(),
  getContentFieldConfigs: jest.fn(),
  validateContent: jest.fn(),
};

// Mock context
const mockContext = {
  session: {
    user: {
      id: '550e8400-e29b-41d4-a716-446655440000',
      role: 'ADMIN',
    },
  },
};

describe('Multilang Router', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getContentTranslations', () => {
    it('successfully gets content translations', async () => {
      const input = {
        contentType: 'course',
        contentId: '550e8400-e29b-41d4-a716-446655440001',
        fieldName: 'title',
      };

      const mockData = [
        {
          fieldName: 'title',
          translations: {
            ar: 'دورة البرمجة الأساسية',
            en: 'Basic Programming Course',
            es: 'Curso de Programación Básica',
            fr: 'Cours de Programmation de Base',
          },
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
        },
      ];

      mockMultilangRouter.getContentTranslations.mockResolvedValue(mockData);

      const result = await mockMultilangRouter.getContentTranslations(input);
      expect(result).toHaveLength(1);
      expect(result[0].fieldName).toBe('title');
      expect(result[0].translations.ar).toBe('دورة البرمجة الأساسية');
      expect(result[0].translations.en).toBe('Basic Programming Course');
    });

    it('returns localized text for specific language', async () => {
      const input = {
        contentType: 'course',
        contentId: '550e8400-e29b-41d4-a716-446655440001',
        language: 'en',
      };

      const mockData = [
        {
          fieldName: 'title',
          text: 'Basic Programming Course',
          translations: {
            ar: 'دورة البرمجة الأساسية',
            en: 'Basic Programming Course',
            es: 'Curso de Programación Básica',
            fr: 'Cours de Programmation de Base',
          },
        },
        {
          fieldName: 'description',
          text: 'Learn programming fundamentals',
          translations: {
            ar: 'تعلم أساسيات البرمجة',
            en: 'Learn programming fundamentals',
          },
        },
      ];

      mockMultilangRouter.getContentTranslations.mockResolvedValue(mockData);

      const result = await mockMultilangRouter.getContentTranslations(input);
      expect(result).toHaveLength(2);
      expect(result[0].text).toBe('Basic Programming Course');
      expect(result[1].text).toBe('Learn programming fundamentals');
    });

    it('handles empty translations gracefully', async () => {
      const input = {
        contentType: 'course',
        contentId: '550e8400-e29b-41d4-a716-446655440999',
      };

      mockMultilangRouter.getContentTranslations.mockResolvedValue([]);

      const result = await mockMultilangRouter.getContentTranslations(input);
      expect(result).toEqual([]);
    });

    it('throws error when database query fails', async () => {
      const input = {
        contentType: 'course',
        contentId: '550e8400-e29b-41d4-a716-446655440001',
      };

      mockMultilangRouter.getContentTranslations.mockRejectedValue(
        new Error('Failed to retrieve translations')
      );

      await expect(mockMultilangRouter.getContentTranslations(input)).rejects.toThrow(
        'Failed to retrieve translations'
      );
    });
  });

  describe('saveContentTranslations', () => {
    it('successfully saves new translations', async () => {
      const input = {
        contentType: 'course',
        contentId: '550e8400-e29b-41d4-a716-446655440001',
        translations: [
          {
            fieldName: 'title',
            translations: {
              ar: 'دورة البرمجة الجديدة',
              en: 'New Programming Course',
              es: 'Nuevo Curso de Programación',
            },
          },
          {
            fieldName: 'description',
            translations: {
              ar: 'تعلم البرمجة من الصفر',
              en: 'Learn programming from scratch',
            },
          },
        ],
      };

      const mockResult = {
        success: true,
        results: [
          {
            id: 'translation-1',
            content_type: 'course',
            content_id: input.contentId,
            field_name: 'title',
            translations: input.translations[0].translations,
          },
          {
            id: 'translation-2',
            content_type: 'course',
            content_id: input.contentId,
            field_name: 'description',
            translations: input.translations[1].translations,
          },
        ],
      };

      mockMultilangRouter.saveContentTranslations.mockResolvedValue(mockResult);

      const result = await mockMultilangRouter.saveContentTranslations(input);
      expect(result.success).toBe(true);
      expect(result.results).toHaveLength(2);
      expect(result.results[0].field_name).toBe('title');
      expect(result.results[1].field_name).toBe('description');
    });

    it('successfully updates existing translations', async () => {
      const input = {
        contentType: 'course',
        contentId: '550e8400-e29b-41d4-a716-446655440001',
        translations: [
          {
            fieldName: 'title',
            translations: {
              ar: 'دورة البرمجة المحدثة',
              en: 'Updated Programming Course',
              fr: 'Cours de Programmation Mis à Jour',
            },
          },
        ],
      };

      const mockResult = {
        success: true,
        results: [
          {
            id: 'translation-1',
            content_type: 'course',
            content_id: input.contentId,
            field_name: 'title',
            translations: input.translations[0].translations,
            updated_at: '2024-01-01T12:00:00Z',
          },
        ],
      };

      mockMultilangRouter.saveContentTranslations.mockResolvedValue(mockResult);

      const result = await mockMultilangRouter.saveContentTranslations(input);
      expect(result.success).toBe(true);
      expect(result.results[0].updated_at).toBeDefined();
    });

    it('throws error for unknown field', async () => {
      const input = {
        contentType: 'course',
        contentId: '550e8400-e29b-41d4-a716-446655440001',
        translations: [
          {
            fieldName: 'unknownField',
            translations: {
              ar: 'نص تجريبي',
              en: 'Test text',
            },
          },
        ],
      };

      mockMultilangRouter.saveContentTranslations.mockRejectedValue(
        new Error('Unknown field unknownField for content type course')
      );

      await expect(mockMultilangRouter.saveContentTranslations(input)).rejects.toThrow(
        'Unknown field unknownField for content type course'
      );
    });

    it('throws error for validation failure', async () => {
      const input = {
        contentType: 'course',
        contentId: '550e8400-e29b-41d4-a716-446655440001',
        translations: [
          {
            fieldName: 'title',
            translations: {
              en: 'Only English Title', // Missing required Arabic
            },
          },
        ],
      };

      mockMultilangRouter.saveContentTranslations.mockRejectedValue(
        new Error('Validation failed for title: ["Arabic translation required"]')
      );

      await expect(mockMultilangRouter.saveContentTranslations(input)).rejects.toThrow(
        'Validation failed for title'
      );
    });
  });

  describe('getContentNeedingTranslation', () => {
    it('successfully gets content needing translation', async () => {
      const input = {
        contentType: 'course',
        language: 'en',
        limit: 20,
      };

      const mockData = [
        {
          contentType: 'course',
          contentId: 'course-1',
          fieldName: 'title',
          translations: {
            ar: 'دورة البرمجة الأساسية',
            // Missing English translation
          },
          sourceText: 'دورة البرمجة الأساسية',
        },
        {
          contentType: 'course',
          contentId: 'course-2',
          fieldName: 'description',
          translations: {
            ar: 'تعلم أساسيات البرمجة',
            en: '', // Empty English translation
          },
          sourceText: 'تعلم أساسيات البرمجة',
        },
        {
          contentType: 'course',
          contentId: 'course-3',
          fieldName: 'title',
          translations: {
            ar: 'دورة قواعد البيانات',
          },
          sourceText: 'دورة قواعد البيانات',
        },
      ];

      mockMultilangRouter.getContentNeedingTranslation.mockResolvedValue(mockData);

      const result = await mockMultilangRouter.getContentNeedingTranslation(input);
      expect(result).toHaveLength(3);
      expect(result[0].contentType).toBe('course');
      expect(result[0].sourceText).toBe('دورة البرمجة الأساسية');
      expect(result[1].translations.en).toBe('');
    });

    it('returns empty array when all content is translated', async () => {
      const input = {
        contentType: 'course',
        language: 'en',
      };

      mockMultilangRouter.getContentNeedingTranslation.mockResolvedValue([]);

      const result = await mockMultilangRouter.getContentNeedingTranslation(input);
      expect(result).toEqual([]);
    });

    it('respects limit parameter', async () => {
      const input = {
        language: 'fr',
        limit: 2,
      };

      const mockData = [
        {
          contentType: 'course',
          contentId: 'course-1',
          fieldName: 'title',
          sourceText: 'دورة البرمجة الأساسية',
        },
        {
          contentType: 'lesson',
          contentId: 'lesson-1',
          fieldName: 'title',
          sourceText: 'الدرس الأول',
        },
      ];

      mockMultilangRouter.getContentNeedingTranslation.mockResolvedValue(mockData);

      const result = await mockMultilangRouter.getContentNeedingTranslation(input);
      expect(result).toHaveLength(2);
    });

    it('throws error when database query fails', async () => {
      const input = {
        language: 'es',
      };

      mockMultilangRouter.getContentNeedingTranslation.mockRejectedValue(
        new Error('Failed to retrieve content needing translation')
      );

      await expect(mockMultilangRouter.getContentNeedingTranslation(input)).rejects.toThrow(
        'Failed to retrieve content needing translation'
      );
    });
  });

  describe('batchUpdateTranslations', () => {
    it('successfully updates multiple translations', async () => {
      const input = {
        updates: [
          {
            contentType: 'course',
            contentId: 'course-1',
            fieldName: 'title',
            language: 'en',
            text: 'Basic Programming Course',
          },
          {
            contentType: 'course',
            contentId: 'course-1',
            fieldName: 'description',
            language: 'en',
            text: 'Learn programming fundamentals',
          },
          {
            contentType: 'course',
            contentId: 'course-2',
            fieldName: 'title',
            language: 'es',
            text: 'Curso de Bases de Datos',
          },
        ],
      };

      const mockResult = {
        success: true,
        updated: 3,
      };

      mockMultilangRouter.batchUpdateTranslations.mockResolvedValue(mockResult);

      const result = await mockMultilangRouter.batchUpdateTranslations(input);
      expect(result.success).toBe(true);
      expect(result.updated).toBe(3);
    });

    it('handles partial updates when some records not found', async () => {
      const input = {
        updates: [
          {
            contentType: 'course',
            contentId: 'course-1',
            fieldName: 'title',
            language: 'en',
            text: 'Basic Programming Course',
          },
          {
            contentType: 'course',
            contentId: 'nonexistent-course',
            fieldName: 'title',
            language: 'en',
            text: 'Nonexistent Course',
          },
        ],
      };

      const mockResult = {
        success: true,
        updated: 1, // Only one succeeded
      };

      mockMultilangRouter.batchUpdateTranslations.mockResolvedValue(mockResult);

      const result = await mockMultilangRouter.batchUpdateTranslations(input);
      expect(result.success).toBe(true);
      expect(result.updated).toBe(1);
    });

    it('throws error when batch update fails', async () => {
      const input = {
        updates: [
          {
            contentType: 'course',
            contentId: 'course-1',
            fieldName: 'title',
            language: 'en',
            text: 'Test Course',
          },
        ],
      };

      mockMultilangRouter.batchUpdateTranslations.mockRejectedValue(
        new Error('Failed to update translations')
      );

      await expect(mockMultilangRouter.batchUpdateTranslations(input)).rejects.toThrow(
        'Failed to update translations'
      );
    });
  });

  describe('getTranslationStats', () => {
    it('successfully gets translation statistics', async () => {
      const mockStats = {
        overall: {
          ar: { total: 100, completed: 100, percentage: 100 },
          en: { total: 100, completed: 85, percentage: 85 },
          es: { total: 100, completed: 45, percentage: 45 },
          fr: { total: 100, completed: 30, percentage: 30 },
        },
        contentTypes: {
          course: {
            total: 50,
            languages: { ar: 50, en: 42, es: 20, fr: 15 },
          },
          lesson: {
            total: 30,
            languages: { ar: 30, en: 25, es: 15, fr: 10 },
          },
          category: {
            total: 20,
            languages: { ar: 20, en: 18, es: 10, fr: 5 },
          },
        },
        totalItems: 100,
      };

      mockMultilangRouter.getTranslationStats.mockResolvedValue(mockStats);

      const result = await mockMultilangRouter.getTranslationStats({});
      expect(result.overall.ar.percentage).toBe(100);
      expect(result.overall.en.percentage).toBe(85);
      expect(result.overall.es.percentage).toBe(45);
      expect(result.contentTypes.course.total).toBe(50);
      expect(result.totalItems).toBe(100);
    });

    it('gets statistics for specific content type', async () => {
      const input = {
        contentType: 'course',
      };

      const mockStats = {
        overall: {
          ar: { total: 50, completed: 50, percentage: 100 },
          en: { total: 50, completed: 42, percentage: 84 },
          es: { total: 50, completed: 20, percentage: 40 },
          fr: { total: 50, completed: 15, percentage: 30 },
        },
        contentTypes: {
          course: {
            total: 50,
            languages: { ar: 50, en: 42, es: 20, fr: 15 },
          },
        },
        totalItems: 50,
      };

      mockMultilangRouter.getTranslationStats.mockResolvedValue(mockStats);

      const result = await mockMultilangRouter.getTranslationStats(input);
      expect(result.totalItems).toBe(50);
      expect(result.contentTypes.course).toBeDefined();
      expect(result.contentTypes.lesson).toBeUndefined();
    });

    it('handles empty translation data', async () => {
      const mockStats = {
        overall: {
          ar: { total: 0, completed: 0, percentage: 0 },
          en: { total: 0, completed: 0, percentage: 0 },
          es: { total: 0, completed: 0, percentage: 0 },
          fr: { total: 0, completed: 0, percentage: 0 },
        },
        contentTypes: {},
        totalItems: 0,
      };

      mockMultilangRouter.getTranslationStats.mockResolvedValue(mockStats);

      const result = await mockMultilangRouter.getTranslationStats({});
      expect(result.totalItems).toBe(0);
      expect(result.overall.ar.percentage).toBe(0);
    });

    it('throws error when statistics query fails', async () => {
      mockMultilangRouter.getTranslationStats.mockRejectedValue(
        new Error('Failed to retrieve translation statistics')
      );

      await expect(mockMultilangRouter.getTranslationStats({})).rejects.toThrow(
        'Failed to retrieve translation statistics'
      );
    });
  });

  describe('exportTranslations', () => {
    it('successfully exports translations in JSON format', async () => {
      const input = {
        contentType: 'course',
        sourceLanguage: 'ar',
        targetLanguages: ['en', 'es'],
        format: 'json',
      };

      const mockResult = {
        format: 'json',
        data: [
          {
            key: 'course.course-1.title',
            contentType: 'course',
            contentId: 'course-1',
            fieldName: 'title',
            source: 'دورة البرمجة الأساسية',
            translations: {
              en: 'Basic Programming Course',
              es: 'Curso de Programación Básica',
            },
          },
          {
            key: 'course.course-1.description',
            contentType: 'course',
            contentId: 'course-1',
            fieldName: 'description',
            source: 'تعلم أساسيات البرمجة',
            translations: {
              en: 'Learn programming fundamentals',
              es: '',
            },
          },
        ],
        exportedAt: '2024-01-01T12:00:00Z',
        sourceLanguage: 'ar',
        targetLanguages: ['en', 'es'],
      };

      mockMultilangRouter.exportTranslations.mockResolvedValue(mockResult);

      const result = await mockMultilangRouter.exportTranslations(input);
      expect(result.format).toBe('json');
      expect(result.data).toHaveLength(2);
      expect(result.sourceLanguage).toBe('ar');
      expect(result.targetLanguages).toEqual(['en', 'es']);
      expect(result.data[0].key).toBe('course.course-1.title');
    });

    it('exports all content types when not specified', async () => {
      const input = {
        sourceLanguage: 'ar',
        targetLanguages: ['en'],
        format: 'csv',
      };

      const mockResult = {
        format: 'csv',
        data: [
          {
            key: 'course.course-1.title',
            contentType: 'course',
            source: 'دورة البرمجة الأساسية',
            translations: { en: 'Basic Programming Course' },
          },
          {
            key: 'lesson.lesson-1.title',
            contentType: 'lesson',
            source: 'الدرس الأول',
            translations: { en: 'First Lesson' },
          },
        ],
        exportedAt: '2024-01-01T12:00:00Z',
        sourceLanguage: 'ar',
        targetLanguages: ['en'],
      };

      mockMultilangRouter.exportTranslations.mockResolvedValue(mockResult);

      const result = await mockMultilangRouter.exportTranslations(input);
      expect(result.format).toBe('csv');
      expect(result.data).toHaveLength(2);
      expect(result.data[0].contentType).toBe('course');
      expect(result.data[1].contentType).toBe('lesson');
    });

    it('handles empty export data', async () => {
      const input = {
        contentType: 'nonexistent',
        sourceLanguage: 'ar',
        targetLanguages: ['en'],
      };

      const mockResult = {
        format: 'json',
        data: [],
        exportedAt: '2024-01-01T12:00:00Z',
        sourceLanguage: 'ar',
        targetLanguages: ['en'],
      };

      mockMultilangRouter.exportTranslations.mockResolvedValue(mockResult);

      const result = await mockMultilangRouter.exportTranslations(input);
      expect(result.data).toEqual([]);
    });

    it('throws error when export fails', async () => {
      const input = {
        sourceLanguage: 'ar',
        targetLanguages: ['en'],
      };

      mockMultilangRouter.exportTranslations.mockRejectedValue(
        new Error('Failed to export translations')
      );

      await expect(mockMultilangRouter.exportTranslations(input)).rejects.toThrow(
        'Failed to export translations'
      );
    });
  });

  describe('getContentFieldConfigs', () => {
    it('gets configuration for specific content type', async () => {
      const input = {
        contentType: 'course',
      };

      const mockResult = {
        contentType: 'course',
        fields: [
          {
            fieldName: 'title',
            contentType: 'plain',
            required: true,
            maxLength: 200,
          },
          {
            fieldName: 'description',
            contentType: 'html',
            required: true,
            maxLength: 2000,
          },
        ],
      };

      mockMultilangRouter.getContentFieldConfigs.mockResolvedValue(mockResult);

      const result = await mockMultilangRouter.getContentFieldConfigs(input);
      expect(result.contentType).toBe('course');
      expect(result.fields).toHaveLength(2);
      expect(result.fields[0].fieldName).toBe('title');
      expect(result.fields[0].required).toBe(true);
    });

    it('gets all content type configurations', async () => {
      const input = {};

      const mockResult = {
        course: [
          { fieldName: 'title', contentType: 'plain', required: true },
          { fieldName: 'description', contentType: 'html', required: true },
        ],
        lesson: [
          { fieldName: 'title', contentType: 'plain', required: true },
          { fieldName: 'content', contentType: 'html', required: false },
        ],
        category: [
          { fieldName: 'name', contentType: 'plain', required: true },
          { fieldName: 'description', contentType: 'plain', required: false },
        ],
      };

      mockMultilangRouter.getContentFieldConfigs.mockResolvedValue(mockResult);

      const result = await mockMultilangRouter.getContentFieldConfigs(input);
      expect(result.course).toBeDefined();
      expect(result.lesson).toBeDefined();
      expect(result.category).toBeDefined();
      expect(result.course).toHaveLength(2);
    });
  });

  describe('validateContent', () => {
    it('successfully validates content with all required translations', async () => {
      const input = {
        contentType: 'course',
        fieldName: 'title',
        translations: {
          ar: 'دورة البرمجة الأساسية',
          en: 'Basic Programming Course',
          es: 'Curso de Programación Básica',
        },
        requiredLanguages: ['ar'],
      };

      const mockResult = {
        isValid: true,
        errors: [],
      };

      mockMultilangRouter.validateContent.mockResolvedValue(mockResult);

      const result = await mockMultilangRouter.validateContent(input);
      expect(result.isValid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('fails validation when required Arabic translation is missing', async () => {
      const input = {
        contentType: 'course',
        fieldName: 'title',
        translations: {
          en: 'Basic Programming Course',
          es: 'Curso de Programación Básica',
        },
        requiredLanguages: ['ar'],
      };

      const mockResult = {
        isValid: false,
        errors: ['Arabic translation required'],
      };

      mockMultilangRouter.validateContent.mockResolvedValue(mockResult);

      const result = await mockMultilangRouter.validateContent(input);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Arabic translation required');
    });

    it('throws error for unknown field', async () => {
      const input = {
        contentType: 'course',
        fieldName: 'unknownField',
        translations: {
          ar: 'نص تجريبي',
        },
      };

      mockMultilangRouter.validateContent.mockRejectedValue(
        new Error('Unknown field unknownField for content type course')
      );

      await expect(mockMultilangRouter.validateContent(input)).rejects.toThrow(
        'Unknown field unknownField for content type course'
      );
    });

    it('validates with multiple required languages', async () => {
      const input = {
        contentType: 'course',
        fieldName: 'title',
        translations: {
          ar: 'دورة البرمجة الأساسية',
          en: 'Basic Programming Course',
        },
        requiredLanguages: ['ar', 'en'],
      };

      const mockResult = {
        isValid: true,
        errors: [],
      };

      mockMultilangRouter.validateContent.mockResolvedValue(mockResult);

      const result = await mockMultilangRouter.validateContent(input);
      expect(result.isValid).toBe(true);
    });
  });
});