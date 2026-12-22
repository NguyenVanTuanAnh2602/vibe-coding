export interface ServiceCategoryDto {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  sortOrder: number;
  isActive: boolean;
  activeServiceCount?: number;
}

export interface ServiceDto {
  id: string;
  categoryId: string;
  category?: {
    id: string;
    slug: string;
    name: string;
    icon: string | null;
  };
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  eventTypes: string[];
  basePriceVnd: number;
  depositPercent: number;
  defaultDurationMinutes: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  thumbnailUrl: string | null;
  deliverables: string[];
  sortOrder: number;
  isActive: boolean;
}
