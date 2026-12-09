import type {
  BudgetAlternative,
  ClientConsultation,
  QualityTier,
  RealisticCostLine,
} from '../types';
import { formatINR } from '../utils/formatters';

const VENUE_BASE_COST: Record<string, number> = {
  'Community hall': 12000,
  'Banquet hall': 28000,
  'Luxury hotel': 75000,
  'Outdoor lawn': 35000,
  'Rooftop venue': 32000,
  'Convention centre': 55000,
  'College auditorium': 8000,
  Farmhouse: 40000,
  Other: 20000,
};

const CATERING_PER_PLATE: Record<QualityTier, number> = {
  economical: 180,
  standard: 350,
  premium: 650,
  luxury: 1150,
};

const DECOR_TIER_COST: Record<QualityTier, number> = {
  economical: 5000,
  standard: 15000,
  premium: 35000,
  luxury: 75000,
};

export function createDefaultConsultation(eventType: string, city = ''): ClientConsultation {
  const isTech = /hackathon|workshop|seminar|conference/i.test(eventType);
  const isWedding = /wedding/i.test(eventType);

  return {
    eventName: eventType,
    startTime: '09:30',
    endTime: isTech ? '18:00' : '22:00',
    city,
    localityOrPin: '',
    indoorOutdoor: isWedding ? 'hybrid' : 'indoor',
    occasionDescription: '',

    venueMode: 'recommend_best',
    venueType: isTech ? 'College auditorium' : isWedding ? 'Banquet hall' : 'Community hall',
    seatingArrangement: isTech ? 'theatre' : 'banquet_rounds',
    acRequired: true,
    parkingRequired: true,
    stageRequired: true,
    kitchenRequired: !isTech,
    powerBackup: true,
    restroomsRequired: true,
    accessibilityRequired: true,
    weatherBackup: true,

    themeStyle: isWedding ? 'Premium Floral' : isTech ? 'Modern Contemporary' : 'Standard Celebration',
    decorQuality: isWedding ? 'premium' : 'standard',
    decorElements: isTech
      ? ['Main stage', 'Backdrop', 'Welcome signage', 'Custom branding']
      : ['Main stage', 'Backdrop', 'Entrance decoration', 'Lighting', 'Table decorations'],

    dietaryType: 'veg',
    cuisinePreference: 'North & South Indian Buffet',
    serviceStyle: 'buffet',
    coursesCount: isTech ? 2 : 3,
    includeStarters: !isTech,
    includeMainCourse: true,
    includeDesserts: true,
    includeBeverages: true,
    includeLiveCounters: isWedding,
    allergiesOrNotes: '',
    cateringQuality: isWedding ? 'premium' : 'standard',

    services: {
      DJ: isTech ? 'not_required' : 'optional',
      'Live music': 'not_required',
      'Professional anchor': isTech ? 'optional' : 'recommend',
      Photography: 'required',
      Videography: isWedding ? 'required' : 'optional',
      'LED screens': isTech ? 'required' : 'optional',
      'Professional sound system': 'required',
      'Stage lighting': 'required',
      'Special effects': 'not_required',
      'Guest transportation': 'not_required',
      Security: 'required',
      'First aid': 'required',
      Cleaning: 'required',
      'Event coordination': 'required',
      'Furniture rentals': 'optional',
    },

    spendingLevel: 'balanced',
    budgetFlexibility: 'strict',
    costSavingPriorities: 'Preserve venue, catering, sound, and safety while optimizing decor and optional add-ons.',
  };
}

