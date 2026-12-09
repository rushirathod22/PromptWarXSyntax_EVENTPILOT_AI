import React from 'react';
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
} from 'lucide-react';

interface LandingPageProps {
  onStartPlanning: () => void;
  onOpenPrompts: () => void;
}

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
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#080B14] text-[#F8FAFC]">
      {/* Ambient background effects */}
      <div className="pointer-events-none fixed inset-0 grid-bg opacity-60" />
      <motion.div
        animate={{ opacity: [0.25, 0.4, 0.25], scale: [1, 1.06, 1] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none fixed -top-40 left-1/4 h-[520px] w-[520px] rounded-full bg-violet-600/20 blur-[140px]"
      />
      <motion.div
        animate={{ opacity: [0.2, 0.35, 0.2], scale: [1, 1.08, 1] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        className="pointer-events-none fixed -bottom-40 right-1/4 h-[480px] w-[480px] rounded-full bg-blue-600/20 blur-[140px]"
      />

      {/* Top Navigation */}
      <header className="relative z-20 border-b border-slate-800/70 bg-[#080B14]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 shadow-lg shadow-violet-500/25">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-white">EventPilot AI</span>
              <span className="ml-2 hidden rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[10px] font-medium text-violet-300 sm:inline-block">
                PromptWars x Syntax Squad
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onOpenPrompts}
              className="hidden items-center gap-1.5 rounded-lg border border-slate-700/70 bg-[#151D30] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-violet-500/40 hover:text-white sm:inline-flex"
            >
              <FileCode2 className="h-3.5 w-3.5 text-violet-400" />
              Prompt Docs
            </button>
            <button
              onClick={onStartPlanning}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:from-violet-500 hover:to-blue-500"
            >
              Build My Event Plan
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 lg:pt-24">
        <div className="mx-auto max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-1.5 text-xs font-medium text-violet-300"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Three Agents. One Verified Event Plan.</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-6xl lg:text-7xl"
          >
            Your Event Deserves More Than a Plan.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16 }}
            className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg"
          >
            Three specialized AI agents collaborate, challenge decisions and correct planning
            mistakes to deliver an event plan you can actually use.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24 }}
            className="mt-9 flex flex-wrap items-center justify-center gap-4"
          >
            <button
              onClick={onStartPlanning}
              className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-7 py-3.5 text-sm font-semibold text-white shadow-xl shadow-violet-600/30 transition hover:scale-[1.02] hover:from-violet-500 hover:to-blue-500"
            >
              Build My Event Plan
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
            <a
              href="#agents-trio"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#151D30]/80 px-6 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-[#1C2740]"
            >
              Explore the Agents
            </a>
          </motion.div>
        </div>

        {/* Animated Three-Agent Pipeline Visualization */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.32 }}
          className="glass-panel mx-auto mt-14 max-w-5xl rounded-2xl p-6 shadow-2xl sm:p-8"
        >
          <div className="mb-4 flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-wider text-slate-400">
              Live Reality-Check Negotiation Pipeline
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              Deterministic Validation Gate
            </span>
          </div>

          <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-7">
            {/* Mastermind */}
            <div className="md:col-span-2 rounded-xl border border-violet-500/35 bg-[#101525] p-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/20 text-violet-400">
                  <Brain className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-violet-300">1. MASTERMIND</div>
                  <div className="text-[11px] text-slate-400">Strategy & Schedule</div>
                </div>
              </div>
            </div>

            {/* Animated Connector 1 -> 2 */}
            <div className="hidden items-center justify-center md:flex">
              <div className="relative h-0.5 w-full bg-slate-700">
                <motion.div
                  animate={{ x: ['0%', '100%'] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
                  className="absolute -top-1 h-2.5 w-2.5 rounded-full bg-violet-400 shadow-[0_0_10px_#8B5CF6]"
                />
              </div>
            </div>

            {/* Workhorse */}
            <div className="md:col-span-2 rounded-xl border border-blue-500/35 bg-[#101525] p-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/20 text-blue-400">
                  <Wrench className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-blue-300">2. WORKHORSE</div>
                  <div className="text-[11px] text-slate-400">Budget & Checklist</div>
                </div>
              </div>
            </div>

            {/* Animated Connector 2 -> 3 */}
            <div className="hidden items-center justify-center md:flex">
              <div className="relative h-0.5 w-full bg-slate-700">
                <motion.div
                  animate={{ x: ['0%', '100%'] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'linear', delay: 0.6 }}
                  className="absolute -top-1 h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_10px_#F59E0B]"
                />
              </div>
            </div>

            {/* Devil's Advocate */}
            <div className="md:col-span-1 rounded-xl border border-amber-500/40 bg-[#101525] p-4 text-center">
              <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div className="mt-1.5 text-[11px] font-bold text-amber-300">3. AUDITOR</div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#080B14]/70 px-4 py-2.5 text-xs text-slate-300">
            <span className="flex items-center gap-2">
              <GitCompare className="h-4 w-4 text-amber-400" />
              If an overrun, date conflict, or dependency error is detected, Devil's Advocate rejects & sends a targeted fix back to the responsible agent.
            </span>
            <span className="font-mono text-[11px] text-emerald-400">Max 2 rounds → Verified</span>
          </div>
        </motion.div>
      </section>

      {/* Three-Agent Introduction */}
      <section id="agents-trio" className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Meet the Agent Trio
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Separate roles, separate system prompts, and an independent quality gate.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {AGENTS.map((agent, i) => {
            const Icon = agent.icon;
            return (
              <motion.div
                key={agent.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: i * 0.1 }}
                className={`rounded-2xl border bg-gradient-to-b p-6 transition hover:-translate-y-1 ${agent.color}`}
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
      </section>

      {/* Core Innovations */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="glass-panel rounded-2xl p-6">
            <GitCompare className="h-6 w-6 text-amber-400" />
            <h3 className="mt-4 text-base font-semibold text-white">Reality-Check Negotiation</h3>
            <p className="mt-2 text-sm text-slate-400">
              Never accepts a flawed first draft. Overruns and schedule overlaps trigger explicit rejection and re-planning.
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-6">
            <CalendarClock className="h-6 w-6 text-cyan-400" />
            <h3 className="mt-4 text-base font-semibold text-white">Date-Aware Engine</h3>
            <p className="mt-2 text-sm text-slate-400">
              Automatically switches between Normal, Accelerated, and Rapid-Execution modes based on days remaining.
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-6">
            <Flame className="h-6 w-6 text-rose-400" />
            <h3 className="mt-4 text-base font-semibold text-white">EventPilot Crisis Lab</h3>
            <p className="mt-2 text-sm text-slate-400">
              Stress-test your verified plan against a 20% budget cut, rain disruption, or 20% guest surge without losing the original.
            </p>
          </div>
        </div>
      </section>

      {/* Final CTA & Footer */}
      <section className="relative z-10 mx-auto max-w-5xl px-4 pb-20 pt-8 text-center sm:px-6">
        <div className="glass-elevated rounded-3xl p-8 sm:p-12">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">
            Don't just generate an event plan. Challenge it, correct it, and execute.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300">
            Enter just four event details and watch Mastermind, Workhorse, and Devil's Advocate build a verified execution plan.
          </p>
          <button
            onClick={onStartPlanning}
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-8 py-3.5 text-sm font-semibold text-white shadow-xl shadow-violet-600/25 transition hover:from-violet-500 hover:to-blue-500"
          >
            Launch Event Wizard
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <footer className="relative z-10 border-t border-slate-800/70 py-8 text-center text-xs text-slate-500">
        EventPilot AI • Built for PromptWars x Syntax Squad • Google Gemini API + Deterministic Validation
      </footer>
    </div>
  );
};
