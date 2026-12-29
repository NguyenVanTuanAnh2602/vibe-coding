import {
  createServiceSchema,
  type EventType,
  type UpdateServiceInput,
} from '@media-booking/shared';
import type { ServiceDto } from '../types';

export interface ServiceFormValues {
  categoryId: string;
  name: string;
  eventTypes: EventType[];
  basePriceVnd: string;
  depositPercent: string;
  defaultDurationMinutes: string;
  bufferBeforeMinutes: string;
  bufferAfterMinutes: string;
  shortDescription: string;
  description: string;
  deliverables: string;
  thumbnailUrl: string;
}

export type ServiceFormField = keyof ServiceFormValues;

export const NEW_SERVICE_FORM: ServiceFormValues = {
  categoryId: '',
  name: '',
  eventTypes: ['WEDDING'],
  basePriceVnd: '4500000',
  depositPercent: '20',
  defaultDurationMinutes: '180',
  bufferBeforeMinutes: '60',
  bufferAfterMinutes: '60',
  shortDescription: '',
  description: '',
  deliverables: '',
  thumbnailUrl: '',
};

export function serviceToFormValues(service: ServiceDto): ServiceFormValues {
  return {
    categoryId: service.categoryId,
    name: service.name,
    eventTypes: service.eventTypes as EventType[],
    basePriceVnd: String(service.basePriceVnd),
    depositPercent: String(service.depositPercent),
    defaultDurationMinutes: String(service.defaultDurationMinutes),
    bufferBeforeMinutes: String(service.bufferBeforeMinutes),
    bufferAfterMinutes: String(service.bufferAfterMinutes),
    shortDescription: service.shortDescription,
    description: service.description,
    deliverables: service.deliverables.join('\n'),
    thumbnailUrl: service.thumbnailUrl ?? '',
  };
}

// Slug, visibility and order are left out so editing never changes a service's public link or status
const serviceFormSchema = createServiceSchema.omit({ slug: true, isActive: true, sortOrder: true });

export type ServiceFormPayload = Required<
  Omit<UpdateServiceInput, 'slug' | 'isActive' | 'sortOrder'>
>;

export type ServiceFormResult =
  | { ok: true; payload: ServiceFormPayload }
  | { ok: false; invalidFields: ServiceFormField[] };

/** An empty number box must be an error: coercion would otherwise save it as 0 (a free service). */
function toNumber(raw: string): number {
  return raw.trim() === '' ? Number.NaN : Number(raw);
}

export function isHttpImageUrl(raw: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(raw).protocol);
  } catch {
    return false;
  }
}

export function parseServiceForm(values: ServiceFormValues): ServiceFormResult {
  const thumbnailUrl = values.thumbnailUrl.trim();
  const invalid = new Set<ServiceFormField>();
  if (thumbnailUrl && !isHttpImageUrl(thumbnailUrl)) invalid.add('thumbnailUrl');

  const parsed = serviceFormSchema.safeParse({
    ...values,
    basePriceVnd: toNumber(values.basePriceVnd),
    depositPercent: toNumber(values.depositPercent),
    defaultDurationMinutes: toNumber(values.defaultDurationMinutes),
    bufferBeforeMinutes: toNumber(values.bufferBeforeMinutes),
    bufferAfterMinutes: toNumber(values.bufferAfterMinutes),
    deliverables: values.deliverables
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean),
    thumbnailUrl: thumbnailUrl || null,
  });

  if (!parsed.success) {
    for (const issue of parsed.error.issues) invalid.add(issue.path[0] as ServiceFormField);
  }
  if (!parsed.success || invalid.size > 0) return { ok: false, invalidFields: [...invalid] };
  return { ok: true, payload: parsed.data as ServiceFormPayload };
}
