'use client';

import { useState } from 'react';
import { KeyRound, Laptop, Save, Trash2 } from 'lucide-react';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/feedback/states';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/form-controls';
import {
  useChangeMyPassword,
  useMySessions,
  useRevokeMySession,
  useUpdateMyProfile,
} from '@/features/admin/api';
import { useAuth } from '@/features/auth/auth-context';
import { useI18n } from '@/i18n';
import { ApiClientError } from '@/lib/api-client';
import { formatVnDateTime } from '@/lib/format';

export default function AdminProfilePage() {
  const { t } = useI18n();
  const { user, refreshProfile } = useAuth();
  const updateProfile = useUpdateMyProfile();
  const changePassword = useChangeMyPassword();
  const sessionsQuery = useMySessions();
  const revokeSession = useRevokeMySession();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    try {
      await updateProfile.mutateAsync({
        fullName: fullName.trim(),
        phone: phone.trim() || null,
      });
      await refreshProfile();
      setProfileMsg(t('admin.profile.updateSuccess'));
    } catch (err) {
      setProfileErr(err instanceof ApiClientError ? err.message : t('admin.profile.updateError'));
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    setPwErr(null);
    try {
      await changePassword.mutateAsync({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setPwMsg(t('admin.profile.passwordSuccess'));
    } catch (err) {
      setPwErr(err instanceof ApiClientError ? err.message : t('admin.profile.passwordError'));
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <span className="inline-block h-1 w-10 rounded-full bg-primary" aria-hidden="true" />
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-950">
          {t('admin.profile.title')}
        </h1>
        <p className="mt-1 text-sm text-zinc-600">{t('admin.profile.subtitle')}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold">{t('admin.profile.personalInfoTitle')}</h2>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-4">
              <div>
                <Label>{t('admin.profile.emailLabel')}</Label>
                <Input value={user?.email ?? ''} disabled />
              </div>
              <div>
                <Label htmlFor="pfName" required>
                  {t('admin.profile.fullNameLabel')}
                </Label>
                <Input
                  id="pfName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="pfPhone">{t('admin.profile.phoneLabel')}</Label>
                <Input id="pfPhone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              {profileMsg ? <p className="text-xs text-emerald-700">{profileMsg}</p> : null}
              {profileErr ? <p className="text-xs text-destructive">{profileErr}</p> : null}
              <Button type="submit" disabled={updateProfile.isPending}>
                <Save className="h-4 w-4" />
                {updateProfile.isPending ? t('common.saving') : t('admin.profile.saveChanges')}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold">{t('admin.profile.changePasswordTitle')}</h2>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleChangePassword(e)} className="space-y-4">
              <div>
                <Label htmlFor="curPw" required>
                  {t('admin.profile.currentPasswordLabel')}
                </Label>
                <Input
                  id="curPw"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="newPw" required>
                  {t('admin.profile.newPasswordLabel')}
                </Label>
                <Input
                  id="newPw"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              {pwMsg ? <p className="text-xs text-emerald-700">{pwMsg}</p> : null}
              {pwErr ? <p className="text-xs text-destructive">{pwErr}</p> : null}
              <Button type="submit" variant="secondary" disabled={changePassword.isPending}>
                <KeyRound className="h-4 w-4" />
                {changePassword.isPending
                  ? t('admin.profile.changingPassword')
                  : t('admin.profile.updatePassword')}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Active Sessions */}
      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold">{t('admin.profile.activeSessionsTitle')}</h2>
        </CardHeader>
        <CardContent>
          {sessionsQuery.isLoading ? (
            <TableSkeleton rows={3} />
          ) : sessionsQuery.isError ? (
            <ErrorState
              message={sessionsQuery.error.message}
              onRetry={() => void sessionsQuery.refetch()}
            />
          ) : !sessionsQuery.data || sessionsQuery.data.length === 0 ? (
            <EmptyState title={t('admin.profile.emptySessionsTitle')} />
          ) : (
            <div className="divide-y divide-border text-sm">
              {sessionsQuery.data.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-start gap-2.5">
                    <Laptop className="mt-0.5 h-4 w-4 text-primary shrink-0" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-xs sm:text-sm line-clamp-1">
                          {s.userAgent || t('admin.profile.unknownDevice')}
                        </span>
                        {s.isCurrent ? (
                          <Badge variant="success">{t('admin.profile.currentSessionBadge')}</Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {t('admin.profile.sessionMeta', {
                          ip: s.ipAddress || t('common.dash'),
                          time: formatVnDateTime(s.createdAt),
                        })}
                      </p>
                    </div>
                  </div>
                  {!s.isCurrent ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t('admin.profile.revokeSessionAria')}
                      onClick={() => revokeSession.mutate(s.id)}
                    >
                      <Trash2 className="h-4 w-4 text-rose-600" />
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
