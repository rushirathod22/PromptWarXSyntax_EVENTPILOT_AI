export const VENDOR_CATEGORIES = [
  'Event venues',
  'Banquet halls',
  'Outdoor lawns',
  'Catering providers',
  'Decorators',
  'Photographers',
  'DJs and entertainment',
  'Audio and lighting rentals',
  'Event logistics',
] as const;

export type VendorCategory = (typeof VENDOR_CATEGORIES)[number];

export interface LocalVendor {
  id: string;
  name: string;
  category: VendorCategory;
  source: 'OpenStreetMap' | 'Google Places';
  sourceUrl: string;
  photoUrl?: string | null;
  hasExactPhoto?: boolean;
  address: string;
  distanceKm: number | null;
  lat: number;
  lon: number;
  rating: number | null;
  reviewCount: number | null;
  phone: string | null;
  website: string | null;
  priceInfo: string;
  isVerifiedQuote: false; // Always false unless user enters a verified quote
  estimatedCostINR: number | null;
  suitabilityReason: string;
  budgetCompatibility: 'compatible' | 'tight' | 'over_category_budget' | 'unknown';
  matchedBudgetCategory: string;
}

export interface VendorSearchResponse {
  locationQuery: string;
  geocodedDisplayName: string;
  center: { lat: number; lon: number };
  vendors: LocalVendor[];
  aiSummary: string;
  dataNotice: string;
}
