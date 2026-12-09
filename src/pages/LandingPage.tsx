import React, { useState, useMemo, lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  ArrowRight,
  Brain,
  Wrench,
  ShieldCheck,
  CheckCircle2,
  Flame,
  CalendarClock,
  FileCode2,
  GitCompare,
  Users,
  IndianRupee,
  Calendar,
  Wallet,
} from 'lucide-react';
import { PRESET_EVENT_TYPES } from '../types';
import { addDaysISO, getTodayISO } from '../utils/formatters';

const HeroVenue3D = lazy(() =>
  import('../components/three/HeroVenue3D').then((m) => ({ default: m.HeroVenue3D }))
);

export interface HeroPrefill {
  eventType?: string;
  eventDate?: string;
  budget?: number;
  guestCount?: number;
}

interface LandingPageProps {
  onStartPlanning: (prefill?: HeroPrefill) => void;
  onOpenPrompts: () => void;
}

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

const POPULAR_PILLS = [
  'College Fest',
  'Wedding',
  'Hackathon',
  'Conference',
  'Birthday Party',
  'Technical Workshop',
];

const FOUR_STEPS = [
  {
    num: '01',
    title: 'Share 4 Event Details',
    desc: 'Pick any event type, target date, INR budget ceiling, and expected guest count.',
  },
  {
    num: '02',
    title: 'Mastermind Strategizes',
    desc: 'Your Event Strategist breaks the event into tasks, deadlines, and a clear day schedule.',
  },
  {
    num: '03',
    title: 'Workhorse Prepares',
    desc: 'Your Execution Manager allocates the INR budget, resources, and actionable checklist.',
  },
  {
    num: '04',
    title: "Devil's Advocate Verifies",
    desc: 'Your Quality Checker catches overruns or overlaps and requests fixes before approval.',
  },
];