export function estimateRealisticBudget(params: {
  guestCount: number;
  userBudget: number;
  consultation: ClientConsultation;
}): {
  lines: RealisticCostLine[];
  totalEstimated: number;
  remainingBudget: number;
  costPerGuest: number;
  shortfall: number;
  alternatives: BudgetAlternative[];
} {
  const { guestCount, userBudget, consultation } = params;
  const guests = Math.max(1, guestCount);

  const isServiceIncluded = (name: string) => {
    const pref = consultation.services[name];
    return pref === 'required' || pref === 'recommend' || pref === 'optional';
  };

  // 1. Venue rental
  const venueExpected =
    consultation.venueMode === 'already_have'
      ? 0
      : consultation.selectedVenue?.estimatedCostINR
        ? consultation.selectedVenue.estimatedCostINR
        : (VENUE_BASE_COST[consultation.venueType] ?? 20000) +
          (consultation.acRequired ? 3000 : 0) +
          (consultation.powerBackup ? 2500 : 0);

  // 2. Catering
  const plateRate =
    CATERING_PER_PLATE[consultation.cateringQuality] +
    (consultation.includeLiveCounters ? 120 : 0) +
    (consultation.dietaryType === 'both' ? 80 : 0);
  const cateringExpected = guests * plateRate;

  // 3. Decoration
  const elementAddon = consultation.decorElements.length * 1200;
  const decorExpected = DECOR_TIER_COST[consultation.decorQuality] + elementAddon;

  // 4. Entertainment
  const entExpected =
    (isServiceIncluded('DJ') ? 9000 : 0) +
    (isServiceIncluded('Live music') ? 15000 : 0) +
    (isServiceIncluded('Professional anchor') ? 7000 : 0) +
    (isServiceIncluded('Special effects') ? 8000 : 0);

  // 5. Photography & Videography
  const photoExpected =
    (isServiceIncluded('Photography') ? 10000 : 0) +
    (isServiceIncluded('Videography') ? 14000 : 0);

  // 6. Sound & Lighting
  const soundExpected =
    (isServiceIncluded('Professional sound system') ? 7500 : 0) +
    (isServiceIncluded('Stage lighting') ? 6500 : 0) +
    (isServiceIncluded('LED screens') ? 12000 : 0);

  // 7. Furniture & Equipment
  const furnitureExpected = isServiceIncluded('Furniture rentals') ? Math.round(guests * 45) : 0;

  // 8. Staffing & Coordination
  const staffingExpected = isServiceIncluded('Event coordination') ? Math.max(4000, Math.round(guests * 25)) : 2500;

  // 9. Transportation
  const transportExpected = isServiceIncluded('Guest transportation') ? Math.max(5000, Math.round(guests * 40)) : 0;

  // 10. Safety & Security
  const safetyExpected =
    (isServiceIncluded('Security') ? 3500 : 1500) +
    (isServiceIncluded('First aid') ? 1500 : 1000);

  // 11. Cleaning & Waste Management
  const cleaningExpected = isServiceIncluded('Cleaning') ? Math.max(2500, Math.round(guests * 15)) : 1500;

  const subtotal =
    venueExpected +
    cateringExpected +
    decorExpected +
    entExpected +
    photoExpected +
    soundExpected +
    furnitureExpected +
    staffingExpected +
    transportExpected +
    safetyExpected +
    cleaningExpected;

  // 12. Taxes & Service Charges (approx 5% planning estimate on vendor services)
  const taxesExpected = Math.round(subtotal * 0.05);

  // 13. Contingency (5%)
  const contingencyExpected = Math.round(subtotal * 0.05);

  const makeLine = (
    category: string,
    expected: number,
    quantity: string,
    unitPrice: number,
    isMandatory: boolean
  ): RealisticCostLine => ({
    category,
    estimatedMin: Math.round(expected * 0.85),
    expectedAmount: Math.round(expected),
    estimatedMax: Math.round(expected * 1.18),
    quantity,
    unitPrice: Math.round(unitPrice),
    pricingSource: 'EventPilot INR Planning Benchmark (Provisional Estimate)',
    evidenceStatus: 'planning_estimate',
    isMandatory,
  });

  const lines: RealisticCostLine[] = [
    makeLine(
      'Venue rental',
      venueExpected,
      consultation.venueMode === 'already_have'
        ? 'Client-owned venue'
        : consultation.selectedVenue
          ? `Selected: ${consultation.selectedVenue.name}`
          : `1 ${consultation.venueType}`,
      venueExpected,
      true
    ),
    makeLine('Catering', cateringExpected, `${guests} plates (${consultation.cateringQuality})`, plateRate, true),
    makeLine(
      'Decoration',
      decorExpected,
      `${consultation.decorQuality} (${consultation.decorElements.length} elements)`,
      decorExpected,
      false
    ),
    makeLine('Entertainment', entExpected, 'Selected talent/acts', entExpected, false),
    makeLine('Photography and videography', photoExpected, 'Photo/Video coverage', photoExpected, false),
    makeLine('Sound and lighting', soundExpected, 'AV, lighting & LED', soundExpected, true),
    makeLine('Furniture and equipment', furnitureExpected, `${guests} guest seating`, 45, false),
    makeLine('Staffing and coordination', staffingExpected, 'On-site coordinators', staffingExpected, true),
    makeLine('Transportation', transportExpected, 'Guest shuttle/logistics', transportExpected, false),
    makeLine('Safety and security', safetyExpected, 'Security & first-aid', safetyExpected, true),
    makeLine('Cleaning and waste management', cleaningExpected, 'Post-event cleanup', cleaningExpected, true),
    makeLine('Taxes and service charges', taxesExpected, 'Est. 5% service/GST buffer', taxesExpected, true),
    makeLine('Contingency', contingencyExpected, '5% emergency reserve', contingencyExpected, true),
  ].filter((l) => l.expectedAmount > 0 || l.isMandatory);

  const totalEstimated = lines.reduce((acc, l) => acc + l.expectedAmount, 0);
  const remainingBudget = Math.round(userBudget - totalEstimated);
  const shortfall = totalEstimated > userBudget ? totalEstimated - userBudget : 0;
  const costPerGuest = Math.round(totalEstimated / guests);

  // Intelligent Budget Negotiation Alternatives when shortfall > 0
  const alternatives: BudgetAlternative[] = [];
  if (shortfall > 0) {
    if (consultation.cateringQuality === 'luxury' || consultation.cateringQuality === 'premium') {
      const nextTier: QualityTier = consultation.cateringQuality === 'luxury' ? 'premium' : 'standard';
      const savings = guests * (CATERING_PER_PLATE[consultation.cateringQuality] - CATERING_PER_PLATE[nextTier]);
      alternatives.push({
        id: 'alt_catering_tier',
        title: `Switch Catering from ${consultation.cateringQuality} to ${nextTier}`,
        description: `Keeps full buffet service for ${guests} guests while saving ${formatINR(savings)}.`,
        savingsINR: savings,
        targetCategory: 'cateringQuality',
        newQualityOrAction: nextTier,
      });
    }

    if (consultation.decorQuality === 'luxury' || consultation.decorQuality === 'premium') {
      const nextTier: QualityTier = consultation.decorQuality === 'luxury' ? 'premium' : 'standard';
      const savings = DECOR_TIER_COST[consultation.decorQuality] - DECOR_TIER_COST[nextTier];
      alternatives.push({
        id: 'alt_decor_tier',
        title: `Keep stage backdrop, simplify decor to ${nextTier}`,
        description: `Preserves main stage focus while saving ${formatINR(savings)} on non-essential styling.`,
        savingsINR: savings,
        targetCategory: 'decorQuality',
        newQualityOrAction: nextTier,
      });
    }

    if (consultation.venueType === 'Luxury hotel' || consultation.venueType === 'Convention centre') {
      const savings = (VENUE_BASE_COST[consultation.venueType] ?? 50000) - VENUE_BASE_COST['Banquet hall'];
      alternatives.push({
        id: 'alt_venue_type',
        title: 'Switch venue preference to Banquet hall',
        description: `Maintains AC indoor comfort and stage setup while saving ${formatINR(savings)}.`,
        savingsINR: savings,
        targetCategory: 'venueType',
        newQualityOrAction: 'Banquet hall',
      });
    }

    const optionalServicesSavings =
      (consultation.services['DJ'] === 'optional' ? 9000 : 0) +
      (consultation.services['LED screens'] === 'optional' ? 12000 : 0) +
      (consultation.services['Videography'] === 'optional' ? 14000 : 0);
    if (optionalServicesSavings > 0) {
      alternatives.push({
        id: 'alt_optional_services',
        title: 'Pause optional add-on services (DJ / LED / Videography)',
        description: `Frees up ${formatINR(optionalServicesSavings)} while keeping all must-have requirements.`,
        savingsINR: optionalServicesSavings,
        targetCategory: 'optionalServices',
        newQualityOrAction: 'not_required',
      });
    }
  }

  return {
    lines,
    totalEstimated,
    remainingBudget,
    costPerGuest,
    shortfall,
    alternatives,
  };
}
