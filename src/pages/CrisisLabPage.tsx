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
  impact: string;
  icon: React.ComponentType<{ className?: string }>;
  surface: string;
  iconBg: string;
}[] = [
  {
    id: 'budget_cut_20',
    title: 'Budget drops by 20%',
    subtitle: 'Test how Workhorse trims non-essentials while protecting safety and core operations.',
    impact: 'Re-allocates categories to fit 80% budget ceiling',
    icon: TrendingDown,
    surface: 'bg-[#EFF6FF] border-[#BAE6FD]',
    iconBg: 'bg-white text-[#0284C7]',
  },
  {
    id: 'rain_disruption',
    title: 'Unexpected rain',
    subtitle: 'Test how Mastermind moves outdoor sessions indoors and updates logistics.',
    impact: 'Relocates outdoor tracks & adds weather backups',
    icon: CloudRain,
    surface: 'bg-[#EEF2FF]/65 border-[#C7D2FE]',
    iconBg: 'bg-white text-[#6366F1]',
  },
  {
    id: 'guest_increase_20',
    title: 'Guest count increases by 20%',
    subtitle: 'Test how your fixed budget handles 20% more attendees for catering and seating.',
    impact: 'Recalculates per-guest budget & capacity limits',
    icon: Users,
    surface: 'bg-[#FFF5DF]/80 border-[#F2DFB6]',
    iconBg: 'bg-white text-[#AD761D]',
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
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            What if something changes?
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Test how your event plan adapts to unexpected situations. Your original plan stays untouched.
          </p>
        </div>

        {comparison && (
          <button
            onClick={() => setComparison(null)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:border-[#0284C7]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#0284C7]" />
            Return to Original Plan
          </button>
        )}
      </div>

      {/* Three Scenario Cards */}
      <div className="grid gap-5 md:grid-cols-3">
        {SCENARIOS.map((sc) => {
          const Icon = sc.icon;
          const isRunning = simulating === sc.id;
          return (
            <div
              key={sc.id}
              className={cn(
                'flex flex-col justify-between rounded-3xl border p-6 transition hover:-translate-y-0.5 hover:shadow-md',
                sc.surface
              )}
            >
              <div>
                <div className={cn('flex h-12 w-12 items-center justify-center rounded-2xl shadow-xs', sc.iconBg)}>
                  <Icon className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-[#0F172A]">{sc.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">{sc.subtitle}</p>
                <div className="mt-3 rounded-xl bg-white/80 px-3 py-2 text-[11px] font-medium text-[#0F172A]">
                  Expected impact: {sc.impact}
                </div>
              </div>

              <button
                disabled={simulating !== null}
                onClick={() => handleSimulate(sc.id)}
                className="cta-gradient mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold text-white shadow-sm transition disabled:opacity-50"
              >
                <Flame className="h-3.5 w-3.5" />
                {isRunning ? 'Simulating Scenario...' : 'Simulate Scenario'}
              </button>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="rounded-2xl border border-[#F6C8CD] bg-[#FDECEC] p-4 text-xs font-medium text-[#C34B55]">
          {error}
        </div>
      )}

      {/* Side-by-Side Comparison */}
      {comparison && (
        <div className="saas-card space-y-5 rounded-3xl border-[#F2DFB6] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF5DF] px-3 py-1 text-xs font-bold text-[#AD761D]">
                <AlertTriangle className="h-3.5 w-3.5" />
                Hypothetical Scenario
              </span>
              <h2 className="text-lg font-bold text-[#0F172A]">{comparison.scenarioTitle}</h2>
            </div>

            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold',
                comparison.simulatedPlan.finalStatus === 'VALIDATED'
                  ? 'bg-[#E8F8EF] text-[#218653]'
                  : 'bg-[#FFF5DF] text-[#AD761D]'
              )}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {comparison.simulatedPlan.finalStatus === 'VALIDATED' ? 'Scenario Verified' : 'Needs Attention'}
            </span>
          </div>

          <p className="text-sm text-[#475569]">{comparison.scenarioDescription}</p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] p-5">
              <div className="text-xs font-bold text-[#64748B]">Original Plan (Preserved)</div>
              <div className="mt-2 space-y-1 text-sm text-[#0F172A]">
                <div>Budget Ceiling: <strong>{formatINR(comparison.originalBudget)}</strong></div>
                <div>Allocated: <strong>{formatINR(comparison.originalPlan.workhorse.totalAllocated)}</strong></div>
                <div>Guests: <strong>{comparison.originalGuests}</strong></div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#BAE6FD] bg-[#EFF6FF] p-5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0369A1]">
                <ArrowRight className="h-3.5 w-3.5" />
                Adapted Scenario Plan
              </div>
              <div className="mt-2 space-y-1 text-sm text-[#0F172A]">
                <div>Simulated Ceiling: <strong>{formatINR(comparison.simulatedBudget)}</strong></div>
                <div>Revised Allocation: <strong>{formatINR(comparison.simulatedPlan.workhorse.totalAllocated)}</strong></div>
                <div>Guests: <strong>{comparison.simulatedGuests}</strong></div>
              </div>
            </div>
          </div>

          {comparison.removedOrReducedExpenses.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                Workhorse Budget Adjustments
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#0F172A]">
                {comparison.removedOrReducedExpenses.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          {comparison.scheduleChanges.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                Mastermind Schedule Adjustments
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#6366F1]">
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
