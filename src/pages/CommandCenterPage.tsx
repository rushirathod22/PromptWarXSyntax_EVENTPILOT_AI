import React, { useState, lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import {
  Brain,
  Wrench,
  ShieldCheck,
  CheckCircle2,
  AlertOctagon,
  RefreshCw,
  Clock,
  FileText,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Users,
  Calendar,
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

const EventPilotUniverse = lazy(() =>
  import('../components/three/EventPilotUniverse').then((m) => ({ default: m.EventPilotUniverse }))
);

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

function friendlyStageLabel(stage: WorkflowStage): string {
  switch (stage) {
    case 'IDLE':
      return 'Ready to start';
    case 'GENERATING':
      return 'Analyzing event timeline';
    case 'PLANNING':
      return 'Mastermind is creating your schedule';
    case 'EXECUTING':
      return 'Workhorse is building budget & checklist';
    case 'AUDITING':
      return "Devil's Advocate is reviewing the plan";
    case 'REVISION REQUESTED':
      return 'Issue found — requesting revision';
    case 'REVISING':
      return 'Updating plan to fix issues';
    case 'RE-AUDITING':
      return "Devil's Advocate is re-checking";
    case 'VALIDATED':
      return 'All checks passed';
    case 'NEEDS ATTENTION':
      return 'Needs your review';
    case 'COMPLETED':
      return 'Planning complete';
    case 'ERROR':
      return 'Needs attention';
  }
}

function getStatusPill(status: AgentCardStatus): { label: string; cls: string } {
  switch (status) {
    case 'IDLE':
      return { label: 'Waiting', cls: 'bg-white text-[#9B929E] border-[#F0E3EA]' };
    case 'THINKING':
      return { label: 'Thinking', cls: 'bg-white text-[#9274C9] border-[#D9CCF2]' };
    case 'WORKING':
      return { label: 'Working', cls: 'bg-white text-[#D85B91] border-[#F6D3E1]' };
    case 'REVIEWING':
      return { label: 'Reviewing', cls: 'bg-white text-[#AD761D] border-[#F2DFB6]' };
    case 'REJECTED':
      return { label: 'Requested Fix', cls: 'bg-[#FDECEC] text-[#C34B55] border-[#F6C8CD]' };
    case 'REVISING':
      return { label: 'Revising', cls: 'bg-[#EEE7FA] text-[#9274C9] border-[#D9CCF2]' };
    case 'APPROVED':
    case 'COMPLETED':
      return { label: 'Completed', cls: 'bg-[#E8F8EF] text-[#218653] border-[#BBE7CE]' };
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
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const stageIndex = STAGE_ORDER.indexOf(stage);
  const progressPct =
    stage === 'COMPLETED' || stage === 'VALIDATED' || stage === 'NEEDS ATTENTION'
      ? 100
      : stageIndex >= 0
        ? Math.round(((stageIndex + 1) / STAGE_ORDER.length) * 100)
        : 5;

  const prepTasks = plan?.mastermind.preparationTasks ?? partialMastermind?.preparationTasks ?? [];
  const completedTasks = prepTasks.filter((t) => t.status === 'completed').length;
  const remainingTasks = Math.max(0, prepTasks.length - completedTasks);

  const lastHandoff = handoffs[handoffs.length - 1];
  const isMtoW = stage === 'EXECUTING' || (lastHandoff?.from === 'mastermind' && lastHandoff?.to === 'workhorse');
  const isWtoD = stage === 'AUDITING' || stage === 'RE-AUDITING';
  const isRevision = stage === 'REVISION REQUESTED' || stage === 'REVISING';

  let handoffBanner = 'Your three AI specialists are ready to collaborate.';
  if (stage === 'PLANNING') handoffBanner = 'Mastermind is organizing your event schedule and task deadlines.';
  else if (stage === 'EXECUTING') handoffBanner = 'Mastermind has completed your event schedule. Workhorse is now calculating the budget.';
  else if (stage === 'AUDITING') handoffBanner = "Devil's Advocate is reviewing the expense allocation and schedule.";
  else if (isRevision) handoffBanner = 'An issue was detected. The responsible specialist is revising the plan.';
  else if (stage === 'RE-AUDITING') handoffBanner = "Devil's Advocate is re-checking the revised output.";
  else if (plan?.finalStatus === 'VALIDATED') handoffBanner = 'All mandatory checks passed. Your event plan is ready.';
  else if (plan?.finalStatus === 'NEEDS ATTENTION') handoffBanner = 'Planning finished with items that need your review.';

  return (
    <div className="space-y-8">
      {/* Friendly Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#342B3A] sm:text-3xl">
            Your Event Planning Workspace
          </h1>
          <p className="mt-1 text-sm text-[#756B78]">
            Your three AI specialists are working together to prepare and verify your event.
          </p>
        </div>

        {plan && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => onNavigate('budget')}
              className="rounded-xl border border-[#F0E3EA] bg-white px-4 py-2 text-xs font-semibold text-[#342B3A] transition hover:border-[#D85B91]"
            >
              View Budget
            </button>
            <button
              onClick={() => onNavigate('audit')}
              className="rounded-xl border border-[#F0E3EA] bg-white px-4 py-2 text-xs font-semibold text-[#342B3A] transition hover:border-[#D85B91]"
            >
              Quality Report
            </button>
            <button
              onClick={() => onNavigate('final-plan')}
              className="cta-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition"
            >
              <FileText className="h-3.5 w-3.5" />
              Final Event Plan
            </button>
          </div>
        )}
      </div>

      {/* Friendly Error Banner */}
      {error && (
        <div className="rounded-3xl border border-[#F6C8CD] bg-[#FDECEC] p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-[#C34B55]" />
              <div>
                <h2 className="text-sm font-bold text-[#C34B55]">Unable to reach AI planning service</h2>
                <p className="mt-1 text-xs text-[#342B3A]">{error}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#F6C8CD] bg-white px-3.5 py-2 text-xs font-semibold text-[#C34B55] hover:bg-[#FFF8FA]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Live AI
              </button>
              <button
                onClick={onSwitchToDemo}
                className="rounded-xl bg-[#FFF5DF] px-3.5 py-2 text-xs font-semibold text-[#AD761D] hover:brightness-95"
              >
                Use Demo Mode (Simulated)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOP 3D SIGNATURE VISUALIZATION: THE EVENTPILOT UNIVERSE */}
      <Suspense
        fallback={
          <div className="flex h-72 items-center justify-center rounded-3xl border border-[#F0E3EA] bg-[#FFF8FA] text-xs font-medium text-[#756B78] sm:h-80">
            Loading 3D EventPilot Universe...
          </div>
        }
      >
        <EventPilotUniverse
          stage={stage}
          mastermindStatus={agentStates.mastermind.status}
          workhorseStatus={agentStates.workhorse.status}
          auditorStatus={agentStates.devils_advocate.status}
          mastermindTask={agentStates.mastermind.task}
          workhorseTask={agentStates.workhorse.task}
          auditorTask={agentStates.devils_advocate.task}
          isValidated={plan?.finalStatus === 'VALIDATED'}
          lastRevisionTarget={
            lastHandoff?.from === 'devils_advocate' &&
            (lastHandoff.to === 'mastermind' || lastHandoff.to === 'workhorse')
              ? lastHandoff.to
              : null
          }
        />
      </Suspense>

      {/* TOP SUMMARY CARDS */}
      <div className="grid gap-5 md:grid-cols-3">
        {/* Card 1: Event Overview */}
        <div className="saas-card rounded-3xl p-6">
          <div className="text-xs font-semibold text-[#9B929E]">Event Overview</div>
          {input ? (
            <div className="mt-3 space-y-2.5">
              <div className="text-lg font-bold text-[#342B3A]">{input.eventType}</div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#756B78]">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[#D85B91]" />
                  {formatDisplayDate(input.eventDate)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-[#9274C9]" />
                  {input.guestCount} guests
                </span>
              </div>
              <div className="pt-1 text-sm font-semibold text-[#342B3A]">
                Budget: <span className="text-[#B94D7A]">{formatINR(input.budget)}</span>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-[#756B78]">Start a new event to see overview details.</p>
          )}
        </div>

        {/* Card 2: Planning Progress */}
        <div className="saas-card rounded-3xl p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#9B929E]">Planning Progress</span>
            <span className="text-xs font-bold text-[#B94D7A]">{progressPct}%</span>
          </div>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#FCE4ED]">
            <motion.div
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.4 }}
              className="cta-gradient h-full rounded-full"
            />
          </div>
          <div className="mt-3 text-sm font-semibold text-[#342B3A]">
            {friendlyStageLabel(stage)}
          </div>
          <div className="mt-1 text-xs text-[#756B78]">
            {prepTasks.length > 0
              ? `${completedTasks} tasks completed • ${remainingTasks} remaining`
              : 'Tasks will appear as Mastermind finishes.'}
          </div>
        </div>

        {/* Card 3: Plan Validation */}
        <div className="saas-card rounded-3xl p-6">
          <div className="text-xs font-semibold text-[#9B929E]">Plan Validation</div>
          {plan ? (
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#756B78]">Audit Status</span>
                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5 font-semibold',
                    plan.finalStatus === 'VALIDATED'
                      ? 'bg-[#E8F8EF] text-[#218653]'
                      : 'bg-[#FFF5DF] text-[#AD761D]'
                  )}
                >
                  {plan.finalStatus === 'VALIDATED' ? 'Verified' : 'Needs Attention'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#756B78]">Budget Check</span>
                <span className={plan.validation.budgetValid ? 'font-semibold text-[#218653]' : 'font-semibold text-[#C34B55]'}>
                  {plan.validation.budgetValid ? 'Within Limit' : 'Overrun'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#756B78]">Schedule Check</span>
                <span className={plan.validation.scheduleValid ? 'font-semibold text-[#218653]' : 'font-semibold text-[#C34B55]'}>
                  {plan.validation.scheduleValid ? 'No Conflicts' : 'Needs Fix'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#756B78]">Outstanding Issues</span>
                <span className="font-semibold text-[#342B3A]">
                  {plan.devilsAdvocate.unresolvedIssues.length}
                </span>
              </div>
            </div>
          ) : (
            <div className="mt-3 text-sm text-[#756B78]">
              Validation results will appear once Devil&apos;s Advocate completes the audit.
            </div>
          )}
        </div>
      </div>

      {/* VISUAL AGENT COLLABORATION SECTION */}
      <section className="saas-card rounded-3xl p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#342B3A]">AI Specialist Collaboration</h2>
            <p className="mt-0.5 text-sm text-[#756B78]">{handoffBanner}</p>
          </div>
          {plan && plan.roundsExecuted > 0 && (
            <span className="rounded-full bg-[#FFF5DF] px-3 py-1 text-xs font-semibold text-[#AD761D]">
              {plan.roundsExecuted} correction round{plan.roundsExecuted > 1 ? 's' : ''} completed
            </span>
          )}
        </div>

        {/* Horizontal 3-Agent Layout on Desktop, Single-Column on Mobile */}
        <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-11">
          {/* AGENT 1: MASTERMIND */}
          <div className="lg:col-span-3">
            <SpecialistCard
              name="Mastermind"
              role="Your Event Strategist"
              description="I organize your event into manageable tasks and create a realistic schedule."
              theme="lavender"
              icon={Brain}
              status={agentStates.mastermind.status}
              currentActivity={agentStates.mastermind.task}
              highlights={
                partialMastermind
                  ? [
                      `${partialMastermind.preparationTasks.length} preparation tasks`,
                      `${partialMastermind.eventSchedule.length} event-day sessions`,
                      `${partialMastermind.milestones.length} key milestones`,
                    ]
                  : ['Preparing task breakdown & schedule']
              }
            />
          </div>

          {/* Animated Curved Connector 1 -> 2 */}
          <div className="hidden items-center justify-center lg:flex lg:col-span-1">
            <CurvedConnector active={isMtoW} color="#9274C9" />
          </div>

          {/* AGENT 2: WORKHORSE */}
          <div className="lg:col-span-3">
            <SpecialistCard
              name="Workhorse"
              role="Your Execution Manager"
              description="I organize the budget, estimate expenses and prepare your event checklist."
              theme="pink"
              icon={Wrench}
              status={agentStates.workhorse.status}
              currentActivity={agentStates.workhorse.task}
              highlights={
                partialWorkhorse
                  ? [
                      `${formatINR(partialWorkhorse.totalAllocated)} allocated`,
                      `${partialWorkhorse.budgetCategories.length} expense categories`,
                      `${partialWorkhorse.checklist.length} checklist items`,
                    ]
                  : ['Waiting for strategy to build budget']
              }
            />
          </div>

          {/* Animated Curved Connector 2 <-> 3 */}
          <div className="hidden items-center justify-center lg:flex lg:col-span-1">
            <CurvedConnector active={isWtoD || isRevision} reverse={isRevision} color={isRevision ? '#C34B55' : '#D85B91'} />
          </div>

          {/* AGENT 3: DEVIL'S ADVOCATE */}
          <div className="lg:col-span-3">
            <SpecialistCard
              name="Devil's Advocate"
              role="Your Quality Checker"
              description="I independently check the plan for mistakes, budget problems and scheduling risks."
              theme="peach"
              icon={ShieldCheck}
              status={agentStates.devils_advocate.status}
              currentActivity={agentStates.devils_advocate.task}
              highlights={
                partialAudit
                  ? [
                      `${partialAudit.issues.length} issue(s) reviewed`,
                      `${partialAudit.acceptedItems.length} verified checks`,
                      `Audit: ${partialAudit.auditStatus.replace('_', ' ')}`,
                    ]
                  : ['Standing by for independent review']
              }
            />
          </div>
        </div>

        {/* Reality-Check Negotiation Callout if Revisions Occurred */}
        {plan && plan.correctionHistory.length > 0 && (
          <div className="mt-6 rounded-2xl border border-[#F2DFB6] bg-[#FFF5DF]/70 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#AD761D]">
              <Sparkles className="h-4 w-4" />
              Reality-Check Negotiation Applied
            </div>
            <div className="mt-2 space-y-2">
              {plan.correctionHistory.map((corr) => (
                <div
                  key={`${corr.round}_${corr.responsibleAgent}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 text-xs"
                >
                  <div className="text-[#342B3A]">
                    <span className="font-semibold">Round {corr.round}:</span> {corr.reason}
                  </div>
                  <div className="flex items-center gap-2 font-medium">
                    <span className="text-[#C34B55]">{corr.beforeSummary}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#9B929E]" />
                    <span className="text-[#218653]">{corr.afterSummary}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* HUMAN-FRIENDLY ACTIVITY TIMELINE */}
      <section className="saas-card rounded-3xl p-6 sm:p-8">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#342B3A]">What is happening with your event?</h2>
            <p className="text-xs text-[#756B78]">
              Live plain-language updates from your three AI specialists.
            </p>
          </div>
          <span className="rounded-full bg-[#FFF0F5] px-3 py-1 text-xs font-semibold text-[#B94D7A]">
            {activityLog.length} updates
          </span>
        </div>

        {activityLog.length === 0 ? (
          <div className="rounded-2xl bg-[#FFF8FA] py-12 text-center text-sm text-[#756B78]">
            Launch an event from the wizard to watch your AI team collaborate step-by-step.
          </div>
        ) : (
          <div className="space-y-3">
            {activityLog.map((item) => {
              const isExpanded = expandedLogId === item.id;
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-2xl border border-[#F0E3EA] bg-[#FFF8FA]/60 p-4 transition hover:bg-white"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
                          item.actor === 'mastermind'
                            ? 'bg-[#EEE7FA] text-[#9274C9]'
                            : item.actor === 'workhorse'
                              ? 'bg-[#FCE4ED] text-[#D85B91]'
                              : item.actor === 'devils_advocate'
                                ? 'bg-[#FFF5DF] text-[#AD761D]'
                                : 'bg-[#E8F8EF] text-[#218653]'
                        )}
                      >
                        {item.actor === 'mastermind' ? (
                          <Brain className="h-4 w-4" />
                        ) : item.actor === 'workhorse' ? (
                          <Wrench className="h-4 w-4" />
                        ) : item.actor === 'devils_advocate' ? (
                          <ShieldCheck className="h-4 w-4" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-[#342B3A]">{item.title}</div>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#756B78]">{item.detail}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs text-[#9B929E]">
                        <Clock className="h-3 w-3" />
                        {item.timestamp}
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpandedLogId(isExpanded ? null : item.id)}
                        className="rounded-lg p-1 text-[#9B929E] hover:bg-[#FCE4ED] hover:text-[#B94D7A]"
                        aria-label="Toggle technical details"
                      >
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-3 rounded-xl border border-[#F0E3EA] bg-white p-3 font-mono text-[11px] text-[#756B78]">
                      Actor: {item.actor} • Type: {item.type} • Event ID: {item.id}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

interface SpecialistCardProps {
  name: string;
  role: string;
  description: string;
  theme: 'lavender' | 'pink' | 'peach';
  icon: React.ComponentType<{ className?: string }>;
  status: AgentCardStatus;
  currentActivity: string;
  highlights: string[];
}

const SpecialistCard: React.FC<SpecialistCardProps> = ({
  name,
  role,
  description,
  theme,
  icon: Icon,
  status,
  currentActivity,
  highlights,
}) => {
  const isActive = status === 'THINKING' || status === 'WORKING' || status === 'REVIEWING' || status === 'REVISING';
  const pill = getStatusPill(status);

  const surface =
    theme === 'lavender'
      ? 'bg-[#EEE7FA]/65 border-[#D9CCF2]'
      : theme === 'pink'
        ? 'bg-[#FFF0F5] border-[#F6D3E1]'
        : 'bg-[#FFF5DF]/80 border-[#F2DFB6]';

  const iconColor =
    theme === 'lavender' ? 'text-[#9274C9]' : theme === 'pink' ? 'text-[#D85B91]' : 'text-[#AD761D]';

  return (
    <motion.div
      animate={isActive ? { scale: [1, 1.01, 1] } : { scale: 1 }}
      transition={isActive ? { duration: 2, repeat: Infinity, ease: 'easeInOut' } : undefined}
      className={cn(
        'flex h-full flex-col justify-between rounded-3xl border p-5 transition',
        surface,
        isActive && 'ring-2 ring-[#D85B91]/40 shadow-md'
      )}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className={cn('flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-sm', iconColor)}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#342B3A]">{name}</h3>
              <div className="text-xs font-medium text-[#756B78]">{role}</div>
            </div>
          </div>
          <span className={cn('rounded-full border px-2.5 py-0.5 text-[11px] font-semibold', pill.cls)}>
            {pill.label}
          </span>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[#756B78]">{description}</p>

        <div className="mt-4 rounded-2xl bg-white/90 p-3 text-xs font-medium text-[#342B3A]">
          {currentActivity}
        </div>
      </div>

      <ul className="mt-4 space-y-1 border-t border-black/5 pt-3 text-xs text-[#756B78]">
        {highlights.map((h, i) => (
          <li key={i} className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#D85B91]" />
            <span>{h}</span>
          </li>
        ))}
      </ul>
    </motion.div>
  );
};

const CurvedConnector: React.FC<{ active: boolean; reverse?: boolean; color: string }> = ({
  active,
  reverse,
  color,
}) => (
  <div className="relative flex w-full items-center justify-center">
    <svg viewBox="0 0 60 32" className="h-8 w-full overflow-visible" aria-hidden="true">
      <path
        d="M 2 16 Q 30 2 58 16"
        fill="none"
        stroke={active ? color : '#E5D7DF'}
        strokeWidth="2.5"
        strokeDasharray={active ? 'none' : '4 4'}
      />
      {active && (
        <motion.circle
          r="4"
          fill={color}
          initial={{ offsetDistance: reverse ? '100%' : '0%' }}
          animate={{ offsetDistance: reverse ? '0%' : '100%' }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
          style={{ offsetPath: 'path("M 2 16 Q 30 2 58 16")' }}
        />
      )}
    </svg>
  </div>
);
