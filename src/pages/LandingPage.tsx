import React, { useState } from 'react';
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
} from 'lucide-react';
import { PRESET_EVENT_TYPES } from '../types';

interface LandingPageProps {
  onStartPlanning: (prefill?: { eventType?: string; budget?: number; guestCount?: number }) => void;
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

const POPULAR_PILLS = ['College Fest', 'Wedding', 'Hackathon', 'Conference', 'Birthday Party', 'Technical Workshop'];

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
    surface: 'bg-[#EEE7FA]/60 border-[#D9CCF2]',
    iconBg: 'bg-white text-[#9274C9]',
    badge: 'bg-white text-[#9274C9]',
    icon: Brain,
    desc: 'I organize your event into manageable tasks, establish dependencies, and create a realistic schedule.',
  },
  {
    name: 'Workhorse',
    role: 'Your Execution Manager',
    surface: 'bg-[#FFF0F5] border-[#F6D3E1]',
    iconBg: 'bg-white text-[#D85B91]',
    badge: 'bg-white text-[#B94D7A]',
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
    <div className="min-h-screen bg-white text-[#342B3A]">
      {/* White Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#F0E3EA] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="cta-gradient flex h-9 w-9 items-center justify-center rounded-xl shadow-sm">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[#342B3A]">EventPilot AI</span>
              <p className="hidden text-xs text-[#756B78] sm:block">
                Three Agents. One Verified Event Plan.
              </p>
            </div>
          </div>

          <nav aria-label="Primary navigation" className="hidden items-center gap-7 text-sm font-medium text-[#756B78] md:flex">
            <a href="#categories" className="transition hover:text-[#D85B91]">
              Event Types
            </a>
            <a href="#how-it-works" className="transition hover:text-[#D85B91]">
              How It Works
            </a>
            <a href="#agents-trio" className="transition hover:text-[#D85B91]">
              AI Specialists
            </a>
            <button onClick={onOpenPrompts} className="inline-flex items-center gap-1.5 transition hover:text-[#D85B91]">
              <FileCode2 className="h-4 w-4 text-[#9274C9]" />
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

      {/* Soft Blush Hero Section */}
      <section className="bg-soft-gradient relative overflow-hidden border-b border-[#F0E3EA]">
        <div className="mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 lg:pb-24 lg:pt-20">
          <div className="mx-auto max-w-4xl text-center">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#F0E3EA] bg-[#FFF0F5] px-4 py-1.5 text-xs font-semibold text-[#B94D7A]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#D85B91]" />
              <span>Three Agents. One Verified Event Plan.</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.06 }}
              className="text-4xl font-extrabold tracking-tight text-[#342B3A] sm:text-6xl"
            >
              Your Event Deserves More Than a Plan.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12 }}
              className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#756B78] sm:text-lg"
            >
              Three specialized AI agents collaborate, challenge decisions, and correct planning
              mistakes to deliver an event plan you can actually use—for Weddings, College Fests,
              Hackathons, Conferences, and more.
            </motion.p>
          </div>

          {/* Interactive Quick Event Launcher Card */}
          <motion.form
            onSubmit={handleQuickExplore}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.18 }}
            className="saas-card mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-3 rounded-3xl p-3 sm:grid-cols-12"
          >
            <div className="rounded-2xl bg-[#FFF8FA] px-4 py-2.5 sm:col-span-4">
              <label htmlFor="hero-event-type" className="block text-xs font-semibold text-[#756B78]">
                Event Type
              </label>
              <select
                id="hero-event-type"
                value={quickType}
                onChange={(e) => setQuickType(e.target.value)}
                className="mt-1 w-full bg-transparent text-sm font-semibold text-[#342B3A] focus:outline-none"
              >
                {PRESET_EVENT_TYPES.filter((t) => t !== 'Custom Event').map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-2xl bg-[#FFF8FA] px-4 py-2.5 sm:col-span-3">
              <label htmlFor="hero-budget" className="block text-xs font-semibold text-[#756B78]">
                Budget (INR)
              </label>
              <div className="mt-1 flex items-center gap-1">
                <IndianRupee className="h-3.5 w-3.5 text-[#D85B91]" />
                <input
                  id="hero-budget"
                  type="number"
                  min={1000}
                  value={quickBudget}
                  onChange={(e) => setQuickBudget(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-[#342B3A] focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-2xl bg-[#FFF8FA] px-4 py-2.5 sm:col-span-2">
              <label htmlFor="hero-guests" className="block text-xs font-semibold text-[#756B78]">
                Guests
              </label>
              <div className="mt-1 flex items-center gap-1">
                <Users className="h-3.5 w-3.5 text-[#9274C9]" />
                <input
                  id="hero-guests"
                  type="number"
                  min={1}
                  value={quickGuests}
                  onChange={(e) => setQuickGuests(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-[#342B3A] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="cta-gradient inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-semibold text-white shadow-md transition sm:col-span-3"
            >
              Plan Event
              <ArrowRight className="h-4 w-4" />
            </button>
          </motion.form>

          {/* Popular Event Pills */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="font-medium text-[#9B929E]">Popular events:</span>
            {POPULAR_PILLS.map((pill) => (
              <button
                key={pill}
                type="button"
                onClick={() => onStartPlanning({ eventType: pill })}
                className="rounded-full border border-[#F0E3EA] bg-white px-3.5 py-1.5 font-medium text-[#756B78] transition hover:border-[#D85B91] hover:bg-[#FFF0F5] hover:text-[#B94D7A]"
              >
                {pill}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Visual Event Categories (All Event Types) */}
      <section id="categories" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#D85B91]">
              Every Occasion Covered
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#342B3A] sm:text-3xl">
              Plan Any Event With Confidence
            </h2>
          </div>
          <button
            onClick={() => onStartPlanning()}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B94D7A] transition hover:text-[#D85B91]"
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
              className="group relative h-56 overflow-hidden rounded-3xl border border-[#F0E3EA] text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <img
                src={cat.image}
                alt={cat.title}
                loading="lazy"
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#342B3A]/90 via-[#342B3A]/35 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <div className="text-lg font-bold text-white">{cat.title}</div>
                <div className="mt-1 text-xs text-white/85">{cat.subtitle}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Four Steps Blush Surface Section */}
      <section id="how-it-works" className="border-y border-[#F0E3EA] bg-[#FFF8FA] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#D85B91]">
              How It Works
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#342B3A] sm:text-3xl">
              Four Steps to a Verified Event Plan
            </h2>
            <p className="mt-2 text-sm text-[#756B78]">
              From your four initial details to an audited schedule, budget, and checklist.
            </p>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-4">
            {FOUR_STEPS.map((step, idx) => (
              <div key={step.num} className="relative">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FCE4ED] font-mono text-sm font-bold text-[#B94D7A]">
                    {step.num}
                  </span>
                  {idx < FOUR_STEPS.length - 1 && (
                    <div className="hidden h-px flex-1 bg-[#F0E3EA] md:block" />
                  )}
                </div>
                <h3 className="mt-4 text-base font-bold text-[#342B3A]">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#756B78]">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Meet the Three AI Specialists */}
      <section id="agents-trio" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-12 text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#9274C9]">
            Collaborative Intelligence
          </span>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#342B3A] sm:text-3xl">
            Meet Your Three AI Specialists
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[#756B78]">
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
                <h3 className="mt-5 text-xl font-bold text-[#342B3A]">{agent.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#756B78]">{agent.desc}</p>
              </motion.div>
            );
          })}
        </div>

        {/* Core Capabilities */}
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="saas-card rounded-3xl p-6">
            <GitCompare className="h-6 w-6 text-[#D85B91]" />
            <h3 className="mt-4 text-base font-bold text-[#342B3A]">Reality-Check Negotiation</h3>
            <p className="mt-1.5 text-sm text-[#756B78]">
              Budget overruns and schedule overlaps are automatically flagged and sent back for revision.
            </p>
          </div>
          <div className="saas-card rounded-3xl p-6">
            <CalendarClock className="h-6 w-6 text-[#9274C9]" />
            <h3 className="mt-4 text-base font-bold text-[#342B3A]">Date-Aware Planning</h3>
            <p className="mt-1.5 text-sm text-[#756B78]">
              Adapts timelines automatically between Normal, Accelerated, and Rapid-Execution modes.
            </p>
          </div>
          <div className="saas-card rounded-3xl p-6">
            <Flame className="h-6 w-6 text-[#AD761D]" />
            <h3 className="mt-4 text-base font-bold text-[#342B3A]">What-If Crisis Simulator</h3>
            <p className="mt-1.5 text-sm text-[#756B78]">
              Test how your plan handles a 20% budget drop, rain, or guest surge without losing your original plan.
            </p>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6">
        <div className="agent-gradient rounded-3xl border border-[#F0E3EA] p-8 text-center shadow-sm sm:p-14">
          <div className="mx-auto mb-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-semibold text-[#218653] shadow-sm">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Deterministic Validation Built-In
          </div>
          <h2 className="text-2xl font-extrabold text-[#342B3A] sm:text-3xl">
            Don&apos;t just generate an event plan. Challenge it, refine it, and execute.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[#756B78]">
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

      <footer className="border-t border-[#F0E3EA] bg-[#FFF8FA] py-8 text-center text-xs text-[#756B78]">
        EventPilot AI • Three Agents. One Verified Event Plan. • Built for PromptWars x Syntax Squad
      </footer>
    </div>
  );
};
