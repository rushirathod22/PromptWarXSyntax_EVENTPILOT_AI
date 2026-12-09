import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  ArrowRight,
  Brain,
  Wrench,
  ShieldAlert,
  CheckCircle2,
  Flame,
  CalendarClock,
  FileCode2,
  GitCompare,
  Users,
  IndianRupee,
  Compass,
} from 'lucide-react';
import { PRESET_EVENT_TYPES } from '../types';

interface LandingPageProps {
  onStartPlanning: (prefill?: { eventType?: string; budget?: number; guestCount?: number }) => void;
  onOpenPrompts: () => void;
}

const HERO_BG_IMAGE =
  'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1920&q=80';

const EVENT_CATEGORIES = [
  {
    title: 'Weddings & Receptions',
    subtitle: 'Mandap, catering, guest hospitality & rituals',
    eventType: 'Wedding',
    image:
      'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: 'College Fests & Cultural',
    subtitle: 'Stage production, passes, security & artists',
    eventType: 'College Fest',
    image:
      'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: 'Hackathons & Tech',
    subtitle: '24h power, Wi-Fi, mentoring & meals',
    eventType: 'Hackathon',
    image:
      'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: 'Corporate Conferences',
    subtitle: 'Keynotes, AV rigs, registration & VIP kits',
    eventType: 'Conference',
    image:
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: 'Birthday & Private Galas',
    subtitle: 'Theme decor, custom cake, DJ & dining',
    eventType: 'Birthday Party',
    image:
      'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: 'Workshops & Seminars',
    subtitle: 'Speaker logistics, seating & handouts',
    eventType: 'Technical Workshop',
    image:
      'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=800&q=80',
  },
];

const POPULAR_PILLS = ['College Fest', 'Wedding', 'Hackathon', 'Conference', 'Birthday Party', 'Technical Workshop'];

const FOUR_STEPS = [
  {
    num: '01',
    title: 'Share 4 Event Inputs',
    desc: 'Select any event type, target date, INR budget ceiling, and expected guest count in seconds.',
  },
  {
    num: '02',
    title: 'Mastermind Strategizes',
    desc: 'Chief Strategist decomposes your event into ordered tasks, dependencies, and an event-day agenda.',
  },
  {
    num: '03',
    title: 'Workhorse Budgets & Plans',
    desc: 'Execution Manager builds an itemized INR budget, guest-scaled resources, and 3-phase checklist.',
  },
  {
    num: '04',
    title: "Devil's Advocate Verifies",
    desc: 'Independent Auditor catches overruns or schedule overlaps and forces revisions before approval.',
  },
];

