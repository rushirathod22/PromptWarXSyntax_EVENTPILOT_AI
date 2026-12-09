import React from 'react';
import { motion } from 'framer-motion';
import {
  Brain,
  Wrench,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  AlertOctagon,
  RefreshCw,
  Clock,
  Activity,
  FileText,
  Sparkles,
} from 'lucide-react';
import type {
  AgentRole,
  AgentCardStatus,
  WorkflowStage,
  AgentHandoff,
  ActivityLogEntry,
  OrchestrationResult,
  EventInput,
  MastermindOutput,
  WorkhorseOutput,
  DevilsAdvocateOutput,
} from '../types';
import { formatINR, formatDisplayDate, cn } from '../utils/formatters';
import type { AppScreen } from '../components/layout/AppShell';

interface CommandCenterPageProps {
  input: EventInput | null;
  stage: WorkflowStage;
  agentStates: Record<AgentRole, { status: AgentCardStatus; task: string }>;
  handoffs: AgentHandoff[];
  activityLog: ActivityLogEntry[];
  partialMastermind: MastermindOutput | null;
  partialWorkhorse: WorkhorseOutput | null;
  partialAudit: DevilsAdvocateOutput | null;
  plan: OrchestrationResult | null;
  error: string | null;
  onRetry: () => void;
  onSwitchToDemo: () => void;
  onNavigate: (screen: AppScreen) => void;
}

const STAGE_ORDER: WorkflowStage[] = [
  'GENERATING',
  'PLANNING',
  'EXECUTING',
  'AUDITING',
  'REVISION REQUESTED',
  'REVISING',
  'RE-AUDITING',
  'COMPLETED',
];

function getStatusBadgeClass(status: AgentCardStatus): string {
  switch (status) {
    case 'IDLE':
      return 'border-slate-700 bg-slate-800/60 text-slate-400';
    case 'THINKING':
    case 'WORKING':
      return 'border-blue-500/40 bg-blue-500/15 text-blue-300';
    case 'REVIEWING':
      return 'border-amber-500/40 bg-amber-500/15 text-amber-300';
    case 'REJECTED':
      return 'border-rose-500/50 bg-rose-500/20 text-rose-300';
    case 'REVISING':
      return 'border-violet-500/50 bg-violet-500/20 text-violet-300';
    case 'APPROVED':
    case 'COMPLETED':
      return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
  }
}

