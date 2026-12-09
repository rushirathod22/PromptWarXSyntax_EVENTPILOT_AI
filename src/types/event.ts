import type { ClientConsultation } from './consultation';

export type PlanningMode = 'normal' | 'accelerated' | 'rapid-execution';

export interface EventInput {
  eventType: string;
  eventDate: string; // YYYY-MM-DD
  budget: number;    // INR
  guestCount: number;
  location?: string; // Optional city/area for EventPilot Local
  consultation?: ClientConsultation; // Full 6-step EventPilot 2.0 consultation
}

export interface DateIntelligence {
  currentDate: string;
  eventDate: string;
  daysUntilEvent: number;
  isPast: boolean;
  isSameDay: boolean;
  isValid: boolean;
  planningMode: PlanningMode;
  modeLabel: string;
  modeDescription: string;
  warnings: string[];
}

export const PRESET_EVENT_TYPES = [
  'College Fest',
  'Technical Workshop',
  'Hackathon',
  'Birthday Party',
  'Conference',
  'Cultural Event',
  'Seminar',
  'Wedding',
  'Custom Event',
] as const;
