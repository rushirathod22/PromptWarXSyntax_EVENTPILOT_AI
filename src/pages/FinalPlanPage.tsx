import React, { useState } from 'react';
import { Printer, Copy, Check, ArrowLeft, CheckCircle2, AlertTriangle, Download } from 'lucide-react';
import type { OrchestrationResult } from '../types';
import { formatDisplayDate, formatINR, cn } from '../utils/formatters';
import type { AppScreen } from '../components/layout/AppShell';

interface FinalPlanPageProps {
  plan: OrchestrationResult;
  onNavigate: (screen: AppScreen) => void;
}

export const FinalPlanPage: React.FC<FinalPlanPageProps> = ({ plan, onNavigate }) => {
  const [copied, setCopied] = useState(false);

  const buildSummaryText = () => {
    const lines = [
      `EVENTPILOT AI — EVENT PLAN (${plan.finalStatus})`,
      `Event: ${plan.input.eventType}`,
      `Date: ${formatDisplayDate(plan.input.eventDate)} (${plan.dateIntelligence.modeLabel})`,
      `Guests: ${plan.input.guestCount}`,
      `Budget: ${formatINR(plan.workhorse.totalAllocated)} / ${formatINR(plan.input.budget)} (${formatINR(plan.workhorse.costPerGuest)}/guest)`,
      '',
      'BUDGET BREAKDOWN:',
      ...plan.workhorse.budgetCategories.map(
        (c) => `- ${c.category}: ${formatINR(c.estimatedAmount)}`
      ),
      '',
      'EVENT-DAY SCHEDULE:',
      ...plan.mastermind.eventSchedule.map(
        (s) => `- ${s.startTime}–${s.endTime}: ${s.title} (${s.locationOrTrack})`
      ),
    ];
    return lines.join('\n');
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(buildSummaryText());
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const isVerified = plan.finalStatus === 'VALIDATED' && plan.validation.valid;

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={() => onNavigate('command-center')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#F0E3EA] bg-white px-4 py-2 text-xs font-semibold text-[#342B3A] hover:border-[#D85B91]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Workspace
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#F0E3EA] bg-white px-4 py-2 text-xs font-semibold text-[#342B3A] hover:border-[#D85B91]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#218653]" /> : <Copy className="h-3.5 w-3.5 text-[#D85B91]" />}
            {copied ? 'Summary Copied' : 'Copy Summary'}
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#F0E3EA] bg-white px-4 py-2 text-xs font-semibold text-[#342B3A] hover:border-[#D85B91]"
          >
            <Printer className="h-3.5 w-3.5 text-[#9274C9]" />
            Print Plan
          </button>
          <button
            onClick={() => window.print()}
            className="cta-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm"
          >
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Deliverable Report */}
      <div className="saas-card print-panel rounded-3xl p-6 sm:p-10">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F0E3EA] pb-6">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#D85B91]">
              EventPilot AI • Final Execution Plan
            </div>
            <h1 className="mt-1 text-2xl font-extrabold text-[#342B3A] sm:text-3xl">
              {isVerified ? 'Your Event Plan Is Ready' : `${plan.input.eventType} — Needs Review`}
            </h1>
            <div className="mt-2 flex flex-wrap gap-3 text-xs font-medium text-[#756B78]">
              <span>Event: <strong className="text-[#342B3A]">{plan.input.eventType}</strong></span>
              <span>•</span>
              <span>Date: <strong className="text-[#342B3A]">{formatDisplayDate(plan.input.eventDate)}</strong></span>
              <span>•</span>
              <span>Guests: <strong className="text-[#342B3A]">{plan.input.guestCount}</strong></span>
              <span>•</span>
              <span>Mode: <strong className="text-[#9274C9]">{plan.dateIntelligence.modeLabel}</strong></span>
            </div>
          </div>

          <div
            className={cn(
              'inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold',
              isVerified ? 'bg-[#E8F8EF] text-[#218653]' : 'bg-[#FFF5DF] text-[#AD761D]'
            )}
          >
            {isVerified ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Verified Event Plan
              </>
            ) : (
              <>
                <AlertTriangle className="h-4 w-4" />
                Needs Attention
              </>
            )}
          </div>
        </div>

        {/* Budget Allocation */}
        <div className="mt-7">
          <h2 className="text-sm font-bold text-[#342B3A]">
            Budget Allocation ({formatINR(plan.workhorse.totalAllocated)} of {formatINR(plan.input.budget)})
          </h2>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {plan.workhorse.budgetCategories.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-2xl border border-[#F0E3EA] bg-[#FFF8FA] px-4 py-3 text-xs"
              >
                <span className="font-medium text-[#342B3A]">{c.category}</span>
                <span className="font-bold text-[#B94D7A]">{formatINR(c.estimatedAmount)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Event-Day Schedule */}
        <div className="mt-8">
          <h2 className="text-sm font-bold text-[#342B3A]">Event-Day Schedule</h2>
          <div className="mt-3 space-y-2.5">
            {plan.mastermind.eventSchedule.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#F0E3EA] bg-[#FFF8FA] px-4 py-3 text-xs"
              >
                <div>
                  <span className="font-bold text-[#9274C9]">{s.startTime}–{s.endTime}</span>
                  <span className="mx-2 text-[#E4CBD6]">|</span>
                  <span className="font-semibold text-[#342B3A]">{s.title}</span>
                </div>
                <span className="text-[#756B78]">{s.locationOrTrack}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Checklist & Resources & Audit */}
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <div>
            <h2 className="text-sm font-bold text-[#342B3A]">
              Checklist ({plan.workhorse.checklist.length} items)
            </h2>
            <ul className="mt-3 space-y-2 text-xs">
              {plan.workhorse.checklist.map((item) => (
                <li key={item.id} className="rounded-2xl border border-[#F0E3EA] bg-[#FFF8FA] px-4 py-3">
                  <div className="font-semibold text-[#342B3A]">{item.title}</div>
                  <div className="mt-0.5 text-[#756B78]">
                    {item.responsibleRole} • Due {formatDisplayDate(item.deadline)}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-6">
            <div>
              <h2 className="text-sm font-bold text-[#342B3A]">
                Resource Requirements ({plan.workhorse.resources.length})
              </h2>
              <ul className="mt-3 space-y-2 text-xs">
                {plan.workhorse.resources.map((r) => (
                  <li key={r.id} className="rounded-2xl border border-[#F0E3EA] bg-[#FFF8FA] px-4 py-3">
                    <div className="font-semibold text-[#342B3A]">{r.name} — {r.quantity}</div>
                    <div className="mt-0.5 text-[#756B78]">{r.notes}</div>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-sm font-bold text-[#342B3A]">Audit & Validation Result</h2>
              <div className="mt-3 rounded-2xl border border-[#F0E3EA] bg-[#FFF8FA] p-4 text-xs text-[#756B78]">
                <div>Correction rounds executed: <strong className="text-[#342B3A]">{plan.roundsExecuted}</strong></div>
                <div className="mt-1">Outstanding issues: <strong className="text-[#342B3A]">{plan.devilsAdvocate.unresolvedIssues.length}</strong></div>
                <div className="mt-2 leading-relaxed">{plan.devilsAdvocate.finalRecommendation}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
