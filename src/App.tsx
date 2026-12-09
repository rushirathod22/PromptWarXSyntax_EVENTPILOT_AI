import { useState, useCallback, lazy, Suspense } from 'react';
import { MotionConfig } from 'framer-motion';
import type {
  AgentCardStatus,
  AgentHandoff,
  AgentRole,
  ActivityLogEntry,
  DevilsAdvocateOutput,
  EventInput,
  MastermindOutput,
  OrchestrationResult,
  WorkhorseOutput,
  WorkflowStage,
} from './types';
import { runOrchestration } from './services/orchestrationService';
import { AppShell, type AppScreen } from './components/layout/AppShell';
import { PromptDocsModal } from './components/prompts/PromptDocsModal';
import { LandingPage } from './pages/LandingPage';
import { EventSetupPage } from './pages/EventSetupPage';
import { CommandCenterPage } from './pages/CommandCenterPage';

// Lazy-load heavy analytics & deliverable routes for fast initial bundle
const SchedulePage = lazy(() => import('./pages/SchedulePage').then((m) => ({ default: m.SchedulePage })));
const BudgetPage = lazy(() => import('./pages/BudgetPage').then((m) => ({ default: m.BudgetPage })));
const ChecklistPage = lazy(() => import('./pages/ChecklistPage').then((m) => ({ default: m.ChecklistPage })));
const AuditPage = lazy(() => import('./pages/AuditPage').then((m) => ({ default: m.AuditPage })));
const LocalVendorsPage = lazy(() =>
  import('./pages/LocalVendorsPage').then((m) => ({ default: m.LocalVendorsPage }))
);
const CrisisLabPage = lazy(() => import('./pages/CrisisLabPage').then((m) => ({ default: m.CrisisLabPage })));
const FinalPlanPage = lazy(() => import('./pages/FinalPlanPage').then((m) => ({ default: m.FinalPlanPage })));

const INITIAL_AGENT_STATES: Record<AgentRole, { status: AgentCardStatus; task: string }> = {
  mastermind: { status: 'IDLE', task: 'Standing by to strategize schedule & dependencies.' },
  workhorse: { status: 'IDLE', task: 'Standing by to allocate INR budget & build checklist.' },
  devils_advocate: { status: 'IDLE', task: 'Standing by to audit & challenge outputs.' },
};

function RouteFallback() {
  return (
    <div className="glass-panel flex h-64 items-center justify-center rounded-2xl text-xs text-slate-400">
      Loading workspace module...
    </div>
  );
}

export function App() {
  const [screen, setScreen] = useState<AppScreen>('landing');
  const [promptsOpen, setPromptsOpen] = useState(false);
  const [setupPrefill, setSetupPrefill] = useState<{
    eventType?: string;
    eventDate?: string;
    budget?: number;
    guestCount?: number;
  } | null>(null);

  const [currentInput, setCurrentInput] = useState<EventInput | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [stage, setStage] = useState<WorkflowStage>('IDLE');
  const [agentStates, setAgentStates] = useState(INITIAL_AGENT_STATES);
  const [handoffs, setHandoffs] = useState<AgentHandoff[]>([]);
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([]);
  const [partialMastermind, setPartialMastermind] = useState<MastermindOutput | null>(null);
  const [partialWorkhorse, setPartialWorkhorse] = useState<WorkhorseOutput | null>(null);
  const [partialAudit, setPartialAudit] = useState<DevilsAdvocateOutput | null>(null);
  const [plan, setPlan] = useState<OrchestrationResult | null>(null);
  const [previousPlan, setPreviousPlan] = useState<OrchestrationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const launchOrchestration = useCallback(async (input: EventInput, useDemoMode: boolean) => {
    setCurrentInput(input);
    setIsDemoMode(useDemoMode);
    setIsRunning(true);
    setError(null);
    setPlan(null);
    setPreviousPlan(null);
    setStage('GENERATING');
    setAgentStates(INITIAL_AGENT_STATES);
    setHandoffs([]);
    setActivityLog([]);
    setPartialMastermind(null);
    setPartialWorkhorse(null);
    setPartialAudit(null);
    setScreen('command-center');

    try {
      const result = await runOrchestration(
        input,
        { useDemoMode },
        {
          onStageChange: (nextStage) => setStage(nextStage),
          onAgentStatusChange: (agent, status, task) =>
            setAgentStates((prev) => ({ ...prev, [agent]: { status, task } })),
          onHandoff: (ho) => setHandoffs((prev) => [...prev, ho]),
          onActivity: (entry) => setActivityLog((prev) => [entry, ...prev]),
          onPartialUpdate: (partial) => {
            if (partial.mastermind) setPartialMastermind(partial.mastermind);
            if (partial.workhorse) setPartialWorkhorse(partial.workhorse);
            if (partial.devilsAdvocate) setPartialAudit(partial.devilsAdvocate);
          },
        }
      );
      setPlan(result);
    } catch (err) {
      setStage('ERROR');
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to execute agent orchestration. Please retry or switch to Demo Mode.'
      );
    } finally {
      setIsRunning(false);
    }
  }, []);

  const handleToggleTaskStatus = (taskId: string) => {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        mastermind: {
          ...prev.mastermind,
          preparationTasks: prev.mastermind.preparationTasks.map((t) =>
            t.id === taskId
              ? { ...t, status: t.status === 'completed' ? 'pending' : 'completed' }
              : t
          ),
        },
      };
    });
  };

  const handleToggleChecklist = (itemId: string) => {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        workhorse: {
          ...prev.workhorse,
          checklist: prev.workhorse.checklist.map((item) =>
            item.id === itemId ? { ...item, completed: !item.completed } : item
          ),
        },
      };
    });
  };

  if (screen === 'landing') {
    return (
      <MotionConfig reducedMotion="user">
        <LandingPage
          onStartPlanning={(prefill) => {
            setSetupPrefill(prefill ?? null);
            setScreen('setup');
          }}
          onOpenPrompts={() => setPromptsOpen(true)}
        />
        <PromptDocsModal open={promptsOpen} onClose={() => setPromptsOpen(false)} />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <AppShell
        activeScreen={screen}
        onNavigate={setScreen}
        plan={plan}
        isRunning={isRunning}
        isDemoMode={isDemoMode}
        onOpenPrompts={() => setPromptsOpen(true)}
      >
        {screen === 'setup' && (
          <EventSetupPage
            onLaunch={launchOrchestration}
            isRunning={isRunning}
            prefill={setupPrefill}
          />
        )}

        {screen === 'command-center' && (
          <CommandCenterPage
            input={currentInput}
            stage={stage}
            agentStates={agentStates}
            handoffs={handoffs}
            activityLog={activityLog}
            partialMastermind={partialMastermind}
            partialWorkhorse={partialWorkhorse}
            partialAudit={partialAudit}
            plan={plan}
            error={error}
            onRetry={() => currentInput && launchOrchestration(currentInput, false)}
            onSwitchToDemo={() => currentInput && launchOrchestration(currentInput, true)}
            onNavigate={setScreen}
          />
        )}

        <Suspense fallback={<RouteFallback />}>
          {screen === 'schedule' && plan && (
            <SchedulePage plan={plan} onToggleTaskStatus={handleToggleTaskStatus} />
          )}
          {screen === 'budget' && plan && <BudgetPage plan={plan} />}
          {screen === 'checklist' && plan && (
            <ChecklistPage plan={plan} onToggleChecklist={handleToggleChecklist} />
          )}
          {screen === 'local-vendors' && plan && (
            <LocalVendorsPage
              plan={plan}
              previousPlan={previousPlan}
              onUpdatePlan={(updated, preserve) => {
                if (preserve && !previousPlan) setPreviousPlan(plan);
                setPlan(updated);
              }}
              onRestorePrevious={() => {
                if (previousPlan) {
                  setPlan(previousPlan);
                  setPreviousPlan(null);
                }
              }}
            />
          )}
          {screen === 'audit' && plan && <AuditPage plan={plan} />}
          {screen === 'crisis-lab' && plan && <CrisisLabPage originalPlan={plan} />}
          {screen === 'final-plan' && plan && (
            <FinalPlanPage plan={plan} onNavigate={setScreen} />
          )}
        </Suspense>
      </AppShell>

      <PromptDocsModal open={promptsOpen} onClose={() => setPromptsOpen(false)} />
    </MotionConfig>
  );
}

export default App;
