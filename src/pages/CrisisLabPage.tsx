import React, { useState } from 'react';
import {
  Flame,
  TrendingDown,
  CloudRain,
  Users,
  ArrowRight,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import type { CrisisComparison, CrisisScenarioType, OrchestrationResult } from '../types';
import { runCrisisSimulation } from '../services/orchestrationService';
import { formatINR, cn } from '../utils/formatters';

interface CrisisLabPageProps {
  originalPlan: OrchestrationResult;
}

const SCENARIOS: {
  id: CrisisScenarioType;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  {
    id: 'budget_cut_20',
    title: '20% Budget Reduction',
    subtitle: 'Simulates an unexpected 20% funding cut. Agents trim non-essentials while protecting safety & core ops.',
    icon: TrendingDown,
    accent: 'border-rose-500/35 hover:border-rose-500/60 text-rose-400',
  },
  {
    id: 'rain_disruption',
    title: 'Unexpected Rain Disruption',
    subtitle: 'Simulates sudden rain on event day. Mastermind relocates outdoor sessions indoors & Workhorse adapts.',
    icon: CloudRain,
    accent: 'border-cyan-500/35 hover:border-cyan-500/60 text-cyan-400',
  },
  {
    id: 'guest_increase_20',
    title: '20% Guest Count Surge',
    subtitle: 'Simulates 20% more attendees on the same fixed budget. Tests catering, seating, and constraint limits.',
    icon: Users,
    accent: 'border-amber-500/35 hover:border-amber-500/60 text-amber-400',
  },
];

export const CrisisLabPage: React.FC<CrisisLabPageProps> = ({ originalPlan }) => {
  const [simulating, setSimulating] = useState<CrisisScenarioType | null>(null);
  const [comparison, setComparison] = useState<CrisisComparison | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSimulate = async (scenario: CrisisScenarioType) => {
    setSimulating(scenario);
    setError(null);
    try {
      const result = await runCrisisSimulation(originalPlan, scenario);
      setComparison(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Crisis simulation failed.');
    } finally {
      setSimulating(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Flame className="h-6 w-6 text-rose-400" />
            <h1 className="text-2xl font-bold tracking-tight text-white">EventPilot Crisis Lab</h1>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Stress-test your plan with the 3-agent architecture. Your original verified plan is never overwritten.
          </p>
        </div>

        {comparison && (
          <button
            onClick={() => setComparison(null)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#151D30] px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Return to Original Plan
          </button>
        )}
      </div>

      {/* Scenario Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {SCENARIOS.map((sc) => {
          const Icon = sc.icon;
          const isRunning = simulating === sc.id;
          return (
            <div key={sc.id} className={cn('glass-panel flex flex-col justify-between rounded-2xl border p-5 transition', sc.accent)}>
              <div>
                <Icon className="h-6 w-6" />
                <h3 className="mt-3 text-base font-semibold text-white">{sc.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{sc.subtitle}</p>
              </div>
              <button
                disabled={simulating !== null}
                onClick={() => handleSimulate(sc.id)}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:from-violet-500 hover:to-blue-500 disabled:opacity-50"
              >
                <Flame className="h-3.5 w-3.5" />
                {isRunning ? 'Running Agent Re-Plan...' : 'SIMULATE CRISIS'}
              </button>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Comparison Output */}
      {comparison && (
        <div className="space-y-4 rounded-2xl border border-amber-500/40 bg-[#101525] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-300">
                HYPOTHETICAL SCENARIO
              </span>
              <h2 className="text-base font-bold text-white">{comparison.scenarioTitle}</h2>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {comparison.simulatedPlan.finalStatus}
            </span>
          </div>

          <p className="text-xs text-slate-300">{comparison.scenarioDescription}</p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-[#080B14] p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Original Plan (Preserved)
              </div>
              <div className="mt-2 space-y-1 font-mono text-xs text-slate-200">
                <div>Budget Ceiling: {formatINR(comparison.originalBudget)}</div>
                <div>Allocated: {formatINR(comparison.originalPlan.workhorse.totalAllocated)}</div>
                <div>Guests: {comparison.originalGuests}</div>
              </div>
            </div>

            <div className="rounded-xl border border-amber-500/30 bg-[#080B14] p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
                <ArrowRight className="h-3.5 w-3.5" />
                Simulated Crisis Plan
              </div>
              <div className="mt-2 space-y-1 font-mono text-xs text-slate-200">
                <div>Simulated Ceiling: {formatINR(comparison.simulatedBudget)}</div>
                <div>Revised Allocation: {formatINR(comparison.simulatedPlan.workhorse.totalAllocated)}</div>
                <div>Guests: {comparison.simulatedGuests}</div>
              </div>
            </div>
          </div>

          {comparison.removedOrReducedExpenses.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-white">Budget Adjustments</div>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 font-mono text-xs text-slate-300">
                {comparison.removedOrReducedExpenses.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          {comparison.scheduleChanges.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-white">Schedule / Venue Adjustments</div>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 font-mono text-xs text-cyan-300">
                {comparison.scheduleChanges.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
