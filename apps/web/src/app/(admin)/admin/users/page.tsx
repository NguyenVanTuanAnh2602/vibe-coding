'use client';

import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/feedback/states';
import { AdminPageHeader } from '@/components/layout/admin-page-header';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/form-controls';
import { Modal } from '@/components/ui/modal';
import { useAdminUsers, useCreateAdminUser, useUpdateAdminUserStatus } from '@/features/admin/api';
import { useAuth } from '@/features/auth/auth-context';
import { useI18n } from '@/i18n';
import { ApiClientError } from '@/lib/api-client';
import { formatVnDateTime } from '@/lib/format';

export default function AdminUsersPage() {
  const { t } = useI18n();
  const { user: currentUser } = useAuth();
  const usersQuery = useAdminUsers();
  const createUser = useCreateAdminUser();
  const updateStatus = useUpdateAdminUserStatus();

  const [openAdd, setOpenAdd] = useState(false);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await createUser.mutateAsync({
        email: email.trim(),
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        password: password.trim() || undefined,
      });
      setEmail('');
      setFullName('');
      setPhone('');
      setPassword('');
      setOpenAdd(false);
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : t('admin.users.createError'));
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t('admin.users.title')}
        subtitle={t('admin.users.subtitle')}
        action={
          <Button onClick={() => setOpenAdd(true)}>
            <UserPlus className="h-4 w-4" />
            {t('admin.users.addUser')}
          </Button>
        }
      />

      {usersQuery.isLoading ? (
        <TableSkeleton rows={4} />
      ) : usersQuery.isError ? (
        <ErrorState message={usersQuery.error.message} onRetry={() => void usersQuery.refetch()} />
      ) : !usersQuery.data || usersQuery.data.items.length === 0 ? (
        <EmptyState title={t('admin.users.emptyTitle')} />
      ) : (
        <Card className="overflow-hidden">
          <CardContent className="p-0 sm:p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-zinc-200 text-[13px] text-zinc-600">
                  <tr>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">
                      {t('admin.users.columns.nameEmail')}
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">
                      {t('admin.users.columns.phone')}
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">
                      {t('admin.users.columns.lastLogin')}
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">
                      {t('admin.users.columns.status')}
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium text-right">
                      {t('admin.users.columns.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {usersQuery.data.items.map((u) => {
                    const isSelf = u.id === currentUser?.id;
                    return (
                      <tr key={u.id} className="transition-colors hover:bg-zinc-50">
                        <td className="px-4 py-3">
                          <p className="font-medium">
                            {u.fullName}{' '}
                            {isSelf ? (
                              <span className="text-xs text-primary">{t('common.you')}</span>
                            ) : null}
                          </p>
                          <p className="text-xs text-muted-foreground">{u.email}</p>
                        </td>
                        <td className="px-4 py-3 text-xs">{u.phone ?? t('common.dash')}</td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {u.lastLoginAt
                            ? formatVnDateTime(u.lastLoginAt)
                            : t('admin.users.neverLoggedIn')}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={u.status === 'ACTIVE' ? 'success' : 'danger'}>
                            {u.status === 'ACTIVE'
                              ? t('admin.users.statusActive')
                              : t('admin.users.statusSuspended')}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {!isSelf ? (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={updateStatus.isPending}
                              onClick={() =>
                                updateStatus.mutate({
                                  id: u.id,
                                  payload: {
                                    status: u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                                  },
                                })
                              }
                            >
                              {u.status === 'ACTIVE'
                                ? t('admin.users.suspendAction')
                                : t('admin.users.activateAction')}
                            </Button>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <Modal
        open={openAdd}
        onClose={() => setOpenAdd(false)}
        title={t('admin.users.modalTitle')}
        description={t('admin.users.modalDesc')}
      >
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <div>
            <Label htmlFor="staffName" required>
              {t('admin.users.fullNameLabel')}
            </Label>
            <Input
              id="staffName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t('admin.users.fullNamePlaceholder')}
            />
          </div>
          <div>
            <Label htmlFor="staffEmail" required>
              {t('admin.users.emailLabel')}
            </Label>
            <Input
              id="staffEmail"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('admin.users.emailPlaceholder')}
            />
          </div>
          <div>
            <Label htmlFor="staffPhone">{t('admin.users.phoneLabel')}</Label>
            <Input
              id="staffPhone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t('admin.users.phonePlaceholder')}
            />
          </div>
          <div>
            <Label htmlFor="staffPw">{t('admin.users.passwordLabel')}</Label>
            <Input
              id="staffPw"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('admin.users.passwordPlaceholder')}
            />
          </div>
          {formError ? <p className="text-xs text-destructive">{formError}</p> : null}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpenAdd(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={createUser.isPending}>
              {createUser.isPending ? t('common.creating') : t('admin.users.createButton')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
