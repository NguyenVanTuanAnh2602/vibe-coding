'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Camera, LogIn } from 'lucide-react';
import { loginSchema, type LoginInput } from '@media-booking/shared';
import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/form-controls';
import { useAuth } from '@/features/auth/auth-context';
import { translateValidationMessage, useI18n } from '@/i18n';
import { ApiClientError } from '@/lib/api-client';
import { webEnv } from '@/lib/env';

export default function LoginPage() {
  const router = useRouter();
  const { t } = useI18n();
  const { user, isHydrating, login } = useAuth();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    if (!isHydrating && user) {
      router.replace('/admin');
    }
  }, [isHydrating, user, router]);

  const onSubmit = async (data: LoginInput) => {
    setErrorMsg(null);
    try {
      await login(data);
      router.replace('/admin');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : t('auth.login.failedFallback'));
    }
  };

  return (
    <main className="studio-hero-bg flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-4 flex w-full max-w-md justify-end">
        <LanguageSwitcher tone="dark" />
      </div>

      <div className="mb-6 flex items-center gap-3 font-bold text-white">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white shadow-lg shadow-primary/30">
          <Camera className="h-5 w-5" />
        </span>
        <span className="text-lg tracking-tight">{webEnv.NEXT_PUBLIC_STUDIO_NAME}</span>
      </div>

      <Card className="w-full max-w-md overflow-hidden border-zinc-800 shadow-2xl shadow-black/40">
        <div className="h-1.5 w-full bg-primary" aria-hidden="true" />
        <CardHeader>
          <h1 className="text-xl font-extrabold tracking-tight text-zinc-950">
            {t('auth.login.title')}
          </h1>
          <p className="mt-1 text-sm text-zinc-600">{t('auth.login.subtitle')}</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <Label htmlFor="email" required>
                {t('auth.login.emailLabel')}
              </Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder={t('auth.login.emailPlaceholder')}
                {...register('email')}
              />
              {errors.email ? (
                <p className="mt-1 text-xs text-destructive">
                  {translateValidationMessage(t, errors.email.message)}
                </p>
              ) : null}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="password" required>
                  {t('auth.login.passwordLabel')}
                </Label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  {t('auth.login.forgotPassword')}
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder={t('auth.login.passwordPlaceholder')}
                {...register('password')}
              />
              {errors.password ? (
                <p className="mt-1 text-xs text-destructive">
                  {translateValidationMessage(t, errors.password.message)}
                </p>
              ) : null}
            </div>

            {errorMsg ? (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700"
              >
                {errorMsg}
              </div>
            ) : null}

            <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
              <LogIn className="h-4 w-4" />
              {isSubmitting ? t('auth.login.submitting') : t('auth.login.submitButton')}
            </Button>
          </form>

          <div className="mt-6 border-t border-zinc-200 pt-4 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t('auth.login.backToCustomer')}
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
