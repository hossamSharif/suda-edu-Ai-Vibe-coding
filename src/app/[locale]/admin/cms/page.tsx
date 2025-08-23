import { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { CMSManagement } from './CMSManagement';

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin.cms' });

  return {
    title: t('title'),
    description: t('description'),
  };
}

export default async function CMSPage({ params }: Props) {
  const { locale } = await params;

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <CMSManagement />
    </div>
  );
}