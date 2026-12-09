export type QualityTier = 'economical' | 'standard' | 'premium' | 'luxury';
export type ServicePreference = 'required' | 'optional' | 'not_required' | 'recommend';

export const VENUE_TYPES = [
  'Community hall',
  'Banquet hall',
  'Luxury hotel',
  'Outdoor lawn',
  'Rooftop venue',
  'Convention centre',
  'College auditorium',
  'Farmhouse',
  'Other',
] as const;

export const DECOR_THEMES = [
  {
    id: 'minimal',
    label: 'Minimal & Elegant',
    desc: 'Clean white drapes, subtle fairy lights & refined florals',
    image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'standard',
    label: 'Standard Celebration',
    desc: 'Coordinated backdrop, welcome standees & table styling',
    image: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'floral',
    label: 'Premium Floral',
    desc: 'Fresh floral arches, stage garlands & lush centerpieces',
    image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'luxury',
    label: 'Luxury Themed',
    desc: 'Custom stage architecture, chandeliers & ambient wash',
    image: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'traditional',
    label: 'Traditional Indian',
    desc: 'Marigold & jasmine accents, brass lamps & ethnic drapes',
    image: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'modern',
    label: 'Modern Contemporary',
    desc: 'Sleek geometric frames, LED accents & brand signage',
    image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=600&q=80',
  },
] as const;

export const DECOR_ELEMENTS = [
  'Main stage',
  'Backdrop',
  'Entrance decoration',
  'Balloon installations',
  'Floral arrangements',
  'Lighting',
  'Table decorations',
  'Centrepieces',
  'Photo booth',
  'Welcome signage',
  'Custom branding',
] as const;

export const ADDITIONAL_SERVICES = [
  'DJ',
  'Live music',
  'Professional anchor',
  'Photography',
  'Videography',
  'LED screens',
  'Professional sound system',
  'Stage lighting',
  'Special effects',
  'Guest transportation',
  'Security',
  'First aid',
  'Cleaning',
  'Event coordination',
  'Furniture rentals',
] as const;

export interface ClientConsultation {
  // Step 1: Event Basics
  eventName: string;
  startTime: string;
  endTime: string;
  city: string;
  localityOrPin: string;
  indoorOutdoor: 'indoor' | 'outdoor' | 'hybrid';
  occasionDescription: string;

  // Step 2: Venue Requirements
  venueMode: 'already_have' | 'find_suitable' | 'recommend_best';
  venueType: string;
  selectedVenue?: {
    id: string;
    name: string;
    address: string;
    distanceKm: number | null;
    estimatedCostINR: number;
    sourceUrl: string;
    photoUrl?: string | null;
  } | null;
  seatingArrangement: 'theatre' | 'banquet_rounds' | 'classroom' | 'mixed_lounge';
  acRequired: boolean;
  parkingRequired: boolean;
  stageRequired: boolean;
  kitchenRequired: boolean;
  powerBackup: boolean;
  restroomsRequired: boolean;
  accessibilityRequired: boolean;
  weatherBackup: boolean;

  // Step 3: Decoration & Theme
  themeStyle: string;
  decorQuality: QualityTier;
  decorElements: string[];

  // Step 4: Catering & Food
  dietaryType: 'veg' | 'non_veg' | 'both';
  cuisinePreference: string;
  serviceStyle: 'buffet' | 'plated';
  coursesCount: number;
  includeStarters: boolean;
  includeMainCourse: boolean;
  includeDesserts: boolean;
  includeBeverages: boolean;
  includeLiveCounters: boolean;
  allergiesOrNotes: string;
  cateringQuality: QualityTier;

  // Step 5: Entertainment & Additional Services
  services: Record<string, ServicePreference>;

  // Step 6: Budget & Final Preferences
  spendingLevel: 'conservative' | 'balanced' | 'premium';
  budgetFlexibility: 'strict' | 'flexible_10' | 'flexible_20';
  costSavingPriorities: string;
}

export interface RealisticCostLine {
  category: string;
  estimatedMin: number;
  expectedAmount: number;
  estimatedMax: number;
  quantity: string;
  unitPrice: number;
  pricingSource: string;
  evidenceStatus: 'planning_estimate' | 'client_quote';
  isMandatory: boolean;
}

export interface BudgetAlternative {
  id: string;
  title: string;
  description: string;
  savingsINR: number;
  targetCategory: string;
  newQualityOrAction: string;
}
