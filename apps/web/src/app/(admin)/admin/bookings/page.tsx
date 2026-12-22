'use client';

import { useState } from 'react';
import { PhoneCall, Search } from 'lucide-react';
import {
  BOOKING_STATUSES,
  BOOKING_STATUS_TRANSITIONS,
  EVENT_TYPES,
  type BookingStatus,
} from '@media-booking/shared';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/feedback/states';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/form-controls';
import { Modal } from '@/components/ui/modal';
import {
  useAdminBookings,
  useAdminCrews,
  useUpdateAdminBooking,
  useUpdateBookingStatus,
} from '@/features/admin/api';
import {
  BOOKING_STATUS_CONFIG,
  BookingStatusBadge,
} from '@/features/bookings/components/booking-status-badge';
import type { AdminBookingDto } from '@/features/bookings/types';
import { useI18n } from '@/i18n';
import { ApiClientError } from '@/lib/api-client';
import { formatVnDateTime, formatVnd } from '@/lib/format';

export default function AdminBookingsPage() {
  const { locale, t } = useI18n();
  const [statusFilter, setStatusFilter] = useState('');
  const [eventTypeFilter, setEventTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState<AdminBookingDto | null>(null);
  const [nextStatus, setNextStatus] = useState<string>('');
  const [assignedCrewId, setAssignedCrewId] = useState<string>('');
  const [reason, setReason] = useState('');
  const [adminInternalNote, setAdminInternalNote] = useState('');
  const [quotedPriceVnd, setQuotedPriceVnd] = useState<string>('');
  const [modalError, setModalError] = useState<string | null>(null);

  const bookingsQuery = useAdminBookings({
    page,
    limit: 15,
    status: statusFilter || undefined,
    eventType: eventTypeFilter || undefined,
    search: search.trim() || undefined,
  });
  const crewsQuery = useAdminCrews();
  const statusMutation = useUpdateBookingStatus();
  const updateMutation = useUpdateAdminBooking();

  const openModal = (bk: AdminBookingDto) => {
    setSelected(bk);
    const transitions = BOOKING_STATUS_TRANSITIONS[bk.status];
    setNextStatus(transitions[0] ?? '');
    setAssignedCrewId(bk.assignedCrew?.id ?? '');
    setReason('');
    setAdminInternalNote(bk.adminInternalNote ?? '');
    setQuotedPriceVnd(String(bk.quotedPriceVnd));
    setModalError(null);
  };

  const handleTransition = async () => {
    if (!selected || !nextStatus) return;
    setModalError(null);
    try {
      const updated = await statusMutation.mutateAsync({
        id: selected.id,
        payload: {
          status: nextStatus as 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED' | 'CANCELLED',
          assignedCrewId: assignedCrewId || null,
          reason: reason.trim() || undefined,
          adminInternalNote: adminInternalNote.trim() || undefined,
          quotedPriceVnd: quotedPriceVnd ? Number(quotedPriceVnd) : undefined,
        },
      });
      setSelected(updated);
      const transitions = BOOKING_STATUS_TRANSITIONS[updated.status];
      setNextStatus(transitions[0] ?? '');
      setReason('');
    } catch (err) {
      setModalError(err instanceof ApiClientError ? err.message : t('admin.bookings.statusUpdateError'));
    }
  };

  const handleSaveNotes = async () => {
    if (!selected) return;
    setModalError(null);
    try {
      const updated = await updateMutation.mutateAsync({
        id: selected.id,
        payload: {
          assignedCrewId: assignedCrewId || null,
          adminInternalNote: adminInternalNote.trim() || null,
          quotedPriceVnd: quotedPriceVnd ? Number(quotedPriceVnd) : undefined,
        },
      });
      setSelected(updated);
    } catch (err) {
      setModalError(err instanceof ApiClientError ? err.message : t('admin.bookings.saveNotesError'));
    }
  };

  const activeCrews = (crewsQuery.data ?? []).filter((c) => c.isActive);

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <span className="inline-block h-1 w-10 rounded-full bg-primary" aria-hidden="true" />
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-950">
          {t('admin.bookings.title')}
        </h1>
        <p className="mt-1 text-sm text-zinc-600">{t('admin.bookings.subtitle')}</p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-zinc-400" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={t('admin.bookings.searchPlaceholder')}
            className="pl-10"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">{t('admin.bookings.allStatuses')}</option>
          {BOOKING_STATUSES.map((st) => (
            <option key={st} value={st}>
              {t(BOOKING_STATUS_CONFIG[st].labelKey)}
            </option>
          ))}
        </Select>
        <Select
          value={eventTypeFilter}
          onChange={(e) => {
            setEventTypeFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">{t('admin.bookings.allEvents')}</option>
          {EVENT_TYPES.map((et) => (
            <option key={et} value={et}>
              {t(`eventTypes.${et}`)}
            </option>
          ))}
        </Select>
      </div>

      {/* List */}
      {bookingsQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : bookingsQuery.isError ? (
        <ErrorState
          message={bookingsQuery.error.message}
          onRetry={() => void bookingsQuery.refetch()}
        />
      ) : !bookingsQuery.data || bookingsQuery.data.items.length === 0 ? (
        <EmptyState
          title={t('admin.bookings.emptyTitle')}
          description={t('admin.bookings.emptyDesc')}
        />
      ) : (
        <Card className="overflow-hidden">
          <CardContent className="p-0 sm:p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-100/90 text-xs font-bold uppercase tracking-wider text-zinc-600">
                  <tr>
                    <th className="px-4 py-3.5">{t('admin.bookings.columns.codeCustomer')}</th>
                    <th className="px-4 py-3.5">{t('admin.bookings.columns.serviceTime')}</th>
                    <th className="px-4 py-3.5">{t('admin.bookings.columns.crew')}</th>
                    <th className="px-4 py-3.5">{t('admin.bookings.columns.status')}</th>
                    <th className="px-4 py-3.5 text-right">{t('admin.bookings.columns.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {bookingsQuery.data.items.map((bk) => (
                    <tr key={bk.id} className="transition-colors hover:bg-red-50/30">
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-bold text-primary">{bk.bookingCode}</p>
                        <p className="font-medium text-foreground">{bk.contactName}</p>
                        <a
                          href={`tel:${bk.contactPhone}`}
                          className="inline-flex items-center gap-1 text-xs text-emerald-700 hover:underline"
                        >
                          <PhoneCall className="h-3 w-3" />
                          {bk.contactPhone}
                        </a>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{bk.service.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {t('admin.bookings.eventTimeRow', {
                            start: formatVnDateTime(bk.serviceStartAt),
                            end: formatVnDateTime(bk.serviceEndAt),
                          })}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {t('admin.bookings.blockedTimeRow', {
                            bufferMinutes: bk.bufferBeforeMinutes,
                            start: formatVnDateTime(bk.blockedStartAt),
                            end: formatVnDateTime(bk.blockedEndAt),
                          })}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {bk.assignedCrew ? (
                          <Badge variant="info">{bk.assignedCrew.name}</Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            {t('admin.bookings.unassigned')}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <BookingStatusBadge status={bk.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="outline" size="sm" onClick={() => openModal(bk)}>
                          {t('admin.bookings.detailApprove')}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {bookingsQuery.data.pagination.totalPages > 1 ? (
              <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs">
                <span className="text-muted-foreground">
                  {t('admin.bookings.totalBookings', {
                    total: bookingsQuery.data.pagination.total,
                  })}
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    {t('common.previous')}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= bookingsQuery.data.pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    {t('common.next')}
                  </Button>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      )}

      {/* Detail & CSKH Verification Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? t('admin.bookings.modal.title', { code: selected.bookingCode }) : ''}
        description={
          selected
            ? t('admin.bookings.modal.description', {
                name: selected.contactName,
                phone: selected.contactPhone,
                eventType: t(`eventTypes.${selected.eventType}`),
              })
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {selected ? (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <BookingStatusBadge status={selected.status} />
              <a
                href={`tel:${selected.contactPhone}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                {t('admin.bookings.modal.callVerify', { phone: selected.contactPhone })}
              </a>
            </div>

            <div className="grid gap-3 rounded-lg border border-border bg-muted/30 p-3.5 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">
                  {t('admin.bookings.modal.serviceLabel')}
                </p>
                <p className="font-semibold">{selected.service.name}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  {t('admin.bookings.modal.currentQuoteLabel')}
                </p>
                <p className="font-bold text-primary">
                  {formatVnd(selected.quotedPriceVnd, locale)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  {t('admin.bookings.modal.actualEventTimeLabel')}
                </p>
                <p className="font-medium">
                  {formatVnDateTime(selected.serviceStartAt)} → {formatVnDateTime(selected.serviceEndAt)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  {t('admin.bookings.modal.blockedCrewTimeLabel', {
                    bufferMinutes: selected.bufferBeforeMinutes,
                  })}
                </p>
                <p className="text-muted-foreground">
                  {formatVnDateTime(selected.blockedStartAt)} → {formatVnDateTime(selected.blockedEndAt)}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-muted-foreground">
                  {t('admin.bookings.modal.addressLabel')}
                </p>
                <p className="font-medium">{selected.eventLocationAddress}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-muted-foreground">
                  {t('admin.bookings.modal.customerNoteLabel')}
                </p>
                <p className="whitespace-pre-line">{selected.customerNote}</p>
              </div>
            </div>

            {/* Dispatch & CSKH internal notes */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="assignedCrew">{t('admin.bookings.modal.assignCrewLabel')}</Label>
                <Select
                  id="assignedCrew"
                  value={assignedCrewId}
                  onChange={(e) => setAssignedCrewId(e.target.value)}
                >
                  <option value="">{t('admin.bookings.modal.unassignedOption')}</option>
                  {activeCrews.map((crew) => (
                    <option key={crew.id} value={crew.id}>
                      {crew.name} ({crew.code})
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label htmlFor="quotedPrice">{t('admin.bookings.modal.finalQuoteLabel')}</Label>
                <Input
                  id="quotedPrice"
                  type="number"
                  min={0}
                  step={100000}
                  value={quotedPriceVnd}
                  onChange={(e) => setQuotedPriceVnd(e.target.value)}
                />
              </div>

              <div className="sm:col-span-2">
                <Label htmlFor="internalNote">{t('admin.bookings.modal.internalNoteLabel')}</Label>
                <Textarea
                  id="internalNote"
                  value={adminInternalNote}
                  onChange={(e) => setAdminInternalNote(e.target.value)}
                  placeholder={t('admin.bookings.modal.internalNotePlaceholder')}
                />
              </div>
            </div>

            {BOOKING_STATUS_TRANSITIONS[selected.status].length > 0 ? (
              <div className="space-y-3 rounded-lg border border-primary/30 bg-accent/30 p-4">
                <p className="text-xs font-semibold uppercase text-foreground">
                  {t('admin.bookings.modal.transitionHeading')}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="nextStatus">{t('admin.bookings.modal.nextStatusLabel')}</Label>
                    <Select
                      id="nextStatus"
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value)}
                    >
                      {BOOKING_STATUS_TRANSITIONS[selected.status].map((st: BookingStatus) => (
                        <option key={st} value={st}>
                          {t(BOOKING_STATUS_CONFIG[st].labelKey)}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="transitionReason">{t('admin.bookings.modal.reasonLabel')}</Label>
                    <Input
                      id="transitionReason"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder={t('admin.bookings.modal.reasonPlaceholder')}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() => void handleTransition()}
                    disabled={statusMutation.isPending}
                  >
                    {statusMutation.isPending
                      ? t('common.processing')
                      : t('admin.bookings.modal.confirmTransition')}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => void handleSaveNotes()}
                    disabled={updateMutation.isPending}
                  >
                    {t('admin.bookings.modal.saveAssignmentOnly')}
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant="outline"
                onClick={() => void handleSaveNotes()}
                disabled={updateMutation.isPending}
              >
                {t('admin.bookings.modal.saveInternalNote')}
              </Button>
            )}

            {modalError ? (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
              >
                {modalError}
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
