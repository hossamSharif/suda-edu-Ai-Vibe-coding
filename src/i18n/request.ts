import {notFound} from 'next/navigation';
import {getRequestConfig} from 'next-intl/server';
 
// Can be imported from a shared config
export const locales = ['ar', 'en'] as const;
export const defaultLocale = 'ar' as const;
 
export default getRequestConfig(async ({requestLocale}) => {
  // Get the locale from the request
  let locale = await requestLocale;
  
  // Handle the case where locale might still be undefined
  if (!locale) {
    locale = defaultLocale;
  }
  
  // Validate that the incoming `locale` parameter is valid
  if (!locales.includes(locale as any)) {
    locale = defaultLocale;
  }

  try {
    // Optimized message loading with direct imports
    let messages;
    if (locale === 'ar') {
      messages = (await import('../../messages/ar.json')).default;
    } else if (locale === 'en') {
      messages = (await import('../../messages/en.json')).default;
    } else {
      // Fallback to Arabic if something goes wrong
      messages = (await import('../../messages/ar.json')).default;
    }
    
    return {
      messages,
      locale,
      timeZone: 'Asia/Riyadh',
      now: new Date()
    };
  } catch (error) {
    // Silent fallback for production performance
    if (process.env.NODE_ENV === 'development') {
      console.error('Failed to load i18n messages:', error);
    }
    
    // Fallback to basic messages
    return {
      messages: {},
      locale: defaultLocale,
      timeZone: 'Asia/Riyadh', 
      now: new Date()
    };
  }
});