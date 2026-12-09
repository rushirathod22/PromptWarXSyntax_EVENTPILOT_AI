import { useState, useCallback } from 'react';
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
import { SchedulePage } from './pages/SchedulePage';
import { BudgetPage } from './pages/BudgetPage';
import { ChecklistPage } from './pages/ChecklistPage';
import { AuditPage } from './pages/AuditPage';
import { CrisisLabPage } from './pages/CrisisLabPage';
import { FinalPlanPage } from './pages/FinalPlanPage';

const INITIAL_AGENT_STATES: Record<AgentRole, { status: AgentCardStatus; task: string }> = {
  mastermind: { status: 'IDLE', task: 'Standing by to strategize schedule & dependencies.' },
  workhorse: { status: 'IDLE', task: 'Standing by to allocate INR budget & build checklist.' },
  devils_advocate: { status: 'IDLE', task: 'Standing by to audit & challenge outputs.' },
};

export function App() {
  const [screen, setScreen] = useState<AppScreen>('landing');
  const [promptsOpen, setPromptsOpen] = useState(false);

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
  const [error, setError] = useState<string | null>(null);

  const launchOrchestration = useCallback(async (input: EventInput, useDemoMode: boolean) => {
    setCurrentInput(input);
    setIsDemoMode(useDemoMode);
    setIsRunning(true);
    setError(null);
    setPlan(null);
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
      <>
        <LandingPage
          onStartPlanning={() => setScreen('setup')}
          onOpenPrompts={() => setPromptsOpen(true)}
        />
        <PromptDocsModal open={promptsOpen} onClose={() => setPromptsOpen(false)} />
      </>
    );
  }

  return (
    <>
      <AppShell
        activeScreen={screen}
        onNavigate={setScreen}
        plan={plan}
        isRunning={isRunning}
        isDemoMode={isDemoMode}
        onOpenPrompts={() => setPromptsOpen(true)}
      >
        {screen === 'setup' && (
          <EventSetupPage onLaunch={launchOrchestration} isRunning={isRunning} />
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

        {screen === 'schedule' && plan && (
          <SchedulePage plan={plan} onToggleTaskStatus={handleToggleTaskStatus} />
        )}

        {screen === 'budget' && plan && <BudgetPage plan={plan} />}

        {screen === 'checklist' && plan && (
          <ChecklistPage plan={plan} onToggleChecklist={handleToggleChecklist} />
        )}

        {screen === 'audit' && plan && <AuditPage plan={plan} />}

        {screen === 'crisis-lab' && plan && <CrisisLabPage originalPlan={plan} />}

        {screen === 'final-plan' && plan && (
          <FinalPlanPage plan={plan} onNavigate={setScreen} />
        )}
      </AppShell>

      <PromptDocsModal open={promptsOpen} onClose={() => setPromptsOpen(false)} />
    </>
  );
}

export default App;
