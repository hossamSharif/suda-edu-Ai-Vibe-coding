/**
 * tRPC router for multi-language content management
 * Uses Supabase MCP server for all database operations
 */

import { z } from 'zod';
import { createTRPCRouter, adminProcedure, publicProcedure, protectedProcedure } from '../trpc';
import { 
  SUPPORTED_LANGUAGES, 
  type SupportedLanguage,
  type MultiLangText,
  getLocalizedText,
  validateMultiLangContent,
  sanitizeMultiLangText,
  CONTENT_TYPE_CONFIGS,
} from '@/lib/multilang-content';

// Validation schemas
const MultiLangTextSchema = z.object({
  ar: z.string().optional(),
  en: z.string().optional(),
  es: z.string().optional(),
  fr: z.string().optional(),
});

const SupportedLanguageSchema = z.enum(['ar', 'en', 'es', 'fr']);

const ContentTypeSchema = z.enum(['course', 'lesson', 'category', 'organization', 'testimonial', 'cms_content']);

export const multilangRouter = createTRPCRouter({
  // Get translations for a specific content item
  getContentTranslations: publicProcedure
    .input(z.object({
      contentType: ContentTypeSchema,
      contentId: z.string(),
      fieldName: z.string().optional(),
      language: SupportedLanguageSchema.optional(),
    }))
    .query(async ({ input }) => {
      const { mcp__supabase__read_records } = global as any;
      
      try {
        const filter: any = {
          content_type: input.contentType,
          content_id: input.contentId,
        };
        
        if (input.fieldName) {
          filter.field_name = input.fieldName;
        }
        
        const response = await mcp__supabase__read_records({
          table: 'content_translations',
          filter,
        });
        
        const translations = response?.data || [];
        
        // If specific language requested, return localized text
        if (input.language && translations.length > 0) {
          return translations.map((t: any) => ({
            fieldName: t.field_name,
            text: getLocalizedText(t.translations, input.language),
            translations: t.translations,
          }));
        }
        
        return translations.map((t: any) => ({
          fieldName: t.field_name,
          translations: t.translations,
          createdAt: t.created_at,
          updatedAt: t.updated_at,
        }));
      } catch (error) {
        console.error('Failed to get content translations:', error);
        throw new Error('Failed to retrieve translations');
      }
    }),

  // Save translations for content
  saveContentTranslations: adminProcedure
    .input(z.object({
      contentType: ContentTypeSchema,
      contentId: z.string(),
      translations: z.array(z.object({
        fieldName: z.string(),
        translations: MultiLangTextSchema,
      })),
    }))
    .mutation(async ({ input, ctx }) => {
      const { mcp__supabase__create_record, mcp__supabase__update_record, mcp__supabase__read_records } = global as any;
      
      try {
        const results = [];
        
        for (const translation of input.translations) {
          const { fieldName, translations } = translation;
          
          // Get content type configuration
          const contentConfig = CONTENT_TYPE_CONFIGS[input.contentType];
          const fieldConfig = contentConfig?.find(c => c.fieldName === fieldName);
          
          if (!fieldConfig) {
            throw new Error(`Unknown field ${fieldName} for content type ${input.contentType}`);
          }
          
          // Validate translations
          const validation = validateMultiLangContent(
            translations,
            fieldConfig,
            ['ar'] // Arabic is required
          );
          
          if (!validation.isValid) {
            throw new Error(`Validation failed for ${fieldName}: ${JSON.stringify(validation.errors)}`);
          }
          
          // Sanitize content
          const sanitizedTranslations = sanitizeMultiLangText(translations, fieldConfig.contentType);
          
          // Check if translation record exists
          const existingResponse = await mcp__supabase__read_records({
            table: 'content_translations',
            filter: {
              content_type: input.contentType,
              content_id: input.contentId,
              field_name: fieldName,
            },
          });
          
          const existing = existingResponse?.data?.[0];
          
          let result;
          if (existing) {
            // Update existing translation
            result = await mcp__supabase__update_record({
              table: 'content_translations',
              filter: { id: existing.id },
              data: {
                translations: sanitizedTranslations,
                updated_at: new Date().toISOString(),
              },
            });
          } else {
            // Create new translation
            result = await mcp__supabase__create_record({
              table: 'content_translations',
              data: {
                content_type: input.contentType,
                content_id: input.contentId,
                field_name: fieldName,
                translations: sanitizedTranslations,
                created_by: ctx.session.user.id,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              },
            });
          }
          
          results.push(result);
        }
        
        return {
          success: true,
          results,
        };
      } catch (error) {
        console.error('Failed to save content translations:', error);
        throw new Error('Failed to save translations');
      }
    }),

  // Get all content needing translation
  getContentNeedingTranslation: adminProcedure
    .input(z.object({
      contentType: ContentTypeSchema.optional(),
      language: SupportedLanguageSchema,
      limit: z.number().optional().default(50),
    }))
    .query(async ({ input }) => {
      const { mcp__supabase__read_records } = global as any;
      
      try {
        const filter: any = {};
        if (input.contentType) {
          filter.content_type = input.contentType;
        }
        
        const response = await mcp__supabase__read_records({
          table: 'content_translations',
          filter,
          select: ['*'],
        });
        
        const translations = response?.data || [];
        
        // Filter content that doesn't have translation for the requested language
        const needingTranslation = translations.filter((t: any) => 
          !t.translations[input.language] || 
          t.translations[input.language].trim().length === 0
        );
        
        return needingTranslation.slice(0, input.limit).map((t: any) => ({
          contentType: t.content_type,
          contentId: t.content_id,
          fieldName: t.field_name,
          translations: t.translations,
          sourceText: getLocalizedText(t.translations, 'ar'), // Default source language
        }));
      } catch (error) {
        console.error('Failed to get content needing translation:', error);
        throw new Error('Failed to retrieve content needing translation');
      }
    }),

  // Batch update translations
  batchUpdateTranslations: adminProcedure
    .input(z.object({
      updates: z.array(z.object({
        contentType: ContentTypeSchema,
        contentId: z.string(),
        fieldName: z.string(),
        language: SupportedLanguageSchema,
        text: z.string(),
      })),
    }))
    .mutation(async ({ input, ctx }) => {
      const { mcp__supabase__read_records, mcp__supabase__update_record } = global as any;
      
      try {
        const results = [];
        
        for (const update of input.updates) {
          // Get existing translation
          const existingResponse = await mcp__supabase__read_records({
            table: 'content_translations',
            filter: {
              content_type: update.contentType,
              content_id: update.contentId,
              field_name: update.fieldName,
            },
          });
          
          const existing = existingResponse?.data?.[0];
          if (!existing) {
            console.warn(`Translation record not found for ${update.contentType}:${update.contentId}:${update.fieldName}`);
            continue;
          }
          
          // Update the specific language
          const updatedTranslations = {
            ...existing.translations,
            [update.language]: update.text,
          };
          
          const result = await mcp__supabase__update_record({
            table: 'content_translations',
            filter: { id: existing.id },
            data: {
              translations: updatedTranslations,
              updated_at: new Date().toISOString(),
            },
          });
          
          results.push(result);
        }
        
        return {
          success: true,
          updated: results.length,
        };
      } catch (error) {
        console.error('Failed to batch update translations:', error);
        throw new Error('Failed to update translations');
      }
    }),

  // Get translation statistics
  getTranslationStats: adminProcedure
    .input(z.object({
      contentType: ContentTypeSchema.optional(),
    }))
    .query(async ({ input }) => {
      const { mcp__supabase__read_records } = global as any;
      
      try {
        const filter: any = {};
        if (input.contentType) {
          filter.content_type = input.contentType;
        }
        
        const response = await mcp__supabase__read_records({
          table: 'content_translations',
          filter,
        });
        
        const translations = response?.data || [];
        
        // Calculate statistics for each language
        const stats: Record<SupportedLanguage, {
          total: number;
          completed: number;
          percentage: number;
        }> = {
          ar: { total: 0, completed: 0, percentage: 0 },
          en: { total: 0, completed: 0, percentage: 0 },
          es: { total: 0, completed: 0, percentage: 0 },
          fr: { total: 0, completed: 0, percentage: 0 },
        };
        
        for (const lang of SUPPORTED_LANGUAGES) {
          stats[lang].total = translations.length;
          stats[lang].completed = translations.filter((t: any) => 
            t.translations[lang] && t.translations[lang].trim().length > 0
          ).length;
          stats[lang].percentage = stats[lang].total > 0 
            ? Math.round((stats[lang].completed / stats[lang].total) * 100)
            : 0;
        }
        
        // Content type breakdown
        const contentTypeBreakdown: Record<string, any> = {};
        for (const translation of translations) {
          const contentType = translation.content_type;
          if (!contentTypeBreakdown[contentType]) {
            contentTypeBreakdown[contentType] = {
              total: 0,
              languages: {
                ar: 0, en: 0, es: 0, fr: 0,
              },
            };
          }
          
          contentTypeBreakdown[contentType].total++;
          for (const lang of SUPPORTED_LANGUAGES) {
            if (translation.translations[lang] && translation.translations[lang].trim().length > 0) {
              contentTypeBreakdown[contentType].languages[lang]++;
            }
          }
        }
        
        return {
          overall: stats,
          contentTypes: contentTypeBreakdown,
          totalItems: translations.length,
        };
      } catch (error) {
        console.error('Failed to get translation statistics:', error);
        throw new Error('Failed to retrieve translation statistics');
      }
    }),

  // Export translations for external services
  exportTranslations: adminProcedure
    .input(z.object({
      contentType: ContentTypeSchema.optional(),
      sourceLanguage: SupportedLanguageSchema.default('ar'),
      targetLanguages: z.array(SupportedLanguageSchema),
      format: z.enum(['json', 'csv']).default('json'),
    }))
    .query(async ({ input }) => {
      const { mcp__supabase__read_records } = global as any;
      
      try {
        const filter: any = {};
        if (input.contentType) {
          filter.content_type = input.contentType;
        }
        
        const response = await mcp__supabase__read_records({
          table: 'content_translations',
          filter,
        });
        
        const translations = response?.data || [];
        
        const exportData = translations.map((t: any) => ({
          key: `${t.content_type}.${t.content_id}.${t.field_name}`,
          contentType: t.content_type,
          contentId: t.content_id,
          fieldName: t.field_name,
          source: t.translations[input.sourceLanguage] || '',
          translations: input.targetLanguages.reduce((acc: any, lang) => {
            acc[lang] = t.translations[lang] || '';
            return acc;
          }, {}),
        }));
        
        return {
          format: input.format,
          data: exportData,
          exportedAt: new Date().toISOString(),
          sourceLanguage: input.sourceLanguage,
          targetLanguages: input.targetLanguages,
        };
      } catch (error) {
        console.error('Failed to export translations:', error);
        throw new Error('Failed to export translations');
      }
    }),

  // Get content field configurations
  getContentFieldConfigs: publicProcedure
    .input(z.object({
      contentType: ContentTypeSchema.optional(),
    }))
    .query(async ({ input }) => {
      if (input.contentType) {
        return {
          contentType: input.contentType,
          fields: CONTENT_TYPE_CONFIGS[input.contentType] || [],
        };
      }
      
      return CONTENT_TYPE_CONFIGS;
    }),
    
  // Validate multi-language content
  validateContent: protectedProcedure
    .input(z.object({
      contentType: ContentTypeSchema,
      fieldName: z.string(),
      translations: MultiLangTextSchema,
      requiredLanguages: z.array(SupportedLanguageSchema).optional().default(['ar']),
    }))
    .query(async ({ input }) => {
      const contentConfig = CONTENT_TYPE_CONFIGS[input.contentType];
      const fieldConfig = contentConfig?.find(c => c.fieldName === input.fieldName);
      
      if (!fieldConfig) {
        throw new Error(`Unknown field ${input.fieldName} for content type ${input.contentType}`);
      }
      
      return validateMultiLangContent(
        input.translations,
        fieldConfig,
        input.requiredLanguages
      );
    }),
});