import React from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import type { OrchestrationResult, AuditSeverity } from '../types';
import { formatINR, cn } from '../utils/formatters';

interface AuditPageProps {
  plan: OrchestrationResult;
}

const SEVERITY_STYLE: Record<AuditSeverity, string> = {
  critical: 'border-rose-500/50 bg-rose-500/15 text-rose-300',
  high: 'border-orange-500/50 bg-orange-500/15 text-orange-300',
  medium: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  low: 'border-blue-500/40 bg-blue-500/15 text-blue-300',
};

export const AuditPage: React.FC<AuditPageProps> = ({ plan }) => {
  const { devilsAdvocate, validation, correctionHistory, finalStatus } = plan;

  const gates = [
    { label: 'Budget Ceiling & Math', passed: validation.budgetValid },
    { label: 'Date & Runway Rules', passed: validation.dateValid },
    { label: 'Schedule Overlaps', passed: validation.scheduleValid },
    { label: 'Task Dependencies', passed: validation.dependenciesValid },
    { label: 'Checklist Completeness', passed: validation.checklistValid },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Audit & Risk Report</h1>
          <p className="mt-1 text-sm text-slate-400">
            Independent findings from Devil's Advocate paired with deterministic TypeScript validation.
          </p>
        </div>

        <div
          className={cn(
            'inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold',
            finalStatus === 'VALIDATED'
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
          )}
        >
          {finalStatus === 'VALIDATED' ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertTriangle className="h-4 w-4" />
          )}
          {finalStatus}
        </div>
      </div>

      {/* Deterministic Validation Gates */}
      <div className="glass-panel rounded-2xl p-6">
        <h2 className="mb-4 text-sm font-semibold text-white">Deterministic Validation Gates</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {gates.map((g) => (
            <div
              key={g.label}
              className={cn(
                'rounded-xl border p-3.5 text-xs',
                g.passed
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold">{g.label}</span>
                {g.passed ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-400" />
                )}
              </div>
              <div className="mt-1 font-mono text-[11px] opacity-80">
                {g.passed ? 'PASSED' : 'FAILED'}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Correction History */}
      <div className="glass-panel rounded-2xl p-6">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
          <ShieldAlert className="h-4 w-4 text-amber-400" />
          Agent Correction History ({correctionHistory.length} round{correctionHistory.length === 1 ? '' : 's'})
        </h2>

        {correctionHistory.length === 0 ? (
          <p className="text-xs text-slate-400">
            No rejections were required — initial outputs passed all deterministic & audit checks.
          </p>
        ) : (
          <div className="space-y-4">
            {correctionHistory.map((rec) => (
              <div key={`${rec.round}_${rec.responsibleAgent}`} className="rounded-xl border border-amber-500/30 bg-[#101525] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-amber-300">
                    Round {rec.round} • Responsible: {rec.responsibleAgent.toUpperCase()}
                  </span>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                    {rec.resolved ? 'VERIFIED AFTER FIX' : 'NEEDS REVIEW'}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-300">
                  <strong className="text-white">Rejection Reason:</strong> {rec.reason}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  <strong className="text-slate-200">Directive:</strong> {rec.correctionDirective}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-[#080B14] p-3 font-mono text-xs">
                  <span className="text-rose-300">
                    Before: {rec.beforeBudgetTotal !== undefined ? formatINR(rec.beforeBudgetTotal) : rec.beforeSummary}
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-500" />
                  <span className="text-emerald-300">
                    After: {rec.afterBudgetTotal !== undefined ? formatINR(rec.afterBudgetTotal) : rec.afterSummary}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Unresolved Issues & Accepted Items */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-panel rounded-2xl p-6">
          <h2 className="mb-3 text-sm font-semibold text-white">
            Flagged / Unresolved Issues ({devilsAdvocate.issues.length})
          </h2>
          {devilsAdvocate.issues.length === 0 ? (
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4 text-xs text-emerald-300">
              Zero open or unresolved issues remain in the final plan.
            </div>
          ) : (
            <div className="space-y-2.5">
              {devilsAdvocate.issues.map((issue) => (
                <div key={issue.id} className="rounded-xl border border-slate-800 bg-[#101525] p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className={cn('rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase', SEVERITY_STYLE[issue.severity])}>
                      {issue.severity}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">{issue.responsibleAgent}</span>
                  </div>
                  <p className="mt-2 text-slate-200">{issue.description}</p>
                  <p className="mt-1 text-slate-400">Correction: {issue.expectedCorrection}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-6">
          <h2 className="mb-3 text-sm font-semibold text-white">Auditor Verified Items & Recommendation</h2>
          <ul className="space-y-2 text-xs text-slate-300">
            {devilsAdvocate.acceptedItems.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-xl border border-slate-800 bg-[#080B14] p-3.5 text-xs text-slate-300">
            <strong className="text-white">Final Recommendation:</strong> {devilsAdvocate.finalRecommendation}
          </div>
        </div>
      </div>
    </div>
  );
};
