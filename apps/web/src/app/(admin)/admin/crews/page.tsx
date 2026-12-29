'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/feedback/states';
import { AdminPageHeader } from '@/components/layout/admin-page-header';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/form-controls';
import { Modal } from '@/components/ui/modal';
import { useAdminCrews, useCreateCrew, useUpdateCrew } from '@/features/admin/api';
import { useI18n } from '@/i18n';
import { ApiClientError } from '@/lib/api-client';

export default function AdminCrewsPage() {
  const { t } = useI18n();
  const crewsQuery = useAdminCrews();
  const createCrew = useCreateCrew();
  const updateCrew = useUpdateCrew();

  const [openAdd, setOpenAdd] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await createCrew.mutateAsync({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        description: description.trim() || null,
        isActive: true,
        sortOrder: (crewsQuery.data?.length ?? 0) + 1,
      });
      setCode('');
      setName('');
      setDescription('');
      setOpenAdd(false);
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : t('admin.crews.createError'));
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t('admin.crews.title')}
        subtitle={t('admin.crews.subtitle')}
        action={
          <Button onClick={() => setOpenAdd(true)}>
            <Plus className="h-4 w-4" />
            {t('admin.crews.addCrew')}
          </Button>
        }
      />

      {crewsQuery.isLoading ? (
        <TableSkeleton rows={3} />
      ) : crewsQuery.isError ? (
        <ErrorState message={crewsQuery.error.message} onRetry={() => void crewsQuery.refetch()} />
      ) : !crewsQuery.data || crewsQuery.data.length === 0 ? (
        <EmptyState title={t('admin.crews.emptyTitle')} description={t('admin.crews.emptyDesc')} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {crewsQuery.data.map((crew) => (
            <Card key={crew.id} className="overflow-hidden">
              <CardHeader className="flex flex-row items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold">{crew.name}</h2>
                  <p className="font-mono text-[13px] text-zinc-600">{crew.code}</p>
                </div>
                <Badge variant={crew.isActive ? 'success' : 'muted'}>
                  {crew.isActive ? t('admin.crews.active') : t('admin.crews.paused')}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  {crew.description || t('admin.crews.noDescription')}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  disabled={updateCrew.isPending}
                  onClick={() =>
                    updateCrew.mutate({
                      id: crew.id,
                      payload: { isActive: !crew.isActive },
                    })
                  }
                >
                  {crew.isActive ? t('admin.crews.pauseAction') : t('admin.crews.activateAction')}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={openAdd}
        onClose={() => setOpenAdd(false)}
        title={t('admin.crews.modalTitle')}
        description={t('admin.crews.modalDesc')}
      >
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <div>
            <Label htmlFor="crewCode" required>
              {t('admin.crews.codeLabel')}
            </Label>
            <Input
              id="crewCode"
              placeholder={t('admin.crews.codePlaceholder')}
              className="uppercase font-mono"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="crewName" required>
              {t('admin.crews.nameLabel')}
            </Label>
            <Input
              id="crewName"
              placeholder={t('admin.crews.namePlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="crewDesc">{t('admin.crews.descLabel')}</Label>
            <Textarea
              id="crewDesc"
              placeholder={t('admin.crews.descPlaceholder')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          {formError ? <p className="text-xs text-destructive">{formError}</p> : null}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpenAdd(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={createCrew.isPending}>
              {createCrew.isPending ? t('common.saving') : t('admin.crews.createButton')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
