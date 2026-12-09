import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  IndianRupee,
  Users,
  Sparkles,
  Rocket,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  ArrowLeft,
  ArrowRight,
  Save,
  SkipForward,
  Building2,
  Palette,
  Utensils,
  Music,
  Wallet,
  Wand2,
  MapPin,
  Search,
  ExternalLink,
} from 'lucide-react';
import {
  PRESET_EVENT_TYPES,
  VENUE_TYPES,
  DECOR_THEMES,
  DECOR_ELEMENTS,
  ADDITIONAL_SERVICES,
  type ClientConsultation,
  type EventInput,
  type LocalVendor,
  type QualityTier,
  type ServicePreference,
} from '../types';
import { analyzeEventDate } from '../validation';
import { addDaysISO, formatINR, getTodayISO, cn } from '../utils/formatters';
import { checkApiHealth, type HealthStatus } from '../services/geminiService';
import {
  createDefaultConsultation,
  estimateRealisticBudget,
} from '../services/realisticBudgetEngine';
import { VenueMap } from '../components/map/VenueMap';

interface EventSetupPageProps {
  onLaunch: (input: EventInput, useDemoMode: boolean) => void;
  isRunning: boolean;
  prefill?: { eventType?: string; eventDate?: string; budget?: number; guestCount?: number } | null;
}

const STEPS = [
  { id: 1, label: 'Event Basics', icon: Sparkles },
  { id: 2, label: 'Venue', icon: Building2 },
  { id: 3, label: 'Decor & Theme', icon: Palette },
  { id: 4, label: 'Catering', icon: Utensils },
  { id: 5, label: 'Services', icon: Music },
  { id: 6, label: 'Budget & Launch', icon: Wallet },
] as const;

const QUALITY_TIERS: { id: QualityTier; label: string; desc: string }[] = [
  { id: 'economical', label: 'Economical', desc: 'Simple, functional & cost-focused' },
  { id: 'standard', label: 'Standard', desc: 'Coordinated & professionally styled' },
  { id: 'premium', label: 'Premium', desc: 'High-grade materials & rich presentation' },
  { id: 'luxury', label: 'Luxury', desc: 'Custom bespoke design & elaborate stations' },
];

const STORAGE_KEY = 'eventpilot_consultation_draft_v2';

