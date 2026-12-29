'use client';

import { useState } from 'react';
import { CalendarOff, Plus, Trash2 } from 'lucide-react';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/feedback/states';
import { AdminPageHeader } from '@/components/layout/admin-page-header';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/form-controls';
import {
  useAdminCrews,
  useCalendarBlocks,
  useCreateCalendarBlock,
  useDeleteCalendarBlock,
  useOperatingHours,
  useUpdateOperatingHours,
} from '@/features/admin/api';
import { DayTimelineView } from '@/features/availability/components/day-timeline-view';
import { SolarLunarCalendar } from '@/features/availability/components/solar-lunar-calendar';
import { buildIsoWithVnOffset } from '@/features/availability/utils/time-buffer';
import { useI18n, type MessageKey } from '@/i18n';
import { ApiClientError } from '@/lib/api-client';
import { formatVnDate, formatVnDateTimeRange, getTodayVnDateString } from '@/lib/format';

const DAY_NAME_KEYS: readonly MessageKey[] = [
  'calendar.weekdaysFull.0',
  'calendar.weekdaysFull.1',
  'calendar.weekdaysFull.2',
  'calendar.weekdaysFull.3',
  'calendar.weekdaysFull.4',
  'calendar.weekdaysFull.5',
  'calendar.weekdaysFull.6',
];

