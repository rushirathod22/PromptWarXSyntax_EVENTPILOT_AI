import React, { useState } from 'react';
import {
  CheckSquare,
  CheckCircle2,
  Circle,
  MessageSquare,
  Copy,
  Check,
  X,
} from 'lucide-react';
import type { ChecklistItem, ChecklistPhase, OrchestrationResult } from '../types';
import { formatDisplayDate, formatINR, cn } from '../utils/formatters';

interface ChecklistPageProps {
  plan: OrchestrationResult;
  onToggleChecklist: (itemId: string) => void;
}

const PHASE_LABELS: { id: ChecklistPhase; label: string }[] = [
  { id: 'before_event', label: 'Before Event' },
  { id: 'event_day', label: 'Event Day' },
  { id: 'after_event', label: 'After Event' },
];

export const ChecklistPage: React.FC<ChecklistPageProps> = ({ plan, onToggleChecklist }) => {
  const [activePhase, setActivePhase] = useState<ChecklistPhase | 'all'>('all');
  const [briefItem, setBriefItem] = useState<ChecklistItem | null>(null);
  const [briefFormat, setBriefFormat] = useState<'whatsapp' | 'email'>('whatsapp');
  const [copied, setCopied] = useState(false);

  const items = plan.workhorse.checklist;
  const completedCount = items.filter((i) => i.completed).length;
  const progressPct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  const filtered = activePhase === 'all' ? items : items.filter((i) => i.phase === activePhase);

  const generateBriefText = (item: ChecklistItem, format: 'whatsapp' | 'email'): string => {
    const budgetHint = formatINR(Math.round(plan.input.budget * 0.25));
    if (format === 'whatsapp') {
      return `Hello! We are organizing *${plan.input.eventType}* on *${formatDisplayDate(plan.input.eventDate)}* for approx. *${plan.input.guestCount} guests*. Regarding "${item.title}" (due ${formatDisplayDate(item.deadline)}), please share your availability, quotation/inclusions, and confirmation requirements. (Planning reference allocation: up to ${budgetHint} depending on scope.)`;
    }
    return `Subject: ${plan.input.eventType} (${formatDisplayDate(plan.input.eventDate)}) — ${item.title}\n\nHello,\n\nWe are organizing a ${plan.input.eventType} on ${formatDisplayDate(plan.input.eventDate)} for approximately ${plan.input.guestCount} guests.\n\nWe are reaching out regarding: ${item.title}\nDetails: ${item.description}\nTarget Deadline: ${formatDisplayDate(item.deadline)}\n\nPlease share available packages, inclusions, and any additional charges so our team can review and confirm.\n\nBest regards,\n${item.responsibleRole} — ${plan.input.eventType} Organizing Team`;
  };

  const handleCopyBrief = async () => {
    if (!briefItem) return;
    await navigator.clipboard.writeText(generateBriefText(briefItem, briefFormat));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Smart Checklist</h1>
          <p className="mt-1 text-sm text-slate-400">
            Actionable execution items with human confirmation flags and vendor/team brief drafts.
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#101525] px-4 py-2 text-xs">
          <span className="text-slate-400">Progress: </span>
          <span className="font-mono font-bold text-emerald-400">
            {completedCount}/{items.length} ({progressPct}%)
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Phase Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActivePhase('all')}
          className={cn(
            'rounded-xl border px-3.5 py-1.5 text-xs font-medium transition',
            activePhase === 'all'
              ? 'border-violet-500 bg-violet-500/20 text-white'
              : 'border-slate-700 bg-[#101525] text-slate-400 hover:text-white'
          )}
        >
          All ({items.length})
        </button>
        {PHASE_LABELS.map((p) => {
          const count = items.filter((i) => i.phase === p.id).length;
          return (
            <button
              key={p.id}
              onClick={() => setActivePhase(p.id)}
              className={cn(
                'rounded-xl border px-3.5 py-1.5 text-xs font-medium transition',
                activePhase === p.id
                  ? 'border-violet-500 bg-violet-500/20 text-white'
                  : 'border-slate-700 bg-[#101525] text-slate-400 hover:text-white'
              )}
            >
              {p.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Checklist Items */}
      <div className="space-y-3">
        {filtered.map((item) => (
          <div
            key={item.id}
            className={cn(
              'glass-panel rounded-2xl p-4 transition',
              item.completed && 'opacity-75'
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <button
                type="button"
                onClick={() => onToggleChecklist(item.id)}
                className="flex flex-1 items-start gap-3 text-left"
              >
                {item.completed ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                ) : (
                  <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
                )}
                <div>
                  <div className={cn('text-sm font-semibold', item.completed ? 'line-through text-slate-400' : 'text-white')}>
                    {item.title}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{item.description}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-400">
                    <span>Role: {item.responsibleRole}</span>
                    <span>•</span>
                    <span>Due: {formatDisplayDate(item.deadline)}</span>
                    {item.requiresHumanConfirmation && (
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                        Needs Human Confirmation
                      </span>
                    )}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setBriefItem(item)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#101525] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-blue-500/50 hover:text-white"
              >
                <MessageSquare className="h-3.5 w-3.5 text-blue-400" />
                Draft Brief
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Vendor & Team Brief Generator Modal */}
      {briefItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="glass-elevated w-full max-w-xl rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-700/50 pb-4">
              <div className="flex items-center gap-2">
                <CheckSquare className="h-5 w-5 text-blue-400" />
                <h3 className="text-base font-semibold text-white">Vendor & Team Brief Draft</h3>
              </div>
              <button
                onClick={() => setBriefItem(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setBriefFormat('whatsapp')}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium',
                  briefFormat === 'whatsapp'
                    ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                    : 'bg-slate-800 text-slate-400'
                )}
              >
                WhatsApp Ready
              </button>
              <button
                onClick={() => setBriefFormat('email')}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium',
                  briefFormat === 'email'
                    ? 'bg-blue-500/20 text-blue-300 ring-1 ring-blue-500/40'
                    : 'bg-slate-800 text-slate-400'
                )}
              >
                Email Ready
              </button>
            </div>

            <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-slate-800 bg-[#080B14] p-4 font-mono text-xs leading-relaxed text-slate-200">
              {generateBriefText(briefItem, briefFormat)}
            </pre>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                Draft only — messages are never sent automatically.
              </span>
              <button
                onClick={handleCopyBrief}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied!' : 'Copy Draft'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
