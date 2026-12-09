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
import { addDaysISO, formatINR, getTodayISO } from '../utils/formatters';
import { checkApiHealth, type HealthStatus } from '../services/geminiService';
import { cn } from '../utils/formatters';

interface EventSetupPageProps {
  onLaunch: (input: EventInput, useDemoMode: boolean) => void;
  isRunning: boolean;
  prefill?: { eventType?: string; budget?: number; guestCount?: number } | null;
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
  const [eventDate, setEventDate] = useState<string>(defaultDate);
  const [budgetStr, setBudgetStr] = useState<string>(String(prefill?.budget ?? 100000));
  const [guestsStr, setGuestsStr] = useState<string>(String(prefill?.guestCount ?? 300));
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
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Event Creation Wizard
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Provide four essential details. Mastermind, Workhorse, and Devil's Advocate handle the rest.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#101525] px-3.5 py-2 text-xs">
            <span className="text-slate-400">Readiness: </span>
            <span className="font-mono font-semibold text-violet-300">{completedCount}/4 inputs</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <motion.div
            animate={{ width: `${(completedCount / 4) * 100}%` }}
            transition={{ duration: 0.3 }}
            className="h-full bg-gradient-to-r from-violet-500 to-blue-500"
          />
        </div>
      </motion.div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Input 1: Event Type */}
        <div className="glass-panel rounded-2xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm font-semibold text-white">
              <Sparkles className="h-4 w-4 text-violet-400" />
              1. Event Type
            </label>
            <span className="text-xs text-slate-400">Choose a category or specify custom</span>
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
                    'rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition',
                    active
                      ? 'border-violet-500 bg-violet-500/20 text-white shadow-sm shadow-violet-500/20'
                      : 'border-slate-700/70 bg-[#101525] text-slate-300 hover:border-slate-600 hover:text-white'
                  )}
                >
                  {preset}
                </button>
              );
            })}
          </div>

          {selectedPreset === 'Custom Event' && (
            <div className="mt-4">
              <input
                type="text"
                value={customEventName}
                onChange={(e) => setCustomEventName(e.target.value)}
                placeholder="e.g., Robotics Expo, Alumni Meetup, Charity Gala..."
                className="w-full rounded-xl border border-slate-700 bg-[#080B14] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Inputs 2, 3, 4 Grid */}
        <div className="grid gap-6 md:grid-cols-3">
          {/* Input 2: Event Date */}
          <div className="glass-panel rounded-2xl p-6">
            <label className="flex items-center gap-2 text-sm font-semibold text-white">
              <Calendar className="h-4 w-4 text-cyan-400" />
              2. Event Date
            </label>
            <input
              type="date"
              value={eventDate}
              min={today}
              onChange={(e) => setEventDate(e.target.value)}
              className="mt-3 w-full rounded-xl border border-slate-700 bg-[#080B14] px-3.5 py-2.5 font-mono text-sm text-white focus:border-cyan-500 focus:outline-none"
            />
            <div className="mt-3">
              {dateIntel.isValid ? (
                <div className="rounded-lg border border-slate-700/70 bg-[#101525] p-2.5 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-cyan-300">
                    <Clock className="h-3.5 w-3.5" />
                    {dateIntel.modeLabel}
                  </div>
                  <div className="mt-1 text-slate-400">
                    {dateIntel.isSameDay
                      ? 'Same-day event (0 days lead time)'
                      : `${dateIntel.daysUntilEvent} day(s) remaining`}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-300">
                  {dateIntel.warnings[0]}
                </div>
              )}
            </div>
          </div>

          {/* Input 3: Total Budget (INR) */}
          <div className="glass-panel rounded-2xl p-6">
            <label className="flex items-center gap-2 text-sm font-semibold text-white">
              <IndianRupee className="h-4 w-4 text-emerald-400" />
              3. Total Budget (INR)
            </label>
            <input
              type="number"
              min={1000}
              step={500}
              value={budgetStr}
              onChange={(e) => setBudgetStr(e.target.value)}
              placeholder="100000"
              className="mt-3 w-full rounded-xl border border-slate-700 bg-[#080B14] px-3.5 py-2.5 font-mono text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
            <div className="mt-3 rounded-lg border border-slate-700/70 bg-[#101525] p-2.5 text-xs">
              <div className="text-slate-400">Formatted Ceiling:</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-emerald-300">
                {isBudgetValid ? formatINR(budget) : 'Min ₹1,000 required'}
              </div>
            </div>
          </div>

          {/* Input 4: Guest Count */}
          <div className="glass-panel rounded-2xl p-6">
            <label className="flex items-center gap-2 text-sm font-semibold text-white">
              <Users className="h-4 w-4 text-blue-400" />
              4. Number of Guests
            </label>
            <input
              type="number"
              min={1}
              step={1}
              value={guestsStr}
              onChange={(e) => setGuestsStr(e.target.value)}
              placeholder="300"
              className="mt-3 w-full rounded-xl border border-slate-700 bg-[#080B14] px-3.5 py-2.5 font-mono text-sm text-white focus:border-blue-500 focus:outline-none"
            />
            <div className="mt-3 rounded-lg border border-slate-700/70 bg-[#101525] p-2.5 text-xs">
              <div className="text-slate-400">Est. Budget / Guest:</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-blue-300">
                {isBudgetValid && isGuestsValid
                  ? `${formatINR(Math.round(budget / guestCount))} / guest`
                  : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Execution Mode Selection (Live Gemini vs Explicit Demo Mode) */}
        <div className="glass-panel rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Cpu className="mt-0.5 h-5 w-5 text-violet-400" />
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  AI Execution Engine
                  {health?.geminiConfigured ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      Gemini API Ready ({health.model})
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                      <AlertTriangle className="h-3 w-3" />
                      Server GEMINI_API_KEY Not Set
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {preferDemoMode
                    ? 'Demo Mode selected: runs clearly-labelled local deterministic simulation of the 3-agent negotiation loop.'
                    : 'Live Gemini Mode: executes Mastermind, Workhorse, and Devil’s Advocate via secure server-side API.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-[#080B14] p-1 text-xs">
              <button
                type="button"
                disabled={!health?.geminiConfigured}
                onClick={() => setPreferDemoMode(false)}
                className={cn(
                  'rounded-lg px-3 py-1.5 font-medium transition',
                  !preferDemoMode && health?.geminiConfigured
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 disabled:opacity-40'
                )}
              >
                Live Gemini AI
              </button>
              <button
                type="button"
                onClick={() => setPreferDemoMode(true)}
                className={cn(
                  'rounded-lg px-3 py-1.5 font-medium transition',
                  preferDemoMode ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40' : 'text-slate-400'
                )}
              >
                Demo Mode (Simulated)
              </button>
            </div>
          </div>
        </div>

        {/* Submit CTA */}
        <div className="flex items-center justify-end gap-4">
          <button
            type="submit"
            disabled={!canLaunch}
            className="inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-8 py-3.5 text-sm font-semibold text-white shadow-xl shadow-violet-600/25 transition hover:from-violet-500 hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Rocket className="h-4 w-4" />
            {isRunning ? 'Orchestrating Agents...' : 'Launch Agent Trio'}
          </button>
        </div>
      </form>
    </div>
  );
};