export default function AdminCalendarPage() {
  const { t } = useI18n();
  const today = getTodayVnDateString();
  const [ty, tm] = today.split('-').map(Number);

  const [calYear, setCalYear] = useState(ty ?? 2026);
  const [calMonth, setCalMonth] = useState(tm ?? 12);
  const [selectedDate, setSelectedDate] = useState(today);

  // Create calendar block form state
  const [blockCrewId, setBlockCrewId] = useState('');
  const [blockStartTime, setBlockStartTime] = useState('06:00');
  const [blockEndTime, setBlockEndTime] = useState('12:00');
  const [blockReason, setBlockReason] = useState('');
  const [blockError, setBlockError] = useState<string | null>(null);

  const crewsQuery = useAdminCrews();
  const hoursQuery = useOperatingHours();
  const blocksQuery = useCalendarBlocks();
  const createBlock = useCreateCalendarBlock();
  const deleteBlock = useDeleteCalendarBlock();
  const updateHours = useUpdateOperatingHours();

  const handleCreateBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setBlockError(null);
    if (!blockReason.trim()) {
      setBlockError(t('admin.calendar.reasonRequiredError'));
      return;
    }
    try {
      await createBlock.mutateAsync({
        crewId: blockCrewId || null,
        startAt: buildIsoWithVnOffset(selectedDate, blockStartTime),
        endAt: buildIsoWithVnOffset(selectedDate, blockEndTime),
        reason: blockReason.trim(),
      });
      setBlockReason('');
    } catch (err) {
      setBlockError(
        err instanceof ApiClientError ? err.message : t('admin.calendar.createBlockError'),
      );
    }
  };

  const toggleDayOpen = async (dayOfWeek: number) => {
    if (!hoursQuery.data) return;
    const next = hoursQuery.data.map((h) =>
      h.dayOfWeek === dayOfWeek ? { ...h, isOpen: !h.isOpen } : h,
    );
    await updateHours.mutateAsync({
      hours: next.map((h) => ({
        dayOfWeek: h.dayOfWeek,
        openTime: h.openTime,
        closeTime: h.closeTime,
        isOpen: h.isOpen,
      })),
    });
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader title={t('admin.calendar.title')} subtitle={t('admin.calendar.subtitle')} />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <SolarLunarCalendar
            year={calYear}
            month={calMonth}
            selectedDate={selectedDate}
            disablePast={false}
            onMonthChange={(y, m) => {
              setCalYear(y);
              setCalMonth(m);
            }}
            onSelectDate={setSelectedDate}
          />
          <DayTimelineView date={selectedDate} />
        </div>

        <div className="space-y-6 lg:col-span-5">
          {/* Create Block */}
          <Card>
            <CardHeader>
              <h2 className="flex items-center gap-2 font-display text-lg font-bold">
                <CalendarOff className="h-4 w-4 text-primary" />
                {t('admin.calendar.blockCardTitle', { date: formatVnDate(selectedDate) })}
              </h2>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void handleCreateBlock(e)} className="space-y-3">
                <div>
                  <Label htmlFor="blockCrew">{t('admin.calendar.blockScopeLabel')}</Label>
                  <Select
                    id="blockCrew"
                    value={blockCrewId}
                    onChange={(e) => setBlockCrewId(e.target.value)}
                  >
                    <option value="">{t('admin.calendar.blockEntireStudio')}</option>
                    {(crewsQuery.data ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {t('admin.calendar.blockOnlyCrew', {
                          name: c.name,
                          code: c.code,
                        })}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="bStart">{t('admin.calendar.fromTimeLabel')}</Label>
                    <Input
                      id="bStart"
                      type="time"
                      value={blockStartTime}
                      onChange={(e) => setBlockStartTime(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="bEnd">{t('admin.calendar.toTimeLabel')}</Label>
                    <Input
                      id="bEnd"
                      type="time"
                      value={blockEndTime}
                      onChange={(e) => setBlockEndTime(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="bReason" required>
                    {t('admin.calendar.reasonLabel')}
                  </Label>
                  <Input
                    id="bReason"
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    placeholder={t('admin.calendar.reasonPlaceholder')}
                  />
                </div>

                {blockError ? <p className="text-xs text-destructive">{blockError}</p> : null}

                <Button type="submit" className="w-full" disabled={createBlock.isPending}>
                  <Plus className="h-4 w-4" />
                  {createBlock.isPending
                    ? t('admin.calendar.blocking')
                    : t('admin.calendar.addBlock')}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Active Blocks List */}
          <Card>
            <CardHeader>
              <h2 className="font-display text-lg font-bold">
                {t('admin.calendar.activeBlocksTitle')}
              </h2>
            </CardHeader>
            <CardContent>
              {blocksQuery.isLoading ? (
                <TableSkeleton rows={3} />
              ) : blocksQuery.isError ? (
                <ErrorState
                  message={blocksQuery.error.message}
                  onRetry={() => void blocksQuery.refetch()}
                />
              ) : !blocksQuery.data || blocksQuery.data.length === 0 ? (
                <EmptyState
                  title={t('admin.calendar.emptyBlocksTitle')}
                  description={t('admin.calendar.emptyBlocksDesc')}
                />
              ) : (
                <div className="space-y-2.5">
                  {blocksQuery.data.map((blk) => (
                    <div
                      key={blk.id}
                      className="flex items-start justify-between gap-2 rounded-lg border border-border p-3 text-xs"
                    >
                      <div className="space-y-1">
                        <Badge variant={blk.crew ? 'warning' : 'danger'}>
                          {blk.crew ? blk.crew.name : t('admin.calendar.entireStudioBadge')}
                        </Badge>
                        <p className="font-medium text-foreground">
                          {formatVnDateTimeRange(blk.startAt, blk.endAt)}
                        </p>
                        <p className="text-muted-foreground">{blk.reason}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t('admin.calendar.deleteBlockAria')}
                        onClick={() => deleteBlock.mutate(blk.id)}
                      >
                        <Trash2 className="h-4 w-4 text-zinc-600" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Operating Hours quick toggle */}
          <Card>
            <CardHeader>
              <h2 className="font-display text-lg font-bold">
                {t('admin.calendar.operatingHoursTitle')}
              </h2>
            </CardHeader>
            <CardContent>
              {hoursQuery.isLoading ? (
                <TableSkeleton rows={4} />
              ) : hoursQuery.isError ? (
                <ErrorState
                  message={hoursQuery.error.message}
                  onRetry={() => void hoursQuery.refetch()}
                />
              ) : (
                <div className="divide-y divide-border text-sm">
                  {(hoursQuery.data ?? []).map((h) => {
                    const dayKey = DAY_NAME_KEYS[h.dayOfWeek];
                    return (
                      <div key={h.id} className="flex items-center justify-between py-2">
                        <div>
                          <span className="font-medium">{dayKey ? t(dayKey) : ''}</span>
                          <span className="ml-2 text-xs text-muted-foreground">
                            {h.openTime} – {h.closeTime}
                          </span>
                        </div>
                        <Button
                          size="sm"
                          variant={h.isOpen ? 'secondary' : 'outline'}
                          disabled={updateHours.isPending}
                          onClick={() => void toggleDayOpen(h.dayOfWeek)}
                        >
                          {h.isOpen
                            ? t('admin.calendar.statusOpen')
                            : t('admin.calendar.statusClosed')}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
