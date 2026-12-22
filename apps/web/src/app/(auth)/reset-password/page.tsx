'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { resetPasswordSchema, type ResetPasswordInput } from '@media-booking/shared';
import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/form-controls';
import { translateValidationMessage, useI18n } from '@/i18n';
import { ApiClientError, apiRequest } from '@/lib/api-client';

function ResetPasswordFormInner() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const initialToken = searchParams.get('token') ?? '';
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token: initialToken, newPassword: '' },
  });

  const onSubmit = async (data: ResetPasswordInput) => {
    setErrorMsg(null);
    try {
      await apiRequest('/auth/reset-password', { method: 'POST', body: data });
      setDone(true);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : t('auth.reset.failedFallback'));
    }
  };

  return (
    <Card className="w-full max-w-md overflow-hidden border-zinc-800 shadow-2xl shadow-black/40">
      <div className="h-1.5 w-full bg-primary" aria-hidden="true" />
      <CardHeader>
        <h1 className="text-xl font-extrabold tracking-tight text-zinc-950">
          {t('auth.reset.title')}
        </h1>
        <p className="mt-1 text-sm text-zinc-600">{t('auth.reset.subtitle')}</p>
      </CardHeader>
      <CardContent>
        {done ? (
          <div className="space-y-4 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <p className="text-sm text-zinc-800">{t('auth.reset.successMessage')}</p>
            <Link
              href="/login"
              className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary text-sm font-semibold text-white transition-colors hover:bg-red-700"
            >
              {t('auth.reset.loginNow')}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <Label htmlFor="token" required>
                {t('auth.reset.tokenLabel')}
              </Label>
              <Input id="token" {...register('token')} />
              {errors.token ? (
                <p className="mt-1 text-xs text-destructive">
                  {translateValidationMessage(t, errors.token.message)}
                </p>
              ) : null}
            </div>

            <div>
              <Label htmlFor="newPassword" required>
                {t('auth.reset.newPasswordLabel')}
              </Label>
              <Input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                placeholder={t('auth.reset.newPasswordPlaceholder')}
                {...register('newPassword')}
              />
              {errors.newPassword ? (
                <p className="mt-1 text-xs text-destructive">
                  {translateValidationMessage(t, errors.newPassword.message)}
                </p>
              ) : null}
            </div>

            {errorMsg ? (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
              >
                {errorMsg}
              </div>
            ) : null}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              <KeyRound className="h-4 w-4" />
              {isSubmitting ? t('auth.reset.submitting') : t('auth.reset.submitButton')}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

function ResetPasswordFallback() {
  const { t } = useI18n();
  return <div className="text-sm text-muted-foreground">{t('common.loadingShort')}</div>;
}

export default function ResetPasswordPage() {
  return (
    <main className="studio-hero-bg flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-4 flex w-full max-w-md justify-end">
        <LanguageSwitcher tone="dark" />
      </div>
      <Suspense fallback={<ResetPasswordFallback />}>
        <ResetPasswordFormInner />
      </Suspense>
    </main>
  );
}
