import type { Metadata } from 'next';
import { Be_Vietnam_Pro, JetBrains_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import { getServerI18n } from '@/i18n/server';
import { webEnv } from '@/lib/env';
import '@/styles/globals.css';
import { AppProviders } from './providers';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    title: {
      default: t('app.metaTitleDefault', { studioName: webEnv.NEXT_PUBLIC_STUDIO_NAME }),
      template: `%s | ${webEnv.NEXT_PUBLIC_STUDIO_NAME}`,
    },
    description: t('app.metaDescription'),
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { locale } = await getServerI18n();

  return (
    <html lang={locale} className={`${beVietnamPro.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-background font-sans text-foreground">
        <AppProviders initialLocale={locale}>{children}</AppProviders>
      </body>
    </html>
  );
}
