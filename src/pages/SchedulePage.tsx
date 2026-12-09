import React, { useState } from 'react';
import { CalendarClock, CheckCircle2, Circle, Clock, MapPin, AlertTriangle } from 'lucide-react';
import type { OrchestrationResult } from '../types';
import { formatDisplayDate, cn } from '../utils/formatters';

interface SchedulePageProps {
  plan: OrchestrationResult;
  onToggleTaskStatus: (taskId: string) => void;
}

const PRIORITY_BADGE: Record<string, string> = {
  critical: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  high: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  medium: 'border-blue-500/40 bg-blue-500/15 text-blue-300',
  low: 'border-slate-600 bg-slate-800 text-slate-300',
};

export const SchedulePage: React.FC<SchedulePageProps> = ({ plan, onToggleTaskStatus }) => {
  const [view, setView] = useState<'all' | 'prep' | 'event_day'>('all');
  const { mastermind, dateIntelligence, validation } = plan;

  const scheduleIssues = validation.issues.filter(
    (i) => i.category === 'schedule' || i.category === 'date' || i.category === 'dependencies'
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Event Schedule</h1>
          <p className="mt-1 text-sm text-slate-400">
            {dateIntelligence.modeLabel} • {formatDisplayDate(plan.input.eventDate)} ({dateIntelligence.daysUntilEvent} days away)
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-700 bg-[#101525] p-1 text-xs">
          {[
            { id: 'all', label: 'Combined View' },
            { id: 'prep', label: 'Preparation Timeline' },
            { id: 'event_day', label: 'Event-Day Agenda' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setView(tab.id as typeof view)}
              className={cn(
                'rounded-lg px-3 py-1.5 font-medium transition',
                view === tab.id ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {scheduleIssues.length > 0 && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            Schedule / Timeline Warnings ({scheduleIssues.length})
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {scheduleIssues.map((issue) => (
              <li key={issue.id}>{issue.message}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Preparation Tasks */}
      {(view === 'all' || view === 'prep') && (
        <div className="glass-panel rounded-2xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <CalendarClock className="h-5 w-5 text-violet-400" />
              Preparation Timeline ({mastermind.preparationTasks.length} tasks)
            </h2>
            <span className="font-mono text-xs text-slate-400">Click task to toggle completion</span>
          </div>

          <div className="space-y-3">
            {mastermind.preparationTasks.map((task) => {
              const isDone = task.status === 'completed';
              return (
                <div
                  key={task.id}
                  onClick={() => onToggleTaskStatus(task.id)}
                  className={cn(
                    'cursor-pointer rounded-xl border p-4 transition',
                    isDone
                      ? 'border-emerald-500/30 bg-emerald-500/5 opacity-80'
                      : 'border-slate-800 bg-[#101525] hover:border-slate-700'
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-3">
                      {isDone ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                      ) : (
                        <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
                      )}
                      <div>
                        <div className={cn('text-sm font-semibold', isDone ? 'line-through text-slate-400' : 'text-white')}>
                          {task.title}
                        </div>
                        <p className="mt-1 text-xs text-slate-400">{task.description}</p>
                        {task.dependencies.length > 0 && (
                          <div className="mt-2 font-mono text-[11px] text-slate-500">
                            Depends on: {task.dependencies.join(', ')}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-lg border border-slate-700 bg-[#080B14] px-2.5 py-1 font-mono text-[11px] text-cyan-300">
                        Due {formatDisplayDate(task.deadline)}
                      </span>
                      <span
                        className={cn(
                          'rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase',
                          PRIORITY_BADGE[task.priority] || PRIORITY_BADGE.medium
                        )}
                      >
                        {task.priority}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Event-Day Chronological Agenda */}
      {(view === 'all' || view === 'event_day') && (
        <div className="glass-panel rounded-2xl p-6">
          <h2 className="mb-5 flex items-center gap-2 text-base font-semibold text-white">
            <Clock className="h-5 w-5 text-cyan-400" />
            Event-Day Chronological Agenda
          </h2>

          <div className="relative space-y-4 border-l-2 border-slate-800 pl-6">
            {mastermind.eventSchedule.map((item) => (
              <div key={item.id} className="relative rounded-xl border border-slate-800 bg-[#101525] p-4">
                <span className="absolute -left-[31px] top-5 h-3 w-3 rounded-full border-2 border-[#080B14] bg-cyan-400" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-cyan-300">
                    {item.startTime} – {item.endTime}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                      <MapPin className="h-3 w-3 text-violet-400" />
                      {item.locationOrTrack}
                    </span>
                    {item.isOutdoor && (
                      <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                        Outdoor
                      </span>
                    )}
                  </div>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-white">{item.title}</h3>
                <p className="mt-1 text-xs text-slate-400">{item.description}</p>
                <div className="mt-2 font-mono text-[11px] text-slate-500">
                  Owner: {item.ownerRole}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
