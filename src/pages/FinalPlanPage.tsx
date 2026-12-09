import React, { useState } from 'react';
import {
  Printer,
  Copy,
  Check,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Download,
  Calendar,
  Users,
  IndianRupee,
  Clock,
  ShieldCheck,
  Package,
  ClipboardList,
} from 'lucide-react';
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
      `EVENTPILOT AI — EXECUTIVE EVENT REPORT (${plan.finalStatus})`,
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
  const utilization = Math.min(
    100,
    Math.round((plan.workhorse.totalAllocated / Math.max(1, plan.input.budget)) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={() => onNavigate('command-center')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:border-[#0284C7]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Workspace
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:border-[#0284C7]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#218653]" /> : <Copy className="h-3.5 w-3.5 text-[#0284C7]" />}
            {copied ? 'Summary Copied' : 'Copy Summary'}
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:border-[#0284C7]"
          >
            <Printer className="h-3.5 w-3.5 text-[#6366F1]" />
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

      {/* Professional Executive Event Dossier */}
      <article className="saas-card print-panel overflow-hidden rounded-3xl">
        {/* Report Cover Header */}
        <div className="border-b border-[#E2E8F0] bg-soft-gradient p-6 sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#0284C7]">
                EventPilot AI • Executive Event Plan Report
              </div>
              <h1 className="mt-1.5 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
                {isVerified ? 'Your Event Plan Is Ready' : `${plan.input.eventType} — Review Required`}
              </h1>
              <p className="mt-1 text-sm text-[#475569]">
                Prepared and audited by Mastermind, Workhorse, and Devil&apos;s Advocate.
              </p>
            </div>

            <div
              className={cn(
                'inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold shadow-xs',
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

          {/* Executive Summary Metrics */}
          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#475569]">
                <Calendar className="h-3.5 w-3.5 text-[#0284C7]" />
                Event & Date
              </div>
              <div className="mt-1 text-sm font-bold text-[#0F172A]">{plan.input.eventType}</div>
              <div className="text-xs text-[#475569]">
                {formatDisplayDate(plan.input.eventDate)} ({plan.dateIntelligence.daysUntilEvent}d left)
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#475569]">
                <Users className="h-3.5 w-3.5 text-[#6366F1]" />
                Attendance & Mode
              </div>
              <div className="mt-1 text-sm font-bold text-[#0F172A]">{plan.input.guestCount} Guests</div>
              <div className="text-xs text-[#6366F1]">{plan.dateIntelligence.modeLabel}</div>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#475569]">
                <IndianRupee className="h-3.5 w-3.5 text-[#218653]" />
                Total Allocated
              </div>
              <div className="mt-1 text-sm font-bold text-[#0F172A]">
                {formatINR(plan.workhorse.totalAllocated)}
              </div>
              <div className="text-xs text-[#475569]">
                {utilization}% of {formatINR(plan.input.budget)} ceiling
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#475569]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#AD761D]" />
                Cost per Guest & Audit
              </div>
              <div className="mt-1 text-sm font-bold text-[#0F172A]">
                {formatINR(plan.workhorse.costPerGuest)} / guest
              </div>
              <div className="text-xs text-[#475569]">
                {plan.roundsExecuted} revision round{plan.roundsExecuted === 1 ? '' : 's'}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-10 p-6 sm:p-10">
          {/* Section 1: Itemized Budget Table */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F172A]">1. Itemized Budget Allocation</h2>
              <span className="text-xs font-semibold text-[#218653]">
                Remaining buffer: {formatINR(plan.workhorse.remainingBudget)}
              </span>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-[#E2E8F0]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F6FAFF] text-[#475569]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Scope & Notes</th>
                    <th className="px-4 py-3 text-right font-semibold">Share</th>
                    <th className="px-4 py-3 text-right font-semibold">Estimated (INR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {plan.workhorse.budgetCategories.map((c) => {
                    const share = Math.round((c.estimatedAmount / Math.max(1, plan.input.budget)) * 100);
                    return (
                      <tr key={c.id} className="bg-white">
                        <td className="px-4 py-3 font-semibold text-[#0F172A]">
                          {c.category}
                          {c.isEssential && (
                            <span className="ml-2 rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[10px] font-semibold text-[#6366F1]">
                              Essential
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-[#475569]">{c.description}</td>
                        <td className="px-4 py-3 text-right text-[#475569]">{share}%</td>
                        <td className="px-4 py-3 text-right font-bold text-[#0369A1]">
                          {formatINR(c.estimatedAmount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 2: Event-Day Run of Show */}
          <section>
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#0F172A]">
              <Clock className="h-4 w-4 text-[#6366F1]" />
              2. Event-Day Run of Show ({formatDisplayDate(plan.input.eventDate)})
            </h2>
            <div className="overflow-x-auto rounded-2xl border border-[#E2E8F0]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F6FAFF] text-[#475569]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Time</th>
                    <th className="px-4 py-3 font-semibold">Session / Activity</th>
                    <th className="px-4 py-3 font-semibold">Location / Track</th>
                    <th className="px-4 py-3 font-semibold">Coordinator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {plan.mastermind.eventSchedule.map((s) => (
                    <tr key={s.id} className="bg-white">
                      <td className="whitespace-nowrap px-4 py-3 font-bold text-[#6366F1]">
                        {s.startTime} – {s.endTime}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#0F172A]">{s.title}</div>
                        <div className="text-[#475569]">{s.description}</div>
                      </td>
                      <td className="px-4 py-3 text-[#475569]">{s.locationOrTrack}</td>
                      <td className="px-4 py-3 text-[#0F172A]">{s.ownerRole}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 3: Preparation Tasks & Milestones */}
          <section>
            <h2 className="mb-3 text-base font-bold text-[#0F172A]">
              3. Preparation Timeline ({plan.mastermind.preparationTasks.length} tasks)
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {plan.mastermind.preparationTasks.map((task) => (
                <div key={task.id} className="rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0F172A]">{task.title}</span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-[#0369A1]">
                      Due {formatDisplayDate(task.deadline)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[#475569]">{task.description}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 4: Checklist & Resources */}
          <section className="grid gap-6 lg:grid-cols-2">
            <div>
              <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#0F172A]">
                <ClipboardList className="h-4 w-4 text-[#0284C7]" />
                4. Actionable Checklist ({plan.workhorse.checklist.length})
              </h2>
              <ul className="space-y-2 text-xs">
                {plan.workhorse.checklist.map((item) => (
                  <li key={item.id} className="rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F172A]">{item.title}</span>
                      <span className="text-[#64748B]">{formatDisplayDate(item.deadline)}</span>
                    </div>
                    <div className="mt-1 text-[#475569]">{item.responsibleRole}</div>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#0F172A]">
                <Package className="h-4 w-4 text-[#6366F1]" />
                5. Resource Requirements ({plan.workhorse.resources.length})
              </h2>
              <ul className="space-y-2 text-xs">
                {plan.workhorse.resources.map((r) => (
                  <li key={r.id} className="rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] px-4 py-3">
                    <div className="font-semibold text-[#0F172A]">{r.name} — {r.quantity}</div>
                    <div className="mt-0.5 text-[#475569]">{r.notes}</div>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Section 5: Independent Audit & Validation Summary */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] p-5">
            <h2 className="text-sm font-bold text-[#0F172A]">
              6. Quality Assurance & Audit Summary
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
              {plan.devilsAdvocate.finalRecommendation}
            </p>
            {plan.correctionHistory.length > 0 && (
              <div className="mt-3 space-y-1.5 border-t border-[#E2E8F0] pt-3 text-xs text-[#0F172A]">
                {plan.correctionHistory.map((c) => (
                  <div key={`${c.round}_${c.responsibleAgent}`}>
                    <strong>Revision Round {c.round}:</strong> {c.beforeSummary} → {c.afterSummary}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </article>
    </div>
  );
};