export const EventSetupPage: React.FC<EventSetupPageProps> = ({
  onLaunch,
  isRunning,
  prefill,
}) => {
  const today = useMemo(() => getTodayISO(), []);
  const defaultDate = useMemo(() => addDaysISO(today, 21), [today]);

  const initialPreset =
    prefill?.eventType &&
    PRESET_EVENT_TYPES.includes(prefill.eventType as (typeof PRESET_EVENT_TYPES)[number])
      ? prefill.eventType
      : prefill?.eventType
        ? 'Custom Event'
        : 'College Fest';

  const [step, setStep] = useState<number>(1);
  const [selectedPreset, setSelectedPreset] = useState<string>(initialPreset);
  const [customEventName, setCustomEventName] = useState<string>(
    initialPreset === 'Custom Event' && prefill?.eventType ? prefill.eventType : ''
  );
  const [eventDate, setEventDate] = useState<string>(prefill?.eventDate || defaultDate);
  const [budgetStr, setBudgetStr] = useState<string>(String(prefill?.budget ?? 100000));
  const [guestsStr, setGuestsStr] = useState<string>(String(prefill?.guestCount ?? 300));

  const [consultation, setConsultation] = useState<ClientConsultation>(() =>
    createDefaultConsultation(
      prefill?.eventType || 'College Fest',
      ''
    )
  );

  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [citySuggestions, setCitySuggestions] = useState<
    { displayName: string; shortName: string }[]
  >([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [preferDemoMode, setPreferDemoMode] = useState<boolean>(false);

  // Live venue suggestions & map center in Step 2
  const [suggestedVenues, setSuggestedVenues] = useState<LocalVendor[]>([]);
  const [venueCenter, setVenueCenter] = useState<{ lat: number; lon: number } | null>(null);
  const [venuesLoading, setVenuesLoading] = useState(false);
  const [venuesError, setVenuesError] = useState<string | null>(null);
  const [lastFetchedVenueKey, setLastFetchedVenueKey] = useState<string>('');

  // Gemini live budget calibration in Step 6
  const [geminiEstimate, setGeminiEstimate] = useState<{
    lines: ReturnType<typeof estimateRealisticBudget>['lines'];
    totalEstimated: number;
    remainingBudget: number;
    costPerGuest: number;
    shortfall: number;
    alternatives: ReturnType<typeof estimateRealisticBudget>['alternatives'];
    calibrationNote?: string;
  } | null>(null);
  const [calibrating, setCalibrating] = useState(false);

  useEffect(() => {
    checkApiHealth().then((h) => {
      setHealth(h);
      if (!h.geminiConfigured) {
        setPreferDemoMode(true);
      }
    });
  }, []);

  // Load saved draft only if no explicit prefill was passed from landing hero
  useEffect(() => {
    if (prefill?.eventType) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.consultation) setConsultation(parsed.consultation);
        if (parsed.budgetStr) setBudgetStr(parsed.budgetStr);
        if (parsed.guestsStr) setGuestsStr(parsed.guestsStr);
      }
    } catch {
      // ignore storage errors
    }
  }, [prefill]);

  // City autocomplete
  useEffect(() => {
    const q = consultation.city.trim();
    if (q.length < 2) {
      setCitySuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/locations/suggest?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        setCitySuggestions(Array.isArray(data?.suggestions) ? data.suggestions : []);
      } catch {
        setCitySuggestions([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [consultation.city]);

  const eventType =
    selectedPreset === 'Custom Event' ? customEventName.trim() : selectedPreset;
  const budget = Number(budgetStr);
  const guestCount = Number(guestsStr);

  const fetchSuggestedVenues = async (cityName: string, vType: string) => {
    if (cityName.trim().length < 2) return;
    setVenuesLoading(true);
    setVenuesError(null);
    const cat =
      vType === 'Outdoor lawn' || vType === 'Farmhouse'
        ? 'Outdoor lawns'
        : vType === 'Banquet hall' || vType === 'Luxury hotel'
          ? 'Banquet halls'
          : 'Event venues';

    try {
      const res = await fetch('/api/vendors/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location: cityName.trim(),
          category: cat,
          eventType: eventType || 'Event',
          guestCount: Number(guestsStr) || 100,
          budget: Number(budgetStr) || 100000,
          budgetCategories: [{ category: 'Venue rental', estimatedAmount: Math.round((Number(budgetStr) || 100000) * 0.25) }],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || 'Could not fetch venues.');
      if (data?.center && Number.isFinite(data.center.lat) && Number.isFinite(data.center.lon)) {
        setVenueCenter(data.center);
      }
      setSuggestedVenues(Array.isArray(data?.vendors) ? data.vendors : []);
      setLastFetchedVenueKey(`${cityName.trim().toLowerCase()}_${vType}`);
    } catch (err) {
      setVenuesError(err instanceof Error ? err.message : 'Unable to load venues.');
    } finally {
      setVenuesLoading(false);
    }
  };

  useEffect(() => {
    if (step === 2 && consultation.venueMode !== 'already_have' && consultation.city.trim().length >= 2) {
      const key = `${consultation.city.trim().toLowerCase()}_${consultation.venueType}`;
      if (key !== lastFetchedVenueKey && !venuesLoading) {
        fetchSuggestedVenues(consultation.city, consultation.venueType);
      }
    }
  }, [step, consultation.city, consultation.venueType, consultation.venueMode]); // eslint-disable-line react-hooks/exhaustive-deps
  const dateIntel = useMemo(() => analyzeEventDate(eventDate), [eventDate]);

  const isEventTypeValid = eventType.length >= 2;
  const isBudgetValid = Number.isFinite(budget) && budget >= 1000;
  const isGuestsValid = Number.isInteger(guestCount) && guestCount >= 1;
  const canLaunch =
    isEventTypeValid && dateIntel.isValid && isBudgetValid && isGuestsValid && !isRunning;

  const localBudgetEstimate = useMemo(
    () =>
      estimateRealisticBudget({
        guestCount: isGuestsValid ? guestCount : 100,
        userBudget: isBudgetValid ? budget : 100000,
        consultation,
      }),
    [guestCount, isGuestsValid, budget, isBudgetValid, consultation]
  );

  const budgetEstimate = geminiEstimate ?? localBudgetEstimate;

  const handleCalibrateWithGemini = async () => {
    setCalibrating(true);
    try {
      const res = await fetch('/api/consultation/estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType: eventType || 'Event',
          guestCount: isGuestsValid ? guestCount : 100,
          userBudget: isBudgetValid ? budget : 100000,
          consultation,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.lines) && data.lines.length > 0) {
          setGeminiEstimate(data);
          setSavedNotice(data.calibrationNote || 'Refined cost estimates with Gemini AI.');
          setTimeout(() => setSavedNotice(null), 2500);
        }
      }
    } catch {
      // keep local benchmark fallback
    } finally {
      setCalibrating(false);
    }
  };

  useEffect(() => {
    if (step === 6 && health?.geminiConfigured && !preferDemoMode && !geminiEstimate && !calibrating) {
      handleCalibrateWithGemini();
    }
  }, [step, health?.geminiConfigured, preferDemoMode]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSaveProgress = () => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ consultation, budgetStr, guestsStr, eventDate, selectedPreset })
      );
      setSavedNotice('Progress saved locally.');
      setTimeout(() => setSavedNotice(null), 2000);
    } catch {
      setSavedNotice('Unable to save progress.');
    }
  };

  const handleApplyAIRecommendations = () => {
    const recommended = createDefaultConsultation(eventType || 'College Fest', consultation.city);
    // Automatically tune tiers to fit the user's budget ceiling
    if (budget / Math.max(1, guestCount) < 400) {
      recommended.cateringQuality = 'economical';
      recommended.decorQuality = 'economical';
    } else if (budget / Math.max(1, guestCount) < 850) {
      recommended.cateringQuality = 'standard';
      recommended.decorQuality = 'standard';
    }
    setConsultation((prev) => ({
      ...recommended,
      eventName: prev.eventName || eventType,
      city: prev.city,
      localityOrPin: prev.localityOrPin,
    }));
    setSavedNotice('AI specialists tuned preferences to match your event & budget.');
    setTimeout(() => setSavedNotice(null), 2500);
  };

  const handleApplyAlternative = (altId: string, targetCategory: string, newVal: string) => {
    setGeminiEstimate(null);
    setConsultation((prev) => {
      if (targetCategory === 'cateringQuality') {
        return { ...prev, cateringQuality: newVal as QualityTier };
      }
      if (targetCategory === 'decorQuality') {
        return { ...prev, decorQuality: newVal as QualityTier };
      }
      if (targetCategory === 'venueType') {
        return { ...prev, venueType: newVal };
      }
      if (targetCategory === 'optionalServices') {
        const nextServices = { ...prev.services };
        for (const [k, v] of Object.entries(nextServices)) {
          if (v === 'optional') nextServices[k] = 'not_required';
        }
        return { ...prev, services: nextServices };
      }
      return prev;
    });
    setSavedNotice(`Applied cost-saving adjustment (${altId.replace('alt_', '')}).`);
    setTimeout(() => setSavedNotice(null), 2000);
  };

  const toggleDecorElement = (el: string) => {
    setConsultation((prev) => ({
      ...prev,
      decorElements: prev.decorElements.includes(el)
        ? prev.decorElements.filter((x) => x !== el)
        : [...prev.decorElements, el],
    }));
  };

  const setServicePref = (name: string, pref: ServicePreference) => {
    setConsultation((prev) => ({
      ...prev,
      services: { ...prev.services, [name]: pref },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canLaunch) return;
    const loc = [consultation.city.trim(), consultation.localityOrPin.trim()]
      .filter(Boolean)
      .join(', ');
    onLaunch(
      {
        eventType,
        eventDate,
        budget: Math.round(budget),
        guestCount,
        ...(loc ? { location: loc } : {}),
        consultation,
      },
      preferDemoMode
    );
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header + Save / AI Assist Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Guided Event Consultation
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Step {step} of 6 • Share your vision so Mastermind, Workhorse & Devil&apos;s Advocate plan accurately.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleApplyAIRecommendations}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-3.5 py-2 text-xs font-semibold text-[#6366F1] hover:brightness-95"
          >
            <Wand2 className="h-3.5 w-3.5" />
            AI Recommend
          </button>
          <button
            type="button"
            onClick={handleSaveProgress}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:border-[#0284C7]"
          >
            <Save className="h-3.5 w-3.5 text-[#0284C7]" />
            Save Progress
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="rounded-2xl bg-[#E8F8EF] px-4 py-2.5 text-xs font-semibold text-[#218653]">
          {savedNotice}
        </div>
      )}

      {/* 6-Step Progress Stepper */}
      <div className="saas-card rounded-3xl p-4">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const active = step === s.id;
            const completed = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={cn(
                  'flex flex-col items-center gap-1 rounded-2xl px-2 py-2.5 text-center transition',
                  active
                    ? 'bg-[#E0F2FE] text-[#0369A1]'
                    : completed
                      ? 'bg-[#E8F8EF]/70 text-[#218653]'
                      : 'text-[#64748B] hover:bg-[#F6FAFF]'
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="text-[11px] font-semibold">
                  {s.id}. {s.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <AnimatePresence mode="wait">
          {/* STEP 1: EVENT BASICS */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              className="space-y-6"
            >
              <div className="saas-card rounded-3xl p-6">
                <label className="mb-3 block text-sm font-bold text-[#0F172A]">
                  Event Category *
                </label>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {PRESET_EVENT_TYPES.map((preset) => (
                    <button
                      type="button"
                      key={preset}
                      onClick={() => setSelectedPreset(preset)}
                      className={cn(
                        'rounded-2xl border px-3.5 py-2.5 text-left text-xs font-semibold transition',
                        selectedPreset === preset
                          ? 'border-[#0284C7] bg-[#E0F2FE] text-[#0369A1]'
                          : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0284C7]'
                      )}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                {selectedPreset === 'Custom Event' && (
                  <input
                    type="text"
                    value={customEventName}
                    onChange={(e) => setCustomEventName(e.target.value)}
                    placeholder="Enter your custom event type..."
                    className="mt-3 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-4 py-2.5 text-sm text-[#0F172A] focus:border-[#0284C7] focus:outline-none"
                  />
                )}
              </div>

              <div className="saas-card grid gap-4 rounded-3xl p-6 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label htmlFor="c-event-name" className="block text-xs font-semibold text-[#475569]">
                    Event Name / Title
                  </label>
                  <input
                    id="c-event-name"
                    type="text"
                    value={consultation.eventName}
                    onChange={(e) => setConsultation({ ...consultation, eventName: e.target.value })}
                    placeholder="e.g., TechSpark 2026"
                    className="mt-1.5 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0284C7] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="wizard-date" className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                    <Calendar className="h-3.5 w-3.5 text-[#6366F1]" />
                    Event Date *
                  </label>
                  <input
                    id="wizard-date"
                    type="date"
                    min={today}
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm font-medium text-[#0F172A] focus:border-[#0284C7] focus:outline-none"
                  />
                  <div className="mt-1 text-[11px] font-semibold text-[#6366F1]">
                    {dateIntel.isValid ? `${dateIntel.modeLabel} (${dateIntel.daysUntilEvent}d left)` : dateIntel.warnings[0]}
                  </div>
                </div>

                <div>
                  <label htmlFor="wizard-guests" className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                    <Users className="h-3.5 w-3.5 text-[#0284C7]" />
                    Expected Guests *
                  </label>
                  <input
                    id="wizard-guests"
                    type="number"
                    min={1}
                    value={guestsStr}
                    onChange={(e) => setGuestsStr(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] focus:border-[#0284C7] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="c-start-time" className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                    <Clock className="h-3.5 w-3.5 text-[#0284C7]" />
                    Start Time
                  </label>
                  <input
                    id="c-start-time"
                    type="time"
                    value={consultation.startTime}
                    onChange={(e) => setConsultation({ ...consultation, startTime: e.target.value })}
                    className="mt-1.5 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="c-end-time" className="block text-xs font-semibold text-[#475569]">
                    End Time
                  </label>
                  <input
                    id="c-end-time"
                    type="time"
                    value={consultation.endTime}
                    onChange={(e) => setConsultation({ ...consultation, endTime: e.target.value })}
                    className="mt-1.5 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="c-setting" className="block text-xs font-semibold text-[#475569]">
                    Setting Preference
                  </label>
                  <select
                    id="c-setting"
                    value={consultation.indoorOutdoor}
                    onChange={(e) =>
                      setConsultation({
                        ...consultation,
                        indoorOutdoor: e.target.value as ClientConsultation['indoorOutdoor'],
                      })
                    }
                    className="mt-1.5 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none"
                  >
                    <option value="indoor">Indoor</option>
                    <option value="outdoor">Outdoor</option>
                    <option value="hybrid">Hybrid (Indoor + Outdoor)</option>
                  </select>
                </div>

                {/* City with live autocomplete */}
                <div className="relative">
                  <label htmlFor="wizard-location" className="block text-xs font-semibold text-[#475569]">
                    City (for EventPilot Local)
                  </label>
                  <input
                    id="wizard-location"
                    type="text"
                    value={consultation.city}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                    onChange={(e) => {
                      setConsultation({ ...consultation, city: e.target.value });
                      setShowSuggestions(true);
                    }}
                    placeholder="e.g., Pune, Mumbai, Bengaluru"
                    className="mt-1.5 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0284C7] focus:outline-none"
                  />
                  {showSuggestions && citySuggestions.length > 0 && (
                    <ul className="absolute inset-x-0 z-20 mt-1 max-h-44 overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white p-1.5 shadow-lg">
                      {citySuggestions.map((s, idx) => (
                        <li key={idx}>
                          <button
                            type="button"
                            onMouseDown={() => {
                              setConsultation({ ...consultation, city: s.shortName });
                              setShowSuggestions(false);
                            }}
                            className="w-full rounded-xl px-3 py-1.5 text-left text-xs hover:bg-[#F0F9FF]"
                          >
                            <div className="font-semibold text-[#0F172A]">{s.shortName}</div>
                            <div className="truncate text-[10px] text-[#64748B]">{s.displayName}</div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <label htmlFor="c-locality" className="block text-xs font-semibold text-[#475569]">
                    Locality or PIN Code
                  </label>
                  <input
                    id="c-locality"
                    type="text"
                    value={consultation.localityOrPin}
                    onChange={(e) => setConsultation({ ...consultation, localityOrPin: e.target.value })}
                    placeholder="e.g., Koregaon Park / 411001"
                    className="mt-1.5 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="c-desc" className="block text-xs font-semibold text-[#475569]">
                    Occasion Notes
                  </label>
                  <input
                    id="c-desc"
                    type="text"
                    value={consultation.occasionDescription}
                    onChange={(e) => setConsultation({ ...consultation, occasionDescription: e.target.value })}
                    placeholder="Key goals or special theme..."
                    className="mt-1.5 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 2: VENUE REQUIREMENTS */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              className="saas-card space-y-6 rounded-3xl p-6"
            >
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">Venue Preference</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {[
                    { id: 'already_have', label: 'A. I already have a venue' },
                    { id: 'find_suitable', label: 'B. Find a suitable venue' },
                    { id: 'recommend_best', label: 'C. Recommend best for budget' },
                  ].map((opt) => (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() =>
                        setConsultation({
                          ...consultation,
                          venueMode: opt.id as ClientConsultation['venueMode'],
                        })
                      }
                      className={cn(
                        'rounded-2xl border p-3.5 text-left text-xs font-semibold transition',
                        consultation.venueMode === opt.id
                          ? 'border-[#0284C7] bg-[#E0F2FE] text-[#0369A1]'
                          : 'border-[#E2E8F0] bg-[#F6FAFF] text-[#475569]'
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569]">Venue Type</label>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {VENUE_TYPES.map((vt) => (
                    <button
                      type="button"
                      key={vt}
                      onClick={() => setConsultation({ ...consultation, venueType: vt })}
                      className={cn(
                        'rounded-xl border px-3 py-2 text-left text-xs font-semibold transition',
                        consultation.venueType === vt
                          ? 'border-[#0284C7] bg-[#E0F2FE] text-[#0369A1]'
                          : 'border-[#E2E8F0] bg-white text-[#475569]'
                      )}
                    >
                      {vt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Venue Suggestions from City */}
              {consultation.venueMode !== 'already_have' && (
                <div className="rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                        <MapPin className="h-3.5 w-3.5 text-[#0284C7]" />
                        {consultation.city.trim()
                          ? `Suggested Real Venues in ${consultation.city}`
                          : 'Enter a city in Step 1 (or below) to load real venues'}
                      </div>
                      <p className="text-[11px] text-[#64748B]">
                        Select a venue to lock its estimated cost into your Event Budget.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={consultation.city}
                        onChange={(e) => setConsultation({ ...consultation, city: e.target.value })}
                        placeholder="City (e.g. Pune)"
                        className="w-36 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs text-[#0F172A]"
                      />
                      <button
                        type="button"
                        disabled={venuesLoading || consultation.city.trim().length < 2}
                        onClick={() => fetchSuggestedVenues(consultation.city, consultation.venueType)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#0284C7] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        <Search className="h-3 w-3" />
                        {venuesLoading ? 'Loading...' : 'Find Venues'}
                      </button>
                    </div>
                  </div>

                  {consultation.selectedVenue && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#BBE7CE] bg-[#E8F8EF] px-3.5 py-2.5 text-xs">
                      <div className="font-semibold text-[#218653]">
                        Selected Venue: <strong>{consultation.selectedVenue.name}</strong> ({formatINR(consultation.selectedVenue.estimatedCostINR)} est.)
                      </div>
                      <button
                        type="button"
                        onClick={() => setConsultation({ ...consultation, selectedVenue: null })}
                        className="font-semibold text-[#0F172A] underline"
                      >
                        Clear
                      </button>
                    </div>
                  )}

                  {venuesError && (
                    <div className="mt-3 rounded-xl bg-[#FDECEC] p-2.5 text-xs text-[#C34B55]">
                      {venuesError}
                    </div>
                  )}

                  {/* Interactive Map right inside Step 2 */}
                  {venueCenter && (
                    <div className="mt-3 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
                      <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2 text-[11px] font-semibold text-[#0F172A]">
                        <span>Interactive Venue Map ({suggestedVenues.length} pins in {consultation.city})</span>
                        <span className="text-[#64748B]">Click any pin to select</span>
                      </div>
                      <VenueMap
                        center={venueCenter}
                        vendors={suggestedVenues}
                        selectedVendorId={consultation.selectedVenue?.id}
                        heightClass="h-56"
                        onSelectVendor={(v) =>
                          setConsultation({
                            ...consultation,
                            selectedVenue: {
                              id: v.id,
                              name: v.name,
                              address: v.address,
                              distanceKm: v.distanceKm,
                              estimatedCostINR:
                                v.estimatedCostINR || Math.round((Number(budgetStr) || 100000) * 0.25),
                              sourceUrl: v.sourceUrl,
                              photoUrl: v.photoUrl,
                            },
                          })
                        }
                      />
                    </div>
                  )}

                  {suggestedVenues.length > 0 && (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {suggestedVenues.slice(0, 6).map((v) => {
                        const isSelected = consultation.selectedVenue?.id === v.id;
                        const estCost = v.estimatedCostINR || Math.round((Number(budgetStr) || 100000) * 0.25);
                        return (
                          <div
                            key={v.id}
                            className={cn(
                              'flex flex-col justify-between overflow-hidden rounded-2xl border bg-white transition',
                              isSelected ? 'border-[#0284C7] ring-2 ring-[#0284C7]/30' : 'border-[#E2E8F0]'
                            )}
                          >
                            <div>
                              {v.photoUrl && (
                                <img
                                  src={v.photoUrl}
                                  alt={v.name}
                                  className="h-24 w-full object-cover"
                                  loading="lazy"
                                />
                              )}
                              <div className="p-3">
                                <div className="flex items-start justify-between gap-1">
                                  <div className="text-xs font-bold text-[#0F172A]">{v.name}</div>
                                  <span className="shrink-0 rounded-full bg-[#E0F2FE] px-2 py-0.5 text-[10px] font-semibold text-[#0369A1]">
                                    {v.distanceKm !== null ? `${v.distanceKm} km` : 'Nearby'}
                                  </span>
                                </div>
                                <div className="mt-0.5 truncate text-[11px] text-[#64748B]">{v.address}</div>
                                <div className="mt-1.5 text-xs font-bold text-[#0284C7]">
                                  Est. {formatINR(estCost)}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center justify-between border-t border-[#E2E8F0] px-3 py-2 text-[11px]">
                              <a
                                href={v.sourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-[#475569] hover:text-[#0284C7]"
                              >
                                Map <ExternalLink className="h-3 w-3" />
                              </a>
                              <button
                                type="button"
                                onClick={() =>
                                  setConsultation({
                                    ...consultation,
                                    selectedVenue: {
                                      id: v.id,
                                      name: v.name,
                                      address: v.address,
                                      distanceKm: v.distanceKm,
                                      estimatedCostINR: estCost,
                                      sourceUrl: v.sourceUrl,
                                      photoUrl: v.photoUrl,
                                    },
                                  })
                                }
                                className={cn(
                                  'rounded-lg px-2.5 py-1 font-semibold',
                                  isSelected
                                    ? 'bg-[#218653] text-white'
                                    : 'bg-[#E0F2FE] text-[#0369A1] hover:bg-[#BAE6FD]'
                                )}
                              >
                                {isSelected ? 'Selected' : 'Select Venue'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="c-seating" className="block text-xs font-bold text-[#475569]">
                    Seating Arrangement
                  </label>
                  <select
                    id="c-seating"
                    value={consultation.seatingArrangement}
                    onChange={(e) =>
                      setConsultation({
                        ...consultation,
                        seatingArrangement: e.target.value as ClientConsultation['seatingArrangement'],
                      })
                    }
                    className="mt-1.5 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm text-[#0F172A]"
                  >
                    <option value="theatre">Theatre Rows</option>
                    <option value="banquet_rounds">Banquet Round Tables</option>
                    <option value="classroom">Classroom / Workshop Desks</option>
                    <option value="mixed_lounge">Mixed Lounge & Standing</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#475569]">Essential Facilities</label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(
                      [
                        ['acRequired', 'AC'],
                        ['parkingRequired', 'Parking'],
                        ['stageRequired', 'Stage'],
                        ['kitchenRequired', 'Kitchen'],
                        ['powerBackup', 'Power Backup'],
                        ['restroomsRequired', 'Restrooms'],
                        ['accessibilityRequired', 'Wheelchair Access'],
                        ['weatherBackup', 'Rain Backup'],
                      ] as const
                    ).map(([key, label]) => {
                      const active = consultation[key];
                      return (
                        <button
                          type="button"
                          key={key}
                          onClick={() => setConsultation({ ...consultation, [key]: !active })}
                          className={cn(
                            'rounded-full border px-3 py-1 text-xs font-semibold transition',
                            active
                              ? 'border-[#0284C7] bg-[#E0F2FE] text-[#0369A1]'
                              : 'border-[#E2E8F0] bg-white text-[#64748B]'
                          )}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 3: DECORATION & EVENT THEME */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              className="saas-card space-y-6 rounded-3xl p-6"
            >
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">Choose Your Event Theme</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {DECOR_THEMES.map((theme) => {
                    const active = consultation.themeStyle === theme.label;
                    return (
                      <button
                        type="button"
                        key={theme.id}
                        onClick={() => setConsultation({ ...consultation, themeStyle: theme.label })}
                        className={cn(
                          'overflow-hidden rounded-2xl border text-left transition',
                          active ? 'border-[#0284C7] ring-2 ring-[#0284C7]/30' : 'border-[#E2E8F0]'
                        )}
                      >
                        <img src={theme.image} alt={theme.label} className="h-28 w-full object-cover" loading="lazy" />
                        <div className="bg-white p-3">
                          <div className="text-xs font-bold text-[#0F172A]">{theme.label}</div>
                          <div className="mt-0.5 text-[11px] text-[#64748B]">{theme.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569]">Decoration Quality Tier</label>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-4">
                  {QUALITY_TIERS.map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => setConsultation({ ...consultation, decorQuality: t.id })}
                      className={cn(
                        'rounded-2xl border p-3 text-left transition',
                        consultation.decorQuality === t.id
                          ? 'border-[#0284C7] bg-[#E0F2FE] text-[#0369A1]'
                          : 'border-[#E2E8F0] bg-[#F6FAFF] text-[#475569]'
                      )}
                    >
                      <div className="text-xs font-bold">{t.label}</div>
                      <div className="mt-0.5 text-[11px] opacity-85">{t.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569]">
                  Customize Decoration Elements ({consultation.decorElements.length} selected)
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {DECOR_ELEMENTS.map((el) => {
                    const active = consultation.decorElements.includes(el);
                    return (
                      <button
                        type="button"
                        key={el}
                        onClick={() => toggleDecorElement(el)}
                        className={cn(
                          'rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                          active
                            ? 'border-[#0284C7] bg-[#E0F2FE] text-[#0369A1]'
                            : 'border-[#E2E8F0] bg-white text-[#475569]'
                        )}
                      >
                        {el}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 4: CATERING & FOOD */}
          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              className="saas-card space-y-6 rounded-3xl p-6"
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="c-diet" className="block text-xs font-bold text-[#475569]">
                    Dietary Menu
                  </label>
                  <select
                    id="c-diet"
                    value={consultation.dietaryType}
                    onChange={(e) =>
                      setConsultation({
                        ...consultation,
                        dietaryType: e.target.value as ClientConsultation['dietaryType'],
                      })
                    }
                    className="mt-1.5 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm"
                  >
                    <option value="veg">Pure Vegetarian</option>
                    <option value="non_veg">Non-Vegetarian</option>
                    <option value="both">Both Veg & Non-Veg</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="c-service-style" className="block text-xs font-bold text-[#475569]">
                    Service Style
                  </label>
                  <select
                    id="c-service-style"
                    value={consultation.serviceStyle}
                    onChange={(e) =>
                      setConsultation({
                        ...consultation,
                        serviceStyle: e.target.value as ClientConsultation['serviceStyle'],
                      })
                    }
                    className="mt-1.5 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm"
                  >
                    <option value="buffet">Buffet Service</option>
                    <option value="plated">Plated Seated Service</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="c-cuisine" className="block text-xs font-bold text-[#475569]">
                    Cuisine Preference
                  </label>
                  <input
                    id="c-cuisine"
                    type="text"
                    value={consultation.cuisinePreference}
                    onChange={(e) => setConsultation({ ...consultation, cuisinePreference: e.target.value })}
                    className="mt-1.5 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569]">Catering Quality Tier</label>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-4">
                  {QUALITY_TIERS.map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => setConsultation({ ...consultation, cateringQuality: t.id })}
                      className={cn(
                        'rounded-2xl border p-3 text-left transition',
                        consultation.cateringQuality === t.id
                          ? 'border-[#0284C7] bg-[#E0F2FE] text-[#0369A1]'
                          : 'border-[#E2E8F0] bg-[#F6FAFF] text-[#475569]'
                      )}
                    >
                      <div className="text-xs font-bold">{t.label}</div>
                      <div className="mt-0.5 text-[11px] opacity-85">{t.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569]">Courses & Stations</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(
                    [
                      ['includeStarters', 'Starters'],
                      ['includeMainCourse', 'Main Course'],
                      ['includeDesserts', 'Desserts'],
                      ['includeBeverages', 'Beverages'],
                      ['includeLiveCounters', 'Live Counters'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      type="button"
                      key={key}
                      onClick={() => setConsultation({ ...consultation, [key]: !consultation[key] })}
                      className={cn(
                        'rounded-full border px-3.5 py-1.5 text-xs font-semibold',
                        consultation[key]
                          ? 'border-[#0284C7] bg-[#E0F2FE] text-[#0369A1]'
                          : 'border-[#E2E8F0] bg-white text-[#64748B]'
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="c-allergies" className="block text-xs font-bold text-[#475569]">
                  Dietary Restrictions / Allergies / Special Guest Notes
                </label>
                <input
                  id="c-allergies"
                  type="text"
                  value={consultation.allergiesOrNotes}
                  onChange={(e) => setConsultation({ ...consultation, allergiesOrNotes: e.target.value })}
                  placeholder="e.g., Jain meals for 20 guests, nut-free desserts..."
                  className="mt-1.5 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-4 py-2.5 text-sm"
                />
              </div>
            </motion.div>
          )}

          {/* STEP 5: ENTERTAINMENT & ADDITIONAL SERVICES */}
          {step === 5 && (
            <motion.div
              key="step5"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              className="saas-card rounded-3xl p-6"
            >
              <h2 className="text-base font-bold text-[#0F172A]">
                Entertainment, Production & Support Services
              </h2>
              <p className="mt-1 text-xs text-[#475569]">
                Mark each service as Required, Optional, Not Required, or let our AI recommend.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {ADDITIONAL_SERVICES.map((svc) => {
                  const val = consultation.services[svc] || 'optional';
                  return (
                    <div key={svc} className="rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] p-3.5">
                      <div className="text-xs font-bold text-[#0F172A]">{svc}</div>
                      <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
                        {(
                          [
                            ['required', 'Required'],
                            ['optional', 'Optional'],
                            ['not_required', 'Skip'],
                            ['recommend', 'Recommend'],
                          ] as const
                        ).map(([opt, label]) => (
                          <button
                            type="button"
                            key={opt}
                            onClick={() => setServicePref(svc, opt)}
                            className={cn(
                              'rounded-lg px-2 py-1 font-semibold transition',
                              val === opt
                                ? 'bg-[#0284C7] text-white'
                                : 'bg-white text-[#475569] hover:bg-[#E0F2FE]'
                            )}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 6: BUDGET, REALISTIC PREVIEW & INTELLIGENT NEGOTIATION */}
          {step === 6 && (
            <motion.div
              key="step6"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              className="space-y-6"
            >
              <div className="saas-card grid gap-4 rounded-3xl p-6 sm:grid-cols-3">
                <div>
                  <label htmlFor="wizard-budget" className="flex items-center gap-1.5 text-xs font-bold text-[#475569]">
                    <IndianRupee className="h-3.5 w-3.5 text-[#0284C7]" />
                    Maximum Total Budget (INR) *
                  </label>
                  <input
                    id="wizard-budget"
                    type="number"
                    min={1000}
                    step={500}
                    value={budgetStr}
                    onChange={(e) => setBudgetStr(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm font-bold text-[#0F172A]"
                  />
                  <div className="mt-1 text-xs font-semibold text-[#0284C7]">
                    {isBudgetValid ? formatINR(budget) : 'Min ₹1,000'}
                  </div>
                </div>

                <div>
                  <label htmlFor="c-spending" className="block text-xs font-bold text-[#475569]">
                    Spending Level
                  </label>
                  <select
                    id="c-spending"
                    value={consultation.spendingLevel}
                    onChange={(e) =>
                      setConsultation({
                        ...consultation,
                        spendingLevel: e.target.value as ClientConsultation['spendingLevel'],
                      })
                    }
                    className="mt-1.5 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm"
                  >
                    <option value="conservative">Conservative (Max Savings)</option>
                    <option value="balanced">Balanced (Value + Quality)</option>
                    <option value="premium">Premium Experience</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="c-flex" className="block text-xs font-bold text-[#475569]">
                    Budget Flexibility
                  </label>
                  <select
                    id="c-flex"
                    value={consultation.budgetFlexibility}
                    onChange={(e) =>
                      setConsultation({
                        ...consultation,
                        budgetFlexibility: e.target.value as ClientConsultation['budgetFlexibility'],
                      })
                    }
                    className="mt-1.5 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm"
                  >
                    <option value="strict">Strict Ceiling (Never Exceed)</option>
                    <option value="flexible_10">Flexible up to +10%</option>
                    <option value="flexible_20">Flexible up to +20%</option>
                  </select>
                </div>
              </div>

              {/* Realistic Evidence-Based Budget Preview */}
              <div className="saas-card rounded-3xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A]">
                      {geminiEstimate ? 'Gemini-Calibrated Cost Estimate' : 'Provisional Cost Estimate Preview'}
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      {geminiEstimate?.calibrationNote ||
                        'Calculated from your selected venue, catering tier, decor elements & services — not verified vendor quotes.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {health?.geminiConfigured && (
                      <button
                        type="button"
                        disabled={calibrating}
                        onClick={handleCalibrateWithGemini}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-3 py-1.5 text-xs font-semibold text-[#6366F1] hover:brightness-95 disabled:opacity-50"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {calibrating ? 'Calibrating...' : 'Refine with Gemini AI'}
                      </button>
                    )}
                    <div className="text-right">
                      <div className="text-xs text-[#64748B]">Est. Total / Per Guest</div>
                      <div className={cn('text-lg font-extrabold', budgetEstimate.shortfall > 0 ? 'text-[#C34B55]' : 'text-[#218653]')}>
                        {formatINR(budgetEstimate.totalEstimated)} ({formatINR(budgetEstimate.costPerGuest)}/guest)
                      </div>
                    </div>
                  </div>
                </div>

                {/* Intelligent Budget Negotiation Callout */}
                {budgetEstimate.shortfall > 0 && (
                  <div className="mt-4 rounded-2xl border border-[#F6C8CD] bg-[#FDECEC] p-4">
                    <div className="text-xs font-bold text-[#C34B55]">
                      Your selected preferences exceed your {formatINR(budget)} budget by {formatINR(budgetEstimate.shortfall)}.
                    </div>
                    <p className="mt-1 text-xs text-[#0F172A]">
                      Approve any suggested alternative below to bring the plan within your budget without losing must-haves:
                    </p>
                    <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                      {budgetEstimate.alternatives.map((alt) => (
                        <div key={alt.id} className="flex items-center justify-between gap-3 rounded-xl bg-white p-3 text-xs">
                          <div>
                            <div className="font-bold text-[#0F172A]">{alt.title}</div>
                            <div className="text-[11px] text-[#475569]">{alt.description}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleApplyAlternative(alt.id, alt.targetCategory, alt.newQualityOrAction)
                            }
                            className="shrink-0 rounded-lg bg-[#E0F2FE] px-3 py-1.5 font-bold text-[#0369A1] hover:bg-[#BAE6FD]"
                          >
                            Apply (-{formatINR(alt.savingsINR)})
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {budgetEstimate.lines.map((line) => (
                    <div key={line.category} className="rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] p-3 text-xs">
                      <div className="flex justify-between font-bold text-[#0F172A]">
                        <span>{line.category}</span>
                        <span className="text-[#0284C7]">{formatINR(line.expectedAmount)}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#64748B]">
                        {line.quantity} • Range {formatINR(line.estimatedMin)}–{formatINR(line.estimatedMax)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* AI Execution Engine Card */}
              <div className="saas-card rounded-3xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#6366F1]">
                      <Cpu className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#0F172A]">
                        AI Planning Engine
                        {health?.geminiConfigured ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F8EF] px-2.5 py-0.5 text-xs font-semibold text-[#218653]">
                            <CheckCircle2 className="h-3 w-3" />
                            Gemini Ready ({health.model})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF5DF] px-2.5 py-0.5 text-xs font-semibold text-[#AD761D]">
                            <AlertTriangle className="h-3 w-3" />
                            Server Key Not Configured
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#475569]">
                        {preferDemoMode
                          ? 'Demo Mode selected: runs clearly-labelled local simulation.'
                          : 'Live Gemini AI: runs Mastermind, Workhorse, and Devil’s Advocate on the backend.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] p-1 text-xs">
                    <button
                      type="button"
                      disabled={!health?.geminiConfigured}
                      onClick={() => setPreferDemoMode(false)}
                      className={cn(
                        'rounded-xl px-3.5 py-2 font-semibold transition',
                        !preferDemoMode && health?.geminiConfigured
                          ? 'cta-gradient text-white shadow-sm'
                          : 'text-[#475569] disabled:opacity-40'
                      )}
                    >
                      Live Gemini AI
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreferDemoMode(true)}
                      className={cn(
                        'rounded-xl px-3.5 py-2 font-semibold transition',
                        preferDemoMode ? 'bg-[#FFF5DF] text-[#AD761D]' : 'text-[#475569]'
                      )}
                    >
                      Demo Mode
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Navigation Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-5 py-2.5 text-xs font-semibold text-[#0F172A] disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>

          <div className="flex items-center gap-2.5">
            {step < 6 && (
              <>
                {step > 1 && (
                  <button
                    type="button"
                    onClick={() => setStep(6)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-semibold text-[#475569] hover:text-[#0F172A]"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    Skip to Budget & Launch
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(6, s + 1))}
                  className="cta-gradient inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-xs font-semibold text-white shadow-sm"
                >
                  Continue
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </>
            )}

            {step === 6 && (
              <button
                type="submit"
                disabled={!canLaunch}
                className="cta-gradient inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold text-white shadow-md disabled:opacity-45"
              >
                <Rocket className="h-4 w-4" />
                {isRunning ? 'Launching AI Specialists...' : 'Launch Agent Trio'}
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
};
