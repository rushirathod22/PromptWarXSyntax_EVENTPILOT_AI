import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarClock, CheckCircle2, Circle, Clock, MapPin, AlertTriangle } from 'lucide-react';
import type { OrchestrationResult } from '../types';
import { formatDisplayDate, cn } from '../utils/formatters';

interface SchedulePageProps {
  plan: OrchestrationResult;
  onToggleTaskStatus: (taskId: string) => void;
}

const PRIORITY_BADGE: Record<string, string> = {
  critical: 'bg-[#FDECEC] text-[#C34B55]',
  high: 'bg-[#FFF5DF] text-[#AD761D]',
  medium: 'bg-[#EEE7FA] text-[#9274C9]',
  low: 'bg-[#FFF0F5] text-[#B94D7A]',
};

export const SchedulePage: React.FC<SchedulePageProps> = ({ plan, onToggleTaskStatus }) => {
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'completed' | 'high'>('all');
  const { mastermind, dateIntelligence, validation } = plan;

  const scheduleIssues = validation.issues.filter(
    (i) => i.category === 'schedule' || i.category === 'date' || i.category === 'dependencies'
  );

  const filteredTasks = mastermind.preparationTasks.filter((t) => {
    if (filter === 'upcoming') return t.status !== 'completed';
    if (filter === 'completed') return t.status === 'completed';
    if (filter === 'high') return t.priority === 'critical' || t.priority === 'high';
    return true;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#342B3A] sm:text-3xl">
            Your Event Timeline
          </h1>
          <p className="mt-1 text-sm text-[#756B78]">
            Everything organized from preparation to the final moment • {dateIntelligence.modeLabel} ({dateIntelligence.daysUntilEvent} days left)
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[#F0E3EA] bg-white p-1.5 text-xs">
          {[
            { id: 'all', label: 'All' },
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'completed', label: 'Completed' },
            { id: 'high', label: 'High Priority' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id as typeof filter)}
              className={cn(
                'rounded-xl px-3.5 py-1.5 font-semibold transition',
                filter === tab.id
                  ? 'bg-[#FCE4ED] text-[#B94D7A]'
                  : 'text-[#756B78] hover:text-[#342B3A]'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {scheduleIssues.length > 0 && (
        <div className="rounded-3xl border border-[#F2DFB6] bg-[#FFF5DF] p-5 text-xs text-[#AD761D]">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4" />
            Timeline Notes ({scheduleIssues.length})
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-[#342B3A]">
            {scheduleIssues.map((issue) => (
              <li key={issue.id}>{issue.message}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Preparation Timeline */}
      <div className="saas-card rounded-3xl p-6 sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#342B3A]">
            <CalendarClock className="h-5 w-5 text-[#9274C9]" />
            Preparation Tasks ({filteredTasks.length})
          </h2>
          <span className="text-xs text-[#9B929E]">Click any task to mark complete</span>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="rounded-2xl bg-[#FFF8FA] py-10 text-center text-sm text-[#756B78]">
            No tasks match the selected filter.
          </div>
        ) : (
          <div className="relative space-y-4 border-l-2 border-[#F0E3EA] pl-6">
            {filteredTasks.map((task) => {
              const isDone = task.status === 'completed';
              return (
                <motion.button
                  type="button"
                  key={task.id}
                  whileHover={{ y: -1 }}
                  onClick={() => onToggleTaskStatus(task.id)}
                  className={cn(
                    'relative block w-full rounded-2xl border p-4 text-left transition',
                    isDone
                      ? 'border-[#BBE7CE] bg-[#E8F8EF]/50'
                      : 'border-[#F0E3EA] bg-[#FFF8FA]/60 hover:border-[#D85B91]/50 hover:bg-white'
                  )}
                >
                  <span
                    className={cn(
                      'absolute -left-[31px] top-5 h-3 w-3 rounded-full border-2 border-white',
                      isDone ? 'bg-[#218653]' : 'bg-[#D85B91]'
                    )}
                  />
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {isDone ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#218653]" />
                      ) : (
                        <Circle className="mt-0.5 h-5 w-5 shrink-0 text-[#D85B91]" />
                      )}
                      <div>
                        <div className={cn('text-sm font-bold', isDone ? 'line-through text-[#756B78]' : 'text-[#342B3A]')}>
                          {task.title}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#756B78]">{task.description}</p>
                        {task.dependencies.length > 0 && (
                          <div className="mt-2 text-xs text-[#9B929E]">
                            Depends on: {task.dependencies.join(', ')}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-full border border-[#F0E3EA] bg-white px-3 py-1 text-xs font-medium text-[#756B78]">
                        Due {formatDisplayDate(task.deadline)}
                      </span>
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize',
                          PRIORITY_BADGE[task.priority] || PRIORITY_BADGE.medium
                        )}
                      >
                        {task.priority}
                      </span>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      {/* Event-Day Agenda */}
      <div className="saas-card rounded-3xl p-6 sm:p-8">
        <h2 className="mb-6 flex items-center gap-2 text-base font-bold text-[#342B3A]">
          <Clock className="h-5 w-5 text-[#D85B91]" />
          Event-Day Schedule ({formatDisplayDate(plan.input.eventDate)})
        </h2>

        <div className="relative space-y-4 border-l-2 border-[#FCE4ED] pl-6">
          {mastermind.eventSchedule.map((item) => (
            <div key={item.id} className="relative rounded-2xl border border-[#F0E3EA] bg-white p-5 shadow-xs">
              <span className="absolute -left-[31px] top-6 h-3 w-3 rounded-full border-2 border-white bg-[#9274C9]" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-[#EEE7FA] px-3 py-1 text-xs font-bold text-[#9274C9]">
                  {item.startTime} – {item.endTime}
                </span>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF8FA] px-3 py-1 text-xs font-medium text-[#756B78]">
                    <MapPin className="h-3.5 w-3.5 text-[#D85B91]" />
                    {item.locationOrTrack}
                  </span>
                  {item.isOutdoor && (
                    <span className="rounded-full bg-[#FFF5DF] px-2.5 py-0.5 text-[11px] font-semibold text-[#AD761D]">
                      Outdoor
                    </span>
                  )}
                </div>
              </div>
              <h3 className="mt-3 text-base font-bold text-[#342B3A]">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#756B78]">{item.description}</p>
              <div className="mt-2 text-xs font-medium text-[#9B929E]">
                Coordinator: {item.ownerRole}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
