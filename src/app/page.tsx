import { redirect } from 'next/navigation';
import { defaultLocale } from '@/i18n/request';

// This page only renders when the user visits `/` without a locale
export default function RootPage() {
  redirect(`/${defaultLocale}`);
}