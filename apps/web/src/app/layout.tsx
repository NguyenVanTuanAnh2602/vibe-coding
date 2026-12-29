import type { Metadata } from 'next';
import { Archivo, Be_Vietnam_Pro } from 'next/font/google';
import type { ReactNode } from 'react';
import { getServerI18n } from '@/i18n/server';
import { webEnv } from '@/lib/env';
import '@/styles/globals.css';
import { AppProviders } from './providers';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const archivo = Archivo({
  subsets: ['latin', 'vietnamese'],
  axes: ['wdth'],
  variable: '--font-display',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    title: {
      default: t('app.metaTitleDefault', {
        studioName: webEnv.NEXT_PUBLIC_STUDIO_NAME,
      }),
      template: `%s | ${webEnv.NEXT_PUBLIC_STUDIO_NAME}`,
    },
    description: t('app.metaDescription'),
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { locale } = await getServerI18n();

  return (
    <html lang={locale} className={`${beVietnamPro.variable} ${archivo.variable}`}>
      <body className="min-h-screen bg-background font-sans text-foreground">
        <AppProviders initialLocale={locale}>{children}</AppProviders>
      </body>
    </html>
  );
}