const AGENTS = [
  {
    name: 'MASTERMIND',
    role: 'Chief Event Strategist',
    color: 'from-violet-500/20 to-violet-600/5 border-violet-500/40',
    badge: 'text-violet-300 bg-violet-500/15 border-violet-500/30',
    icon: Brain,
    iconColor: 'text-violet-400',
    desc: 'Decomposes your event into chronological preparation tasks, dependencies, milestones, and a conflict-free event-day agenda.',
  },
  {
    name: 'WORKHORSE',
    role: 'Event Execution Manager',
    color: 'from-blue-500/20 to-blue-600/5 border-blue-500/40',
    badge: 'text-blue-300 bg-blue-500/15 border-blue-500/30',
    icon: Wrench,
    iconColor: 'text-blue-400',
    desc: 'Executes the strategy into an itemized INR budget, guest-scaled resource list, and a 3-phase actionable checklist.',
  },
  {
    name: "DEVIL'S ADVOCATE",
    role: 'Independent Event Auditor',
    color: 'from-amber-500/20 to-orange-600/5 border-amber-500/40',
    badge: 'text-amber-300 bg-amber-500/15 border-amber-500/30',
    icon: ShieldAlert,
    iconColor: 'text-amber-400',
    desc: 'Challenges every number, deadline, and dependency. Rejects budget overruns or overlaps and forces targeted revisions.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartPlanning,
  onOpenPrompts,
}) => {
  const [quickType, setQuickType] = useState<string>('College Fest');
  const [quickBudget, setQuickBudget] = useState<string>('100000');
  const [quickGuests, setQuickGuests] = useState<string>('300');

  const handleQuickExplore = (e: React.FormEvent) => {
    e.preventDefault();
    onStartPlanning({
      eventType: quickType,
      budget: Math.max(1000, Number(quickBudget) || 100000),
      guestCount: Math.max(1, Number(quickGuests) || 100),
    });
  };

  return (
    <div className="min-h-screen bg-[#080B14] text-[#F8FAFC]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080B14]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 via-violet-500 to-blue-500 shadow-lg shadow-rose-500/20">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-white">EventPilot AI</span>
              <span className="ml-2 hidden rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-medium text-slate-300 sm:inline-block">
                All-Event Planning Platform
              </span>
            </div>
          </div>

          <nav aria-label="Landing navigation" className="hidden items-center gap-6 text-xs font-medium text-slate-300 md:flex">
            <a href="#categories" className="transition hover:text-white">
              Event Categories
            </a>
            <a href="#how-it-works" className="transition hover:text-white">
              How It Works
            </a>
            <a href="#agents-trio" className="transition hover:text-white">
              Agent Trio
            </a>
            <button onClick={onOpenPrompts} className="inline-flex items-center gap-1 transition hover:text-white">
              <FileCode2 className="h-3.5 w-3.5 text-violet-400" />
              Prompt Docs
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => onStartPlanning()}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-600 via-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-rose-600/20 transition hover:brightness-110"
            >
              <Compass className="h-3.5 w-3.5" />
              Plan My Event
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section with Full-Bleed Atmospheric Event Photography */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${HERO_BG_IMAGE})` }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#080B14]/80 via-[#080B14]/80 to-[#080B14]"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 lg:pb-24 lg:pt-24">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/40 px-4 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-md"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>Three Agents. One Verified Event Plan. • Weddings, Fests, Hackathons & Corporate</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.06 }}
            className="max-w-4xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl"
          >
            Your Event Deserves More Than a Plan.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.14 }}
            className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg"
          >
            Three specialized AI agents collaborate, challenge decisions, and correct planning
            mistakes to deliver an execution-ready event plan—whether it&apos;s a Wedding, College
            Fest, Hackathon, or Corporate Conference.
          </motion.p>

          {/* Reference-Inspired Quick Event Launcher Bar */}
          <motion.form
            onSubmit={handleQuickExplore}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.22 }}
            className="mt-8 grid max-w-4xl grid-cols-1 gap-2 rounded-2xl border border-white/15 bg-[#0B0F1C]/90 p-2.5 shadow-2xl backdrop-blur-xl sm:grid-cols-12"
          >
            <div className="rounded-xl bg-[#151D30]/80 px-3.5 py-2 sm:col-span-4">
              <label htmlFor="hero-event-type" className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Event Category
              </label>
              <select
                id="hero-event-type"
                value={quickType}
                onChange={(e) => setQuickType(e.target.value)}
                className="mt-0.5 w-full bg-transparent text-sm font-medium text-white focus:outline-none"
              >
                {PRESET_EVENT_TYPES.filter((t) => t !== 'Custom Event').map((type) => (
                  <option key={type} value={type} className="bg-[#101525] text-white">
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl bg-[#151D30]/80 px-3.5 py-2 sm:col-span-3">
              <label htmlFor="hero-budget" className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Budget (INR)
              </label>
              <div className="mt-0.5 flex items-center gap-1">
                <IndianRupee className="h-3.5 w-3.5 text-emerald-400" />
                <input
                  id="hero-budget"
                  type="number"
                  min={1000}
                  value={quickBudget}
                  onChange={(e) => setQuickBudget(e.target.value)}
                  className="w-full bg-transparent font-mono text-sm font-medium text-white focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-xl bg-[#151D30]/80 px-3.5 py-2 sm:col-span-2">
              <label htmlFor="hero-guests" className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Guests
              </label>
              <div className="mt-0.5 flex items-center gap-1">
                <Users className="h-3.5 w-3.5 text-blue-400" />
                <input
                  id="hero-guests"
                  type="number"
                  min={1}
                  value={quickGuests}
                  onChange={(e) => setQuickGuests(e.target.value)}
                  className="w-full bg-transparent font-mono text-sm font-medium text-white focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 via-violet-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:brightness-110 sm:col-span-3"
            >
              Build Plan
              <ArrowRight className="h-4 w-4" />
            </button>
          </motion.form>

          {/* Popular Event Pills */}
          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400">Popular:</span>
            {POPULAR_PILLS.map((pill) => (
              <button
                key={pill}
                type="button"
                onClick={() => onStartPlanning({ eventType: pill })}
                className="rounded-full border border-white/15 bg-black/40 px-3 py-1 text-slate-200 backdrop-blur-md transition hover:border-rose-400/60 hover:bg-rose-500/20 hover:text-white"
              >
                {pill}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Event Categories Showcase (All Event Types — Inspired by Reference Screenshot 3) */}
      <section id="categories" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-rose-400">
              Built For Every Occasion
            </div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Plan Any Event With Verified Precision
            </h2>
          </div>
          <button
            onClick={() => onStartPlanning()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300 transition hover:text-white"
          >
            Custom Event Wizard
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {EVENT_CATEGORIES.map((cat) => (
            <button
              key={cat.title}
              type="button"
              onClick={() => onStartPlanning({ eventType: cat.eventType })}
              className="group relative h-52 overflow-hidden rounded-2xl border border-slate-800 text-left transition hover:-translate-y-1 hover:border-violet-500/50"
            >
              <img
                src={cat.image}
                alt={cat.title}
                loading="lazy"
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080B14] via-[#080B14]/55 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <div className="text-base font-bold text-white">{cat.title}</div>
                <div className="mt-0.5 text-xs text-slate-300">{cat.subtitle}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Four Steps Editorial Light Section (Inspired by Reference Screenshot 2) */}
      <section id="how-it-works" className="bg-slate-50 py-16 text-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-xs font-bold uppercase tracking-widest text-rose-600">
            How It Works
          </div>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Four Steps to a Verified Event Plan
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            From your initial four inputs to an independently audited execution dossier with zero guesswork.
          </p>

          <div className="mt-10 grid gap-8 md:grid-cols-4">
            {FOUR_STEPS.map((step, idx) => (
              <div key={step.num} className="relative">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-100 font-mono text-sm font-bold text-rose-600 ring-4 ring-rose-50">
                    {step.num}
                  </span>
                  {idx < FOUR_STEPS.length - 1 && (
                    <div className="hidden h-px flex-1 bg-rose-200 md:block" />
                  )}
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{step.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Three-Agent Architecture & Core Innovations */}
      <section id="agents-trio" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Meet the Agent Trio
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Separate backend agents, separate system prompts, and an independent deterministic quality gate.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {AGENTS.map((agent, i) => {
            const Icon = agent.icon;
            return (
              <motion.div
                key={agent.name}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                className={`rounded-2xl border bg-gradient-to-b p-6 ${agent.color}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#080B14]/80 ring-1 ring-white/10">
                    <Icon className={`h-6 w-6 ${agent.iconColor}`} />
                  </div>
                  <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${agent.badge}`}>
                    {agent.role}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-bold text-white">{agent.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{agent.desc}</p>
              </motion.div>
            );
          })}
        </div>

        {/* Core Differentiators */}
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <div className="glass-panel rounded-2xl p-6">
            <GitCompare className="h-6 w-6 text-amber-400" />
            <h3 className="mt-4 text-base font-semibold text-white">Reality-Check Negotiation</h3>
            <p className="mt-2 text-sm text-slate-400">
              Overruns and schedule overlaps trigger explicit auditor rejection and targeted agent revision.
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-6">
            <CalendarClock className="h-6 w-6 text-cyan-400" />
            <h3 className="mt-4 text-base font-semibold text-white">Date-Aware Engine</h3>
            <p className="mt-2 text-sm text-slate-400">
              Automatically adapts between Normal, Accelerated, and Rapid-Execution modes based on days remaining.
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-6">
            <Flame className="h-6 w-6 text-rose-400" />
            <h3 className="mt-4 text-base font-semibold text-white">EventPilot Crisis Lab</h3>
            <p className="mt-2 text-sm text-slate-400">
              Stress-test your plan against a 20% budget cut, rain disruption, or 20% guest surge without losing the original.
            </p>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-5xl px-4 pb-20 pt-4 text-center sm:px-6">
        <div className="glass-elevated rounded-3xl p-8 sm:p-12">
          <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Deterministic Validation Verified
          </div>
          <h2 className="text-2xl font-bold text-white sm:text-3xl">
            Don&apos;t just generate an event plan. Challenge it, correct it, and execute.
          </h2>
          <button
            onClick={() => onStartPlanning()}
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 via-violet-600 to-blue-600 px-8 py-3.5 text-sm font-semibold text-white shadow-xl transition hover:brightness-110"
          >
            Launch Event Wizard
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <footer className="border-t border-slate-800/70 py-8 text-center text-xs text-slate-500">
        EventPilot AI • Built for PromptWars x Syntax Squad • Google Gemini API + Deterministic Validation
      </footer>
    </div>
  );
};