const AGENTS = [
  {
    name: 'Mastermind',
    role: 'Your Event Strategist',
    surface: 'bg-[#EEF2FF]/75 border-[#C7D2FE]',
    iconBg: 'bg-white text-[#6366F1]',
    badge: 'bg-white text-[#6366F1]',
    icon: Brain,
    desc: 'I organize your event into manageable tasks, establish dependencies, and create a realistic schedule.',
  },
  {
    name: 'Workhorse',
    role: 'Your Execution Manager',
    surface: 'bg-[#EFF6FF] border-[#BAE6FD]',
    iconBg: 'bg-white text-[#0284C7]',
    badge: 'bg-white text-[#0369A1]',
    icon: Wrench,
    desc: 'I organize the budget in INR, estimate expenses per guest, and prepare your step-by-step event checklist.',
  },
  {
    name: "Devil's Advocate",
    role: 'Your Quality Checker',
    surface: 'bg-[#FFF5DF]/80 border-[#F2DFB6]',
    iconBg: 'bg-white text-[#AD761D]',
    badge: 'bg-white text-[#AD761D]',
    icon: ShieldCheck,
    desc: 'I independently check the plan for mistakes, budget overruns, and scheduling risks before approving.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartPlanning,
  onOpenPrompts,
}) => {
  const today = useMemo(() => getTodayISO(), []);
  const defaultDate = useMemo(() => addDaysISO(today, 21), [today]);

  const [quickType, setQuickType] = useState<string>('College Fest');
  const [quickDate, setQuickDate] = useState<string>(defaultDate);
  const [quickBudget, setQuickBudget] = useState<string>('100000');
  const [quickGuests, setQuickGuests] = useState<string>('300');

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartPlanning({
      eventType: quickType,
      eventDate: quickDate,
      budget: Math.max(1000, Number(quickBudget) || 100000),
      guestCount: Math.max(1, Number(quickGuests) || 100),
    });
  };

  return (
    <div className="min-h-screen bg-white text-[#0F172A]">
      {/* White Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="cta-gradient flex h-9 w-9 items-center justify-center rounded-xl shadow-sm">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[#0F172A]">EventPilot AI</span>
              <p className="hidden text-xs text-[#475569] sm:block">
                Three Agents. One Verified Event Plan.
              </p>
            </div>
          </div>

          <nav aria-label="Primary navigation" className="hidden items-center gap-7 text-sm font-medium text-[#475569] md:flex">
            <a href="#categories" className="transition hover:text-[#0284C7]">
              Event Types
            </a>
            <a href="#how-it-works" className="transition hover:text-[#0284C7]">
              How It Works
            </a>
            <a href="#agents-trio" className="transition hover:text-[#0284C7]">
              AI Specialists
            </a>
            <button onClick={onOpenPrompts} className="inline-flex items-center gap-1.5 transition hover:text-[#0284C7]">
              <FileCode2 className="h-4 w-4 text-[#6366F1]" />
              Prompt Docs
            </button>
          </nav>

          <button
            onClick={() => onStartPlanning()}
            className="cta-gradient inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition"
          >
            Build My Event Plan
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* 2-COLUMN INTERACTIVE 3D HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#E2E8F0] bg-white">
        {/* Soft Sky Blue & Lavender Radial Ambient Gradients */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-[#E0F2FE]/70 blur-[90px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-8 h-[480px] w-[480px] rounded-full bg-[#EEF2FF]/90 blur-[100px]"
        />

        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
          {/* LEFT COLUMN: Copy + 4-Input Form + Popular Chips */}
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#BAE6FD] bg-[#F0F9FF] px-4 py-1.5 text-xs font-semibold text-[#0369A1]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#0284C7]" />
              <span>Three Agents. One Verified Event Plan.</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.05 }}
              className="text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-5xl lg:leading-[1.12]"
            >
              Your Event Deserves More Than a Plan.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1 }}
              className="mt-4 max-w-xl text-base leading-relaxed text-[#475569]"
            >
              Three specialized AI agents collaborate, challenge decisions, and fix planning
              mistakes before you spend a rupee—built for Weddings, College Fests, Hackathons,
              and Corporate Conferences.
            </motion.p>

            {/* Complete 4-Input Event Planning Form */}
            <motion.form
              onSubmit={handleHeroSubmit}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="saas-card mt-7 rounded-3xl p-4 sm:p-5"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* 1. Event Type */}
                <div className="rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5">
                  <label htmlFor="hero-event-type" className="block text-xs font-semibold text-[#475569]">
                    1. Event Type
                  </label>
                  <select
                    id="hero-event-type"
                    value={quickType}
                    onChange={(e) => setQuickType(e.target.value)}
                    className="mt-1 w-full bg-transparent text-sm font-semibold text-[#0F172A] focus:outline-none"
                  >
                    {PRESET_EVENT_TYPES.filter((t) => t !== 'Custom Event').map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Event Date */}
                <div className="rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5">
                  <label htmlFor="hero-event-date" className="block text-xs font-semibold text-[#475569]">
                    2. Event Date
                  </label>
                  <div className="mt-1 flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[#6366F1]" />
                    <input
                      id="hero-event-date"
                      type="date"
                      min={today}
                      value={quickDate}
                      onChange={(e) => setQuickDate(e.target.value)}
                      className="w-full bg-transparent text-sm font-semibold text-[#0F172A] focus:outline-none"
                    />
                  </div>
                </div>

                {/* 3. Total Budget (INR) */}
                <div className="rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5">
                  <label htmlFor="hero-budget" className="block text-xs font-semibold text-[#475569]">
                    3. Budget (INR)
                  </label>
                  <div className="mt-1 flex items-center gap-1">
                    <IndianRupee className="h-3.5 w-3.5 shrink-0 text-[#0284C7]" />
                    <input
                      id="hero-budget"
                      type="number"
                      min={1000}
                      step={500}
                      value={quickBudget}
                      onChange={(e) => setQuickBudget(e.target.value)}
                      className="w-full bg-transparent text-sm font-semibold text-[#0F172A] focus:outline-none"
                    />
                  </div>
                </div>

                {/* 4. Number of Guests */}
                <div className="rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-3.5 py-2.5">
                  <label htmlFor="hero-guests" className="block text-xs font-semibold text-[#475569]">
                    4. Number of Guests
                  </label>
                  <div className="mt-1 flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 shrink-0 text-[#0284C7]" />
                    <input
                      id="hero-guests"
                      type="number"
                      min={1}
                      value={quickGuests}
                      onChange={(e) => setQuickGuests(e.target.value)}
                      className="w-full bg-transparent text-sm font-semibold text-[#0F172A] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="cta-gradient mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold text-white shadow-md transition"
              >
                Build My Event Plan
                <ArrowRight className="h-4 w-4" />
              </button>
            </motion.form>

            {/* Popular Event Chips */}
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-[#64748B]">Popular:</span>
              {POPULAR_PILLS.map((pill) => {
                const active = quickType === pill;
                return (
                  <button
                    key={pill}
                    type="button"
                    onClick={() => setQuickType(pill)}
                    className={`rounded-full border px-3 py-1 font-medium transition ${
                      active
                        ? 'border-[#0284C7] bg-[#E0F2FE] text-[#0369A1]'
                        : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0284C7] hover:bg-[#F0F9FF]'
                    }`}
                  >
                    {pill}
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT COLUMN: Interactive 3D Miniature Event Venue + Floating Illustrative Cards */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="relative lg:col-span-6"
          >
            <div className="relative rounded-3xl border border-[#E2E8F0] bg-[#F6FAFF]/80 p-2 shadow-sm">
              <Suspense
                fallback={
                  <div className="flex h-[380px] items-center justify-center rounded-3xl bg-[#F6FAFF] text-xs font-medium text-[#475569] sm:h-[460px] lg:h-[520px]">
                    Loading 3D Event Universe...
                  </div>
                }
              >
                <HeroVenue3D />
              </Suspense>

              {/* Floating Illustrative Cards (Clearly labeled as visual preview) */}
              <motion.div
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.55 }}
                className="pointer-events-none absolute left-4 top-4 hidden items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-white/95 px-3.5 py-2 shadow-md sm:flex"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#6366F1]">
                  <Brain className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#0F172A]">Schedule Ready</div>
                  <div className="text-[10px] text-[#64748B]">Mastermind Preview</div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.7 }}
                className="pointer-events-none absolute right-4 top-12 hidden items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-white/95 px-3.5 py-2 shadow-md sm:flex"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#E0F2FE] text-[#0284C7]">
                  <Wallet className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#0F172A]">Budget Optimized</div>
                  <div className="text-[10px] text-[#64748B]">Workhorse Preview</div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.85 }}
                className="pointer-events-none absolute bottom-4 right-4 hidden items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-white/95 px-3.5 py-2 shadow-md sm:flex"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#E8F8EF] text-[#218653]">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#0F172A]">Plan Verified</div>
                  <div className="text-[10px] text-[#64748B]">Devil&apos;s Advocate Gate</div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Visual Event Categories (All Event Types) */}
      <section id="categories" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#0284C7]">
              Every Occasion Covered
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              Plan Any Event With Confidence
            </h2>
          </div>
          <button
            onClick={() => onStartPlanning()}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0369A1] transition hover:text-[#0284C7]"
          >
            Open Full Event Wizard
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {EVENT_CATEGORIES.map((cat) => (
            <button
              key={cat.title}
              type="button"
              onClick={() => onStartPlanning({ eventType: cat.eventType })}
              className="group relative h-56 overflow-hidden rounded-3xl border border-[#E2E8F0] text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <img
                src={cat.image}
                alt={cat.title}
                loading="lazy"
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 via-[#0F172A]/35 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <div className="text-lg font-bold text-white">{cat.title}</div>
                <div className="mt-1 text-xs text-white/85">{cat.subtitle}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Four Steps Light Sky Surface Section */}
      <section id="how-it-works" className="border-y border-[#E2E8F0] bg-[#F6FAFF] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0284C7]">
              How It Works
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              Four Steps to a Verified Event Plan
            </h2>
            <p className="mt-2 text-sm text-[#475569]">
              From your four initial details to an audited schedule, budget, and checklist.
            </p>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-4">
            {FOUR_STEPS.map((step, idx) => (
              <div key={step.num} className="relative">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#E0F2FE] font-mono text-sm font-bold text-[#0369A1]">
                    {step.num}
                  </span>
                  {idx < FOUR_STEPS.length - 1 && (
                    <div className="hidden h-px flex-1 bg-[#E2E8F0] md:block" />
                  )}
                </div>
                <h3 className="mt-4 text-base font-bold text-[#0F172A]">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Meet the Three AI Specialists */}
      <section id="agents-trio" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-12 text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#6366F1]">
            Collaborative Intelligence
          </span>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Meet Your Three AI Specialists
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[#475569]">
            Instead of trusting one AI response, three dedicated specialists plan, budget, and audit your event together.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {AGENTS.map((agent, i) => {
            const Icon = agent.icon;
            return (
              <motion.div
                key={agent.name}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                className={`rounded-3xl border p-7 transition hover:-translate-y-1 hover:shadow-md ${agent.surface}`}
              >
                <div className="flex items-center justify-between">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-2xl shadow-sm ${agent.iconBg}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold shadow-sm ${agent.badge}`}>
                    {agent.role}
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-bold text-[#0F172A]">{agent.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">{agent.desc}</p>
              </motion.div>
            );
          })}
        </div>

        {/* Core Capabilities */}
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="saas-card rounded-3xl p-6">
            <GitCompare className="h-6 w-6 text-[#0284C7]" />
            <h3 className="mt-4 text-base font-bold text-[#0F172A]">Reality-Check Negotiation</h3>
            <p className="mt-1.5 text-sm text-[#475569]">
              Budget overruns and schedule overlaps are automatically flagged and sent back for revision.
            </p>
          </div>
          <div className="saas-card rounded-3xl p-6">
            <CalendarClock className="h-6 w-6 text-[#6366F1]" />
            <h3 className="mt-4 text-base font-bold text-[#0F172A]">Date-Aware Planning</h3>
            <p className="mt-1.5 text-sm text-[#475569]">
              Adapts timelines automatically between Normal, Accelerated, and Rapid-Execution modes.
            </p>
          </div>
          <div className="saas-card rounded-3xl p-6">
            <Flame className="h-6 w-6 text-[#AD761D]" />
            <h3 className="mt-4 text-base font-bold text-[#0F172A]">What-If Crisis Simulator</h3>
            <p className="mt-1.5 text-sm text-[#475569]">
              Test how your plan handles a 20% budget drop, rain, or guest surge without losing your original plan.
            </p>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6">
        <div className="agent-gradient rounded-3xl border border-[#E2E8F0] p-8 text-center shadow-sm sm:p-14">
          <div className="mx-auto mb-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-semibold text-[#218653] shadow-sm">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Deterministic Validation Built-In
          </div>
          <h2 className="text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
            Don&apos;t just generate an event plan. Challenge it, refine it, and execute.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[#475569]">
            Enter four simple details and watch Mastermind, Workhorse, and Devil&apos;s Advocate build your verified event plan.
          </p>
          <button
            onClick={() => onStartPlanning()}
            className="cta-gradient mt-7 inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold text-white shadow-md transition"
          >
            Start Planning Now
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <footer className="border-t border-[#E2E8F0] bg-[#F6FAFF] py-8 text-center text-xs text-[#475569]">
        EventPilot AI • Three Agents. One Verified Event Plan. • Built for PromptWars x Syntax Squad
      </footer>
    </div>
  );
};
