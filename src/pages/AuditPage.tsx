import React, { useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { OrchestrationResult, AuditSeverity } from '../types';
import { formatINR, cn } from '../utils/formatters';

interface AuditPageProps {
  plan: OrchestrationResult;
}

const SEVERITY_STYLE: Record<AuditSeverity, string> = {
  critical: 'bg-[#FDECEC] text-[#C34B55]',
  high: 'bg-[#FFF5DF] text-[#AD761D]',
  medium: 'bg-[#EEF2FF] text-[#6366F1]',
  low: 'bg-[#EFF6FF] text-[#0369A1]',
};

export const AuditPage: React.FC<AuditPageProps> = ({ plan }) => {
  const { devilsAdvocate, validation, correctionHistory, finalStatus } = plan;
  const [expandedIssue, setExpandedIssue] = useState<string | null>(null);

  const gates = [
    { label: 'Budget Checks', passed: validation.budgetValid },
    { label: 'Date & Timeline Checks', passed: validation.dateValid },
    { label: 'Schedule Checks', passed: validation.scheduleValid },
    { label: 'Dependency Checks', passed: validation.dependenciesValid },
    { label: 'Checklist Checks', passed: validation.checklistValid },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Your Plan Quality Report
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            See how your event plan was reviewed and improved by Devil&apos;s Advocate.
          </p>
        </div>

        <div
          className={cn(
            'inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold',
            finalStatus === 'VALIDATED'
              ? 'bg-[#E8F8EF] text-[#218653]'
              : 'bg-[#FFF5DF] text-[#AD761D]'
          )}
        >
          {finalStatus === 'VALIDATED' ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertTriangle className="h-4 w-4" />
          )}
          {finalStatus === 'VALIDATED' ? 'All Checks Passed' : 'Needs Your Attention'}
        </div>
      </div>

      {/* Deterministic Validation Gates */}
      <div className="saas-card rounded-3xl p-6">
        <h2 className="mb-4 text-base font-bold text-[#0F172A]">Automated Quality Checks</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {gates.map((g) => (
            <div
              key={g.label}
              className={cn(
                'rounded-2xl border p-4 text-xs',
                g.passed
                  ? 'border-[#BBE7CE] bg-[#E8F8EF]/70 text-[#218653]'
                  : 'border-[#F6C8CD] bg-[#FDECEC] text-[#C34B55]'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold">{g.label}</span>
                {g.passed ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0" />
                )}
              </div>
              <div className="mt-1.5 font-medium">
                {g.passed ? 'Passed' : 'Needs Review'}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Correction History */}
      <div className="saas-card rounded-3xl p-6 sm:p-8">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-[#0F172A]">
          <ShieldCheck className="h-5 w-5 text-[#AD761D]" />
          How Your Plan Was Improved ({correctionHistory.length} revision{correctionHistory.length === 1 ? '' : 's'})
        </h2>

        {correctionHistory.length === 0 ? (
          <p className="rounded-2xl bg-[#F6FAFF] p-4 text-sm text-[#475569]">
            No revisions were needed — the initial plan passed all quality and budget checks.
          </p>
        ) : (
          <div className="space-y-4">
            {correctionHistory.map((rec) => (
              <div
                key={`${rec.round}_${rec.responsibleAgent}`}
                className="rounded-2xl border border-[#F2DFB6] bg-[#FFF5DF]/60 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#AD761D]">
                    Revision Round {rec.round} • Handled by {rec.responsibleAgent === 'workhorse' ? 'Workhorse' : 'Mastermind'}
                  </span>
                  <span className="rounded-full bg-[#E8F8EF] px-3 py-0.5 font-semibold text-[#218653]">
                    {rec.resolved ? 'Verified After Fix' : 'Still Needs Review'}
                  </span>
                </div>

                <p className="mt-2.5 text-sm text-[#0F172A]">
                  <strong>What happened:</strong> {rec.reason}
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  <strong>Requested fix:</strong> {rec.correctionDirective}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-white p-3 text-xs font-semibold">
                  <span className="text-[#C34B55]">
                    Original: {rec.beforeBudgetTotal !== undefined ? formatINR(rec.beforeBudgetTotal) : rec.beforeSummary}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#64748B]" />
                  <span className="text-[#218653]">
                    Revised: {rec.afterBudgetTotal !== undefined ? formatINR(rec.afterBudgetTotal) : rec.afterSummary}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Flagged Issues & Verified Items */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="saas-card rounded-3xl p-6">
          <h2 className="mb-4 text-base font-bold text-[#0F172A]">
            Remaining Concerns & Reviewed Issues ({devilsAdvocate.issues.length})
          </h2>
          {devilsAdvocate.issues.length === 0 ? (
            <div className="rounded-2xl bg-[#E8F8EF] p-4 text-xs font-semibold text-[#218653]">
              No open issues remain in your final plan.
            </div>
          ) : (
            <div className="space-y-3">
              {devilsAdvocate.issues.map((issue) => {
                const open = expandedIssue === issue.id;
                return (
                  <div key={issue.id} className="rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] p-4 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn('rounded-full px-2.5 py-0.5 font-semibold capitalize', SEVERITY_STYLE[issue.severity])}>
                        {issue.severity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpandedIssue(open ? null : issue.id)}
                        className="inline-flex items-center gap-1 font-medium text-[#475569] hover:text-[#0F172A]"
                      >
                        Details
                        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                    <p className="mt-2 font-medium text-[#0F172A]">{issue.description}</p>
                    {open && (
                      <div className="mt-2 rounded-xl bg-white p-3 text-[#475569]">
                        <div><strong>Responsible Specialist:</strong> {issue.responsibleAgent}</div>
                        <div className="mt-1"><strong>Expected Fix:</strong> {issue.expectedCorrection}</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="saas-card rounded-3xl p-6">
          <h2 className="mb-4 text-base font-bold text-[#0F172A]">Verified Strengths & Summary</h2>
          <ul className="space-y-2.5 text-xs text-[#0F172A]">
            {devilsAdvocate.acceptedItems.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#218653]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] p-4 text-xs leading-relaxed text-[#475569]">
            <strong className="text-[#0F172A]">Auditor Summary:</strong> {devilsAdvocate.finalRecommendation}
          </div>
        </div>
      </div>
    </div>
  );
};
