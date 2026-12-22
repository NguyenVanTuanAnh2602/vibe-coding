'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { forgotPasswordSchema, type ForgotPasswordInput } from '@media-booking/shared';
import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/form-controls';
import { translateValidationMessage, useI18n } from '@/i18n';
import { ApiClientError, apiRequest } from '@/lib/api-client';

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotPasswordInput) => {
    setErrorMsg(null);
    try {
      const res = await apiRequest<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: data,
      });
      setSubmittedMsg(res.message);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : t('auth.forgot.failedFallback'));
    }
  };

  return (
    <main className="studio-hero-bg flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-4 flex w-full max-w-md justify-end">
        <LanguageSwitcher tone="dark" />
      </div>

      <Card className="w-full max-w-md overflow-hidden border-zinc-800 shadow-2xl shadow-black/40">
        <div className="h-1.5 w-full bg-primary" aria-hidden="true" />
        <CardHeader>
          <h1 className="text-xl font-extrabold tracking-tight text-zinc-950">
            {t('auth.forgot.title')}
          </h1>
          <p className="mt-1 text-sm text-zinc-600">{t('auth.forgot.subtitle')}</p>
        </CardHeader>
        <CardContent>
          {submittedMsg ? (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <p className="text-sm text-zinc-800">{submittedMsg}</p>
              <Link
                href="/login"
                className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary text-sm font-semibold text-white transition-colors hover:bg-red-700"
              >
                {t('auth.forgot.backToLogin')}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div>
                <Label htmlFor="email" required>
                  {t('auth.forgot.emailLabel')}
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder={t('auth.forgot.emailPlaceholder')}
                  {...register('email')}
                />
                {errors.email ? (
                  <p className="mt-1 text-xs text-destructive">
                    {translateValidationMessage(t, errors.email.message)}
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
                <Mail className="h-4 w-4" />
                {isSubmitting ? t('auth.forgot.submitting') : t('auth.forgot.submitButton')}
              </Button>

              <div className="pt-2 text-center">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-primary"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {t('auth.forgot.backToLogin')}
                </Link>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
