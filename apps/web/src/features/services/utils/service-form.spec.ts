import { describe, expect, it } from 'vitest';
import type { ServiceDto } from '../types';
import { NEW_SERVICE_FORM, parseServiceForm, serviceToFormValues } from './service-form';

const service: ServiceDto = {
  id: '01a2bdd1-6020-75f2-8a6e-e0ff6302735a',
  categoryId: '01a2bdd1-6038-7cc1-9c36-b2d5ca98b2e5',
  slug: 'quay-phim-le-hoi',
  name: 'Quay phim lễ hội',
  shortDescription: 'Quay phim lễ hội trọn gói',
  description: 'Quay phim toàn bộ lễ hội với hai máy.',
  eventTypes: ['FESTIVAL', 'OTHER'],
  basePriceVnd: 7550000,
  depositPercent: 30,
  defaultDurationMinutes: 240,
  bufferBeforeMinutes: 60,
  bufferAfterMinutes: 90,
  thumbnailUrl: 'https://example.com/anh.jpg',
  deliverables: ['Video 4K', 'Ảnh gốc'],
  sortOrder: 3,
  isActive: false,
};

describe('service form', () => {
  it('keeps every untouched field when only the price changes', () => {
    const result = parseServiceForm({ ...serviceToFormValues(service), basePriceVnd: '8000000' });
    expect(result).toEqual({
      ok: true,
      payload: {
        categoryId: service.categoryId,
        name: service.name,
        shortDescription: service.shortDescription,
        description: service.description,
        eventTypes: ['FESTIVAL', 'OTHER'],
        basePriceVnd: 8000000,
        depositPercent: 30,
        defaultDurationMinutes: 240,
        bufferBeforeMinutes: 60,
        bufferAfterMinutes: 90,
        thumbnailUrl: 'https://example.com/anh.jpg',
        deliverables: ['Video 4K', 'Ảnh gốc'],
      },
    });
  });

  it('never saves an empty price as 0', () => {
    expect(parseServiceForm({ ...serviceToFormValues(service), basePriceVnd: '' })).toEqual({
      ok: false,
      invalidFields: ['basePriceVnd'],
    });
  });

  it('removes the image when the link is cleared and rejects links that are not web addresses', () => {
    const cleared = parseServiceForm({ ...serviceToFormValues(service), thumbnailUrl: ' ' });
    expect(cleared.ok && cleared.payload.thumbnailUrl).toBeNull();
    for (const thumbnailUrl of ['anh.jpg', 'javascript:alert(1)']) {
      expect(parseServiceForm({ ...serviceToFormValues(service), thumbnailUrl })).toEqual({
        ok: false,
        invalidFields: ['thumbnailUrl'],
      });
    }
  });

  it('points at the fields still missing on a new service', () => {
    const result = parseServiceForm({ ...NEW_SERVICE_FORM, eventTypes: [] });
    expect(!result.ok && result.invalidFields.sort()).toEqual([
      'categoryId',
      'description',
      'eventTypes',
      'name',
      'shortDescription',
    ]);
  });
});