export const CommandCenterPage: React.FC<CommandCenterPageProps> = ({
  input,
  stage,
  agentStates,
  handoffs,
  activityLog,
  partialMastermind,
  partialWorkhorse,
  partialAudit,
  plan,
  error,
  onRetry,
  onSwitchToDemo,
  onNavigate,
}) => {
  const lastHandoff = handoffs[handoffs.length - 1];
  const stageIndex = STAGE_ORDER.indexOf(stage);
  const progressPct =
    stage === 'COMPLETED' || stage === 'VALIDATED' || stage === 'NEEDS ATTENTION'
      ? 100
      : stageIndex >= 0
        ? Math.round(((stageIndex + 1) / STAGE_ORDER.length) * 100)
        : 10;

  const isMastermindToWorkhorseActive =
    lastHandoff?.from === 'mastermind' && lastHandoff?.to === 'workhorse' && stage === 'EXECUTING';
  const isWorkhorseToAuditorActive =
    lastHandoff?.from === 'workhorse' && lastHandoff?.to === 'devils_advocate' && (stage === 'AUDITING' || stage === 'RE-AUDITING');
  const isRejectionActive =
    lastHandoff?.from === 'devils_advocate' && (stage === 'REVISION REQUESTED' || stage === 'REVISING');

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Agent Command Center</h1>
          <p className="mt-1 text-sm text-slate-400">
            Real-time multi-agent orchestration, handoffs, and Reality-Check negotiation.
          </p>
        </div>

        {plan && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => onNavigate('budget')}
              className="rounded-xl border border-slate-700 bg-[#151D30] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-blue-500/40 hover:text-white"
            >
              View Budget
            </button>
            <button
              onClick={() => onNavigate('audit')}
              className="rounded-xl border border-slate-700 bg-[#151D30] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-amber-500/40 hover:text-white"
            >
              Audit Report
            </button>
            <button
              onClick={() => onNavigate('final-plan')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:from-violet-500 hover:to-blue-500"
            >
              <FileText className="h-3.5 w-3.5" />
              Final Verified Plan
            </button>
          </div>
        )}
      </div>

      {/* Error State Banner */}
      {error && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertOctagon className="mt-0.5 h-5 w-5 text-rose-400" />
              <div>
                <h3 className="text-sm font-semibold text-rose-200">AI Orchestration Error</h3>
                <p className="mt-1 text-xs text-rose-300/90">{error}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-500/20 px-3 py-1.5 text-xs font-semibold text-rose-100 hover:bg-rose-500/30"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Live AI
              </button>
              <button
                onClick={onSwitchToDemo}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-200 ring-1 ring-amber-500/40 hover:bg-amber-500/30"
              >
                Run Demo Mode (Simulated)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3-Column Command Center Workspace */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* LEFT: Event Overview & Workflow Stage */}
        <div className="space-y-4 xl:col-span-3">
          <div className="glass-panel rounded-2xl p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Event Overview
            </div>
            {input ? (
              <div className="mt-3 space-y-2.5 text-sm">
                <div>
                  <div className="text-xs text-slate-400">Event Type</div>
                  <div className="font-semibold text-white">{input.eventType}</div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <div className="text-xs text-slate-400">Date</div>
                    <div className="font-mono text-xs text-slate-200">
                      {formatDisplayDate(input.eventDate)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Guests</div>
                    <div className="font-mono text-xs text-slate-200">{input.guestCount}</div>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Budget Ceiling</div>
                  <div className="font-mono text-base font-bold text-emerald-400">
                    {formatINR(input.budget)}
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-500">No event launched yet.</p>
            )}
          </div>

          {/* Workflow Stage Progress */}
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Workflow Stage
              </span>
              <span className="font-mono text-xs font-semibold text-violet-300">{progressPct}%</span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <motion.div
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.35 }}
                className="h-full bg-gradient-to-r from-violet-500 via-blue-500 to-emerald-400"
              />
            </div>

            <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-violet-200">
              <Sparkles className="h-3.5 w-3.5 text-violet-400" />
              {stage}
            </div>

            {plan && (
              <div className="mt-4 space-y-1.5 border-t border-slate-800 pt-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Final Status</span>
                  <span
                    className={cn(
                      'font-semibold',
                      plan.finalStatus === 'VALIDATED' ? 'text-emerald-400' : 'text-amber-400'
                    )}
                  >
                    {plan.finalStatus}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Correction Rounds</span>
                  <span className="font-mono text-slate-200">{plan.roundsExecuted}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* CENTER: Three Agent Cards + Animated Handoff Connectors */}
        <div className="space-y-4 xl:col-span-5">
          {/* Mastermind Card */}
          <AgentCard
            name="MASTERMIND"
            role="Chief Event Strategist"
            accent="violet"
            icon={Brain}
            status={agentStates.mastermind.status}
            currentTask={agentStates.mastermind.task}
            summary={
              partialMastermind
                ? `${partialMastermind.preparationTasks.length} prep tasks • ${partialMastermind.eventSchedule.length} schedule blocks (${partialMastermind.planningMode})`
                : 'Awaiting initialization...'
            }
          />

          {/* Connector 1 -> 2 */}
          <HandoffConnector
            active={isMastermindToWorkhorseActive}
            label={
              isMastermindToWorkhorseActive
                ? 'Handoff: Strategy & Timeline → Workhorse'
                : 'Mastermind → Workhorse'
            }
            tone="blue"
          />

          {/* Workhorse Card */}
          <AgentCard
            name="WORKHORSE"
            role="Event Execution Manager"
            accent="blue"
            icon={Wrench}
            status={agentStates.workhorse.status}
            currentTask={agentStates.workhorse.task}
            summary={
              partialWorkhorse
                ? `${formatINR(partialWorkhorse.totalAllocated)} allocated • ${partialWorkhorse.checklist.length} checklist items`
                : 'Waiting for Mastermind strategy...'
            }
          />

          {/* Connector 2 <-> 3 */}
          <HandoffConnector
            active={isWorkhorseToAuditorActive || isRejectionActive}
            label={
              isRejectionActive
                ? `Rejection Signal: ${lastHandoff?.reason.slice(0, 65)}...`
                : isWorkhorseToAuditorActive
                  ? "Handoff: Budget & Checklist → Devil's Advocate"
                  : "Workhorse ↔ Devil's Advocate"
            }
            tone={isRejectionActive ? 'amber' : 'cyan'}
            reverse={isRejectionActive}
          />

          {/* Devil's Advocate Card */}
          <AgentCard
            name="DEVIL'S ADVOCATE"
            role="Independent Event Auditor"
            accent="amber"
            icon={ShieldAlert}
            status={agentStates.devils_advocate.status}
            currentTask={agentStates.devils_advocate.task}
            summary={
              partialAudit
                ? `${partialAudit.issues.length} issue(s) flagged • Status: ${partialAudit.auditStatus.toUpperCase()}`
                : 'Standing by for independent audit...'
            }
          />
        </div>

        {/* RIGHT: Live Activity Feed & Correction History */}
        <div className="space-y-4 xl:col-span-4">
          {/* Correction / Reality-Check Highlight */}
          {plan && plan.correctionHistory.length > 0 && (
            <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                <CheckCircle2 className="h-4 w-4" />
                Reality-Check Negotiation Executed
              </div>
              {plan.correctionHistory.map((corr) => (
                <div key={corr.round} className="mt-2.5 rounded-xl bg-[#080B14]/70 p-3 text-xs">
                  <div className="flex items-center justify-between font-mono text-[11px] text-amber-300">
                    <span>Round {corr.round} • {corr.responsibleAgent.toUpperCase()}</span>
                    <span>{corr.resolved ? 'RESOLVED' : 'OPEN'}</span>
                  </div>
                  <p className="mt-1 text-slate-300">{corr.reason}</p>
                  <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-800 pt-2 font-mono text-[11px]">
                    <div className="text-rose-300">Before: {corr.beforeSummary}</div>
                    <div className="text-emerald-300">After: {corr.afterSummary}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Live Activity Feed */}
          <div className="glass-panel flex max-h-[540px] flex-col rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Activity className="h-4 w-4 text-cyan-400" />
                Live Agent Activity Feed
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                {activityLog.length} events
              </span>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
              {activityLog.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  Launch an event from the wizard to observe real-time agent execution logs.
                </div>
              ) : (
                activityLog.map((item) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={cn(
                      'rounded-xl border p-3 text-xs',
                      item.type === 'error'
                        ? 'border-rose-500/35 bg-rose-500/10'
                        : item.type === 'success'
                          ? 'border-emerald-500/35 bg-emerald-500/10'
                          : item.type === 'warning'
                            ? 'border-amber-500/35 bg-amber-500/10'
                            : item.type === 'handoff'
                              ? 'border-violet-500/35 bg-violet-500/10'
                              : 'border-slate-800 bg-[#101525]'
                    )}
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                      <span className="uppercase">{item.actor.replace('_', "'s ")}</span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {item.timestamp}
                      </span>
                    </div>
                    <div className="mt-1 font-semibold text-white">{item.title}</div>
                    <p className="mt-0.5 leading-relaxed text-slate-300">{item.detail}</p>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface AgentCardProps {
  name: string;
  role: string;
  accent: 'violet' | 'blue' | 'amber';
  icon: React.ComponentType<{ className?: string }>;
  status: AgentCardStatus;
  currentTask: string;
  summary: string;
}

const AgentCard: React.FC<AgentCardProps> = ({
  name,
  role,
  accent,
  icon: Icon,
  status,
  currentTask,
  summary,
}) => {
  const isActive = status === 'WORKING' || status === 'THINKING' || status === 'REVIEWING' || status === 'REVISING';
  const borderClass =
    accent === 'violet'
      ? isActive
        ? 'border-violet-500 shadow-lg shadow-violet-500/20'
        : 'border-violet-500/30'
      : accent === 'blue'
        ? isActive
          ? 'border-blue-500 shadow-lg shadow-blue-500/20'
          : 'border-blue-500/30'
        : isActive
          ? 'border-amber-500 shadow-lg shadow-amber-500/20'
          : 'border-amber-500/30';

  const iconBg =
    accent === 'violet'
      ? 'bg-violet-500/20 text-violet-400'
      : accent === 'blue'
        ? 'bg-blue-500/20 text-blue-400'
        : 'bg-amber-500/20 text-amber-400';

  return (
    <motion.div
      layout
      className={cn('glass-panel rounded-2xl border p-4 transition-all', borderClass)}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className={cn('relative flex h-10 w-10 items-center justify-center rounded-xl', iconBg)}>
            <Icon className="h-5 w-5" />
            {isActive && (
              <span className="absolute -right-1 -top-1 flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-current" />
              </span>
            )}
          </div>
          <div>
            <div className="text-sm font-bold text-white">{name}</div>
            <div className="text-xs text-slate-400">{role}</div>
          </div>
        </div>
        <span
          className={cn(
            'rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider',
            getStatusBadgeClass(status)
          )}
        >
          {status}
        </span>
      </div>

      <div className="mt-3 rounded-xl bg-[#080B14]/70 px-3 py-2 text-xs text-slate-200">
        {currentTask}
      </div>
      <div className="mt-2 font-mono text-[11px] text-slate-400">{summary}</div>
    </motion.div>
  );
};

const HandoffConnector: React.FC<{
  active: boolean;
  label: string;
  tone: 'blue' | 'cyan' | 'amber';
  reverse?: boolean;
}> = ({ active, label, tone, reverse }) => {
  const dotColor =
    tone === 'amber' ? 'bg-amber-400' : tone === 'cyan' ? 'bg-cyan-400' : 'bg-blue-400';

  return (
    <div className="flex items-center gap-3 px-4 py-0.5">
      <div className="relative h-6 w-0.5 bg-slate-700">
        {active && (
          <motion.div
            animate={{ y: reverse ? ['100%', '0%'] : ['0%', '100%'] }}
            transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
            className={cn('absolute -left-1 h-2.5 w-2.5 rounded-full', dotColor)}
          />
        )}
      </div>
      <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
        <ArrowRight className={cn('h-3.5 w-3.5', reverse && 'rotate-180 text-amber-400')} />
        <span className={active ? 'text-slate-200' : ''}>{label}</span>
      </div>
    </div>
  );
};
