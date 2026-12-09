import React, { useState } from 'react';
import { motion } from 'framer-motion';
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
  { id: 'before_event', label: 'Before the Event' },
  { id: 'event_day', label: 'Event Day' },
  { id: 'after_event', label: 'After the Event' },
];

export const ChecklistPage: React.FC<ChecklistPageProps> = ({ plan, onToggleChecklist }) => {
  const [activePhase, setActivePhase] = useState<ChecklistPhase | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'critical' | 'high' | 'medium'>('all');
  const [briefItem, setBriefItem] = useState<ChecklistItem | null>(null);
  const [briefFormat, setBriefFormat] = useState<'whatsapp' | 'email'>('whatsapp');
  const [copied, setCopied] = useState(false);

  const items = plan.workhorse.checklist;
  const completedCount = items.filter((i) => i.completed).length;
  const progressPct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  const filtered = items.filter((i) => {
    if (activePhase !== 'all' && i.phase !== activePhase) return false;
    if (statusFilter === 'pending' && i.completed) return false;
    if (statusFilter === 'completed' && !i.completed) return false;
    if (priorityFilter !== 'all' && i.priority !== priorityFilter) return false;
    return true;
  });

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
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#342B3A] sm:text-3xl">
            Your Event Checklist
          </h1>
          <p className="mt-1 text-sm text-[#756B78]">
            Stay organized and never miss an important task.
          </p>
        </div>

        <div className="rounded-full border border-[#F0E3EA] bg-white px-4 py-1.5 text-xs font-bold text-[#218653] shadow-xs">
          {completedCount} of {items.length} completed ({progressPct}%)
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#FCE4ED]">
        <motion.div
          animate={{ width: `${progressPct}%` }}
          transition={{ duration: 0.35 }}
          className="cta-gradient h-full rounded-full"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActivePhase('all')}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition',
              activePhase === 'all'
                ? 'border-[#D85B91] bg-[#FCE4ED] text-[#B94D7A]'
                : 'border-[#F0E3EA] bg-white text-[#756B78] hover:text-[#342B3A]'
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
                  'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition',
                  activePhase === p.id
                    ? 'border-[#D85B91] bg-[#FCE4ED] text-[#B94D7A]'
                    : 'border-[#F0E3EA] bg-white text-[#756B78] hover:text-[#342B3A]'
                )}
              >
                {p.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="rounded-xl border border-[#F0E3EA] bg-white px-3 py-1.5 font-medium text-[#342B3A] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as typeof priorityFilter)}
            className="rounded-xl border border-[#F0E3EA] bg-white px-3 py-1.5 font-medium text-[#342B3A] focus:outline-none"
          >
            <option value="all">All Priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
          </select>
        </div>
      </div>

      {/* Checklist Cards */}
      <div className="space-y-3">
        {filtered.map((item) => (
          <motion.div
            key={item.id}
            layout
            className={cn(
              'saas-card rounded-2xl p-5 transition',
              item.completed && 'bg-[#E8F8EF]/40'
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <button
                type="button"
                onClick={() => onToggleChecklist(item.id)}
                className="flex flex-1 items-start gap-3.5 text-left"
              >
                {item.completed ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#218653]" />
                ) : (
                  <Circle className="mt-0.5 h-5 w-5 shrink-0 text-[#D85B91]" />
                )}
                <div>
                  <div className={cn('text-sm font-bold', item.completed ? 'line-through text-[#756B78]' : 'text-[#342B3A]')}>
                    {item.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#756B78]">{item.description}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[#9B929E]">
                    <span>Assigned: {item.responsibleRole}</span>
                    <span>•</span>
                    <span>Due: {formatDisplayDate(item.deadline)}</span>
                    {item.requiresHumanConfirmation && (
                      <span className="rounded-full bg-[#FFF5DF] px-2.5 py-0.5 text-[11px] font-semibold text-[#AD761D]">
                        Needs confirmation
                      </span>
                    )}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setBriefItem(item)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#F0E3EA] bg-[#FFF8FA] px-3.5 py-2 text-xs font-semibold text-[#B94D7A] transition hover:border-[#D85B91] hover:bg-[#FCE4ED]"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Draft Message
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Vendor & Team Brief Generator Modal */}
      {briefItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#342B3A]/40 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="brief-modal-title"
        >
          <div className="w-full max-w-xl rounded-3xl border border-[#F0E3EA] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#F0E3EA] pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FCE4ED] text-[#D85B91]">
                  <CheckSquare className="h-5 w-5" />
                </div>
                <h3 id="brief-modal-title" className="text-base font-bold text-[#342B3A]">
                  Vendor & Team Message Draft
                </h3>
              </div>
              <button
                onClick={() => setBriefItem(null)}
                className="rounded-xl p-1.5 text-[#756B78] hover:bg-[#FFF0F5]"
                aria-label="Close message draft"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setBriefFormat('whatsapp')}
                className={cn(
                  'rounded-xl px-3.5 py-1.5 text-xs font-semibold',
                  briefFormat === 'whatsapp'
                    ? 'bg-[#E8F8EF] text-[#218653]'
                    : 'bg-[#FFF8FA] text-[#756B78]'
                )}
              >
                WhatsApp Ready
              </button>
              <button
                onClick={() => setBriefFormat('email')}
                className={cn(
                  'rounded-xl px-3.5 py-1.5 text-xs font-semibold',
                  briefFormat === 'email'
                    ? 'bg-[#EEE7FA] text-[#9274C9]'
                    : 'bg-[#FFF8FA] text-[#756B78]'
                )}
              >
                Email Ready
              </button>
            </div>

            <pre className="mt-4 whitespace-pre-wrap rounded-2xl border border-[#F0E3EA] bg-[#FFF8FA] p-4 font-sans text-xs leading-relaxed text-[#342B3A]">
              {generateBriefText(briefItem, briefFormat)}
            </pre>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs text-[#9B929E]">
                Draft only — messages are never sent automatically.
              </span>
              <button
                onClick={handleCopyBrief}
                className="cta-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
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
