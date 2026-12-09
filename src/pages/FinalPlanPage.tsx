import React, { useState } from 'react';
import { Printer, Copy, Check, ArrowLeft, CheckCircle2, AlertTriangle } from 'lucide-react';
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
      `EVENTPILOT AI — VERIFIED EVENT PLAN (${plan.finalStatus})`,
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

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={() => onNavigate('command-center')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#151D30] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Command Center
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#151D30] px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Summary Copied' : 'Copy Summary'}
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-violet-600/20 hover:from-violet-500 hover:to-blue-500"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Report Header */}
      <div className="glass-panel print-panel rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="font-mono text-xs uppercase tracking-wider text-violet-400">
              EventPilot AI • Final Execution Dossier
            </div>
            <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">{plan.input.eventType}</h1>
            <div className="mt-2 flex flex-wrap gap-3 font-mono text-xs text-slate-300">
              <span>Date: {formatDisplayDate(plan.input.eventDate)}</span>
              <span>•</span>
              <span>Guests: {plan.input.guestCount}</span>
              <span>•</span>
              <span>Mode: {plan.dateIntelligence.modeLabel}</span>
            </div>
          </div>

          <div
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold',
              plan.finalStatus === 'VALIDATED'
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
            )}
          >
            {plan.finalStatus === 'VALIDATED' ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
            {plan.finalStatus}
          </div>
        </div>

        {/* Budget Summary */}
        <div className="mt-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
            Itemized Budget ({formatINR(plan.workhorse.totalAllocated)} / {formatINR(plan.input.budget)})
          </h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {plan.workhorse.budgetCategories.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#101525] px-4 py-2.5 text-xs">
                <span className="text-slate-200">{c.category}</span>
                <span className="font-mono font-bold text-white">{formatINR(c.estimatedAmount)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Event-Day Schedule */}
        <div className="mt-8">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
            Event-Day Agenda
          </h2>
          <div className="mt-3 space-y-2">
            {plan.mastermind.eventSchedule.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#101525] px-4 py-2.5 text-xs">
                <div>
                  <span className="font-mono font-semibold text-cyan-300">{s.startTime}–{s.endTime}</span>
                  <span className="mx-2 text-slate-600">|</span>
                  <span className="font-semibold text-white">{s.title}</span>
                </div>
                <span className="text-slate-400">{s.locationOrTrack}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Checklist & Validation */}
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
              Action Checklist ({plan.workhorse.checklist.length} items)
            </h2>
            <ul className="mt-3 space-y-2 text-xs text-slate-300">
              {plan.workhorse.checklist.map((item) => (
                <li key={item.id} className="rounded-lg border border-slate-800 bg-[#101525] px-3 py-2">
                  <div className="font-semibold text-white">{item.title}</div>
                  <div className="font-mono text-[11px] text-slate-400">
                    {item.responsibleRole} • Due {formatDisplayDate(item.deadline)}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
              Audit & Correction Summary
            </h2>
            <div className="mt-3 rounded-xl border border-slate-800 bg-[#101525] p-4 text-xs text-slate-300">
              <div>Rounds Executed: {plan.roundsExecuted}</div>
              <div className="mt-1">Validation Passed: {plan.validation.valid ? 'Yes' : 'No'}</div>
              <div className="mt-2 text-slate-400">{plan.devilsAdvocate.finalRecommendation}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
