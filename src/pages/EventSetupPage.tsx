import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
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
} from 'lucide-react';
import { PRESET_EVENT_TYPES, type EventInput } from '../types';
import { analyzeEventDate } from '../validation';
import { addDaysISO, formatINR, getTodayISO, cn } from '../utils/formatters';
import { checkApiHealth, type HealthStatus } from '../services/geminiService';

interface EventSetupPageProps {
  onLaunch: (input: EventInput, useDemoMode: boolean) => void;
  isRunning: boolean;
  prefill?: { eventType?: string; eventDate?: string; budget?: number; guestCount?: number } | null;
}

export const EventSetupPage: React.FC<EventSetupPageProps> = ({ onLaunch, isRunning, prefill }) => {
  const today = useMemo(() => getTodayISO(), []);
  const defaultDate = useMemo(() => addDaysISO(today, 21), [today]);

  const initialPreset =
    prefill?.eventType && PRESET_EVENT_TYPES.includes(prefill.eventType as (typeof PRESET_EVENT_TYPES)[number])
      ? prefill.eventType
      : prefill?.eventType
        ? 'Custom Event'
        : 'College Fest';

  const [selectedPreset, setSelectedPreset] = useState<string>(initialPreset);
  const [customEventName, setCustomEventName] = useState<string>(
    initialPreset === 'Custom Event' && prefill?.eventType ? prefill.eventType : ''
  );
  const [eventDate, setEventDate] = useState<string>(prefill?.eventDate || defaultDate);
  const [budgetStr, setBudgetStr] = useState<string>(String(prefill?.budget ?? 100000));
  const [guestsStr, setGuestsStr] = useState<string>(String(prefill?.guestCount ?? 300));
  const [locationStr, setLocationStr] = useState<string>('');
  const [locationSuggestions, setLocationSuggestions] = useState<
    { displayName: string; shortName: string }[]
  >([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    const q = locationStr.trim();
    if (q.length < 2) {
      setLocationSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/locations/suggest?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        setLocationSuggestions(Array.isArray(data?.suggestions) ? data.suggestions : []);
      } catch {
        setLocationSuggestions([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [locationStr]);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [preferDemoMode, setPreferDemoMode] = useState<boolean>(false);

  useEffect(() => {
    checkApiHealth().then((h) => {
      setHealth(h);
      if (!h.geminiConfigured) {
        setPreferDemoMode(true);
      }
    });
  }, []);

  const eventType = selectedPreset === 'Custom Event' ? customEventName.trim() : selectedPreset;
  const budget = Number(budgetStr);
  const guestCount = Number(guestsStr);

  const dateIntel = useMemo(() => analyzeEventDate(eventDate), [eventDate]);

  const isEventTypeValid = eventType.length >= 2;
  const isBudgetValid = Number.isFinite(budget) && budget >= 1000;
  const isGuestsValid = Number.isInteger(guestCount) && guestCount >= 1;
  const canLaunch = isEventTypeValid && dateIntel.isValid && isBudgetValid && isGuestsValid && !isRunning;

  const completedCount = [
    isEventTypeValid,
    dateIntel.isValid,
    isBudgetValid,
    isGuestsValid,
  ].filter(Boolean).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canLaunch) return;
    onLaunch(
      {
        eventType,
        eventDate,
        budget: Math.round(budget),
        guestCount,
        ...(locationStr.trim() ? { location: locationStr.trim() } : {}),
      },
      preferDemoMode
    );
  };

  return (
    <div className="mx-auto max-w-4xl">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              Tell Us About Your Event
            </h1>
            <p className="mt-1 text-sm text-[#475569]">
              Share four quick details and our three AI specialists will prepare and verify your plan.
            </p>
          </div>
          <div className="rounded-full border border-[#E2E8F0] bg-white px-4 py-1.5 text-xs font-semibold text-[#0369A1] shadow-sm">
            {completedCount} of 4 details ready
          </div>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#E0F2FE]">
          <motion.div
            animate={{ width: `${(completedCount / 4) * 100}%` }}
            transition={{ duration: 0.3 }}
            className="cta-gradient h-full rounded-full"
          />
        </div>
      </motion.div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. Event Type */}
        <div className="saas-card rounded-3xl p-6 sm:p-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
              <Sparkles className="h-4 w-4 text-[#0284C7]" />
              1. What kind of event are you planning?
            </label>
            <span className="text-xs text-[#64748B]">Choose a preset or enter a custom event</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {PRESET_EVENT_TYPES.map((preset) => {
              const active = selectedPreset === preset;
              return (
                <button
                  type="button"
                  key={preset}
                  onClick={() => setSelectedPreset(preset)}
                  className={cn(
                    'rounded-2xl border px-4 py-3 text-left text-xs font-semibold transition',
                    active
                      ? 'border-[#0284C7] bg-[#EFF6FF] text-[#0369A1] shadow-sm'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0284C7]/50 hover:text-[#0F172A]'
                  )}
                >
                  {preset}
                </button>
              );
            })}
          </div>

          {selectedPreset === 'Custom Event' && (
            <div className="mt-4">
              <label htmlFor="custom-event-name" className="sr-only">Custom event name</label>
              <input
                id="custom-event-name"
                type="text"
                value={customEventName}
                onChange={(e) => setCustomEventName(e.target.value)}
                placeholder="e.g., Robotics Expo, Alumni Meetup, Charity Gala..."
                className="w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-4 py-3 text-sm text-[#0F172A] placeholder-[#64748B] focus:border-[#0284C7] focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* 2, 3, 4 Grid */}
        <div className="grid gap-5 md:grid-cols-3">
          {/* Event Date */}
          <div className="saas-card rounded-3xl p-6">
            <label htmlFor="wizard-date" className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
              <Calendar className="h-4 w-4 text-[#6366F1]" />
              2. Event Date
            </label>
            <input
              id="wizard-date"
              type="date"
              value={eventDate}
              min={today}
              onChange={(e) => setEventDate(e.target.value)}
              className="mt-3 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm font-medium text-[#0F172A] focus:border-[#0284C7] focus:outline-none"
            />
            <div className="mt-3">
              {dateIntel.isValid ? (
                <div className="rounded-2xl bg-[#EEF2FF]/60 p-3 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-[#6366F1]">
                    <Clock className="h-3.5 w-3.5" />
                    {dateIntel.modeLabel}
                  </div>
                  <div className="mt-1 text-[#475569]">
                    {dateIntel.isSameDay
                      ? 'Same-day event (0 days lead time)'
                      : `${dateIntel.daysUntilEvent} day(s) remaining`}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-[#FDECEC] p-3 text-xs font-medium text-[#C34B55]">
                  {dateIntel.warnings[0]}
                </div>
              )}
            </div>
          </div>

          {/* Total Budget */}
          <div className="saas-card rounded-3xl p-6">
            <label htmlFor="wizard-budget" className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
              <IndianRupee className="h-4 w-4 text-[#0284C7]" />
              3. Total Budget (INR)
            </label>
            <input
              id="wizard-budget"
              type="number"
              min={1000}
              step={500}
              value={budgetStr}
              onChange={(e) => setBudgetStr(e.target.value)}
              placeholder="100000"
              className="mt-3 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] focus:border-[#0284C7] focus:outline-none"
            />
            <div className="mt-3 rounded-2xl bg-[#EFF6FF] p-3 text-xs">
              <div className="text-[#475569]">Formatted ceiling</div>
              <div className="mt-0.5 text-sm font-bold text-[#0369A1]">
                {isBudgetValid ? formatINR(budget) : 'Min ₹1,000 required'}
              </div>
            </div>
          </div>

          {/* Guest Count */}
          <div className="saas-card rounded-3xl p-6">
            <label htmlFor="wizard-guests" className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
              <Users className="h-4 w-4 text-[#218653]" />
              4. Number of Guests
            </label>
            <input
              id="wizard-guests"
              type="number"
              min={1}
              step={1}
              value={guestsStr}
              onChange={(e) => setGuestsStr(e.target.value)}
              placeholder="300"
              className="mt-3 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] focus:border-[#0284C7] focus:outline-none"
            />
            <div className="mt-3 rounded-2xl bg-[#E8F8EF] p-3 text-xs">
              <div className="text-[#475569]">Est. budget per guest</div>
              <div className="mt-0.5 text-sm font-bold text-[#218653]">
                {isBudgetValid && isGuestsValid
                  ? `${formatINR(Math.round(budget / guestCount))} / guest`
                  : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Optional Location for EventPilot Local */}
        <div className="saas-card relative rounded-3xl p-5 sm:p-6">
          <label htmlFor="wizard-location" className="block text-sm font-bold text-[#0F172A]">
            Event Location <span className="font-normal text-[#64748B]">(Optional — for EventPilot Local vendor discovery)</span>
          </label>
          <input
            id="wizard-location"
            type="text"
            value={locationStr}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
            onChange={(e) => {
              setLocationStr(e.target.value);
              setShowSuggestions(true);
            }}
            placeholder="e.g., Pune, Mumbai, Bengaluru, Connaught Place Delhi..."
            className="mt-2.5 w-full rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-4 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] focus:border-[#0284C7] focus:outline-none"
          />
          {showSuggestions && locationSuggestions.length > 0 && (
            <ul className="absolute inset-x-6 z-20 mt-1 max-h-48 overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white p-1.5 shadow-lg">
              {locationSuggestions.map((s, idx) => (
                <li key={idx}>
                  <button
                    type="button"
                    onMouseDown={() => {
                      setLocationStr(s.shortName);
                      setShowSuggestions(false);
                    }}
                    className="w-full rounded-xl px-3 py-2 text-left text-xs text-[#0F172A] hover:bg-[#F0F9FF]"
                  >
                    <div className="font-semibold">{s.shortName}</div>
                    <div className="truncate text-[11px] text-[#64748B]">{s.displayName}</div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* AI Execution Engine Card */}
        <div className="saas-card rounded-3xl p-5 sm:p-6">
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
                    ? 'Demo Mode selected: runs clearly-labelled local simulation of the three-agent workflow.'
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
                  preferDemoMode
                    ? 'bg-[#FFF5DF] text-[#AD761D]'
                    : 'text-[#475569]'
                )}
              >
                Demo Mode
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!canLaunch}
            className="cta-gradient inline-flex items-center gap-2.5 rounded-full px-8 py-4 text-sm font-semibold text-white shadow-md transition disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Rocket className="h-4 w-4" />
            {isRunning ? 'Launching AI Specialists...' : 'Launch Agent Trio'}
          </button>
        </div>
      </form>
    </div>
  );
};
