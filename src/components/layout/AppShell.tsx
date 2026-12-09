import React, { useState } from 'react';
import {
  Cpu,
  CalendarClock,
  Wallet,
  CheckSquare,
  ShieldAlert,
  Flame,
  FileText,
  Sparkles,
  FileCode2,
  Menu,
  X,
  PlusCircle,
  AlertTriangle,
} from 'lucide-react';
import type { OrchestrationResult } from '../../types';
import { cn } from '../../utils/formatters';

export type AppScreen =
  | 'landing'
  | 'setup'
  | 'command-center'
  | 'schedule'
  | 'budget'
  | 'checklist'
  | 'audit'
  | 'crisis-lab'
  | 'final-plan';

interface AppShellProps {
  activeScreen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
  plan: OrchestrationResult | null;
  isRunning: boolean;
  isDemoMode: boolean;
  onOpenPrompts: () => void;
  children: React.ReactNode;
}

const WORKSPACE_NAV: {
  id: AppScreen;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  requiresPlan?: boolean;
}[] = [
  { id: 'command-center', label: 'Command Center', icon: Cpu },
  { id: 'schedule', label: 'Event Schedule', icon: CalendarClock, requiresPlan: true },
  { id: 'budget', label: 'Budget Planner', icon: Wallet, requiresPlan: true },
  { id: 'checklist', label: 'Smart Checklist', icon: CheckSquare, requiresPlan: true },
  { id: 'audit', label: 'Audit & Risk', icon: ShieldAlert, requiresPlan: true },
  { id: 'crisis-lab', label: 'Crisis Lab', icon: Flame, requiresPlan: true },
  { id: 'final-plan', label: 'Final Plan', icon: FileText, requiresPlan: true },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeScreen,
  onNavigate,
  plan,
  isRunning,
  isDemoMode,
  onOpenPrompts,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-[#080B14] text-[#F8FAFC]">
      {/* Top Navbar */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-800/80 bg-[#080B14]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 lg:hidden"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <button
              onClick={() => onNavigate('landing')}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 shadow-lg shadow-violet-500/25">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold tracking-tight text-white">
                    EventPilot AI
                  </span>
                  {isDemoMode && (
                    <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                      Demo Mode
                    </span>
                  )}
                </div>
                <p className="hidden text-[11px] text-slate-400 sm:block">
                  Three Agents. One Verified Event Plan.
                </p>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {plan && (
              <div
                className={cn(
                  'hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold sm:inline-flex',
                  plan.finalStatus === 'VALIDATED'
                    ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                    : 'border border-amber-500/30 bg-amber-500/15 text-amber-300'
                )}
              >
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    plan.finalStatus === 'VALIDATED' ? 'bg-emerald-400' : 'bg-amber-400'
                  )}
                />
                {plan.finalStatus}
              </div>
            )}

            <button
              onClick={onOpenPrompts}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-[#151D30] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-violet-500/40 hover:text-white"
            >
              <FileCode2 className="h-3.5 w-3.5 text-violet-400" />
              <span className="hidden sm:inline">Prompt Docs</span>
            </button>

            <button
              onClick={() => onNavigate('setup')}
              disabled={isRunning}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-violet-600/20 transition hover:from-violet-500 hover:to-blue-500 disabled:opacity-50"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>New Event</span>
            </button>
          </div>
        </div>

        {/* Explicit Demo Mode Notice Banner */}
        {isDemoMode && (
          <div className="border-t border-amber-500/20 bg-amber-500/10 px-4 py-1.5 text-center text-xs text-amber-200">
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
              <strong>DEMO MODE (SIMULATED EXECUTION):</strong> Running local deterministic agent simulation because Gemini API is not active. Configure <code className="rounded bg-black/30 px-1 font-mono">GEMINI_API_KEY</code> on the server for live LLM execution.
            </span>
          </div>
        )}
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1">
        {/* Sidebar for Workspace Screens */}
        <aside className="no-print hidden w-60 shrink-0 border-r border-slate-800/70 bg-[#0B0F1C]/60 p-4 lg:block">
          <div className="mb-3 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Workspace
          </div>
          <nav className="space-y-1">
            {WORKSPACE_NAV.map((item) => {
              const Icon = item.icon;
              const disabled = Boolean(item.requiresPlan && !plan);
              const isActive = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  disabled={disabled}
                  onClick={() => onNavigate(item.id)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                    isActive
                      ? 'bg-violet-500/15 text-white ring-1 ring-violet-500/35'
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200',
                    disabled && 'cursor-not-allowed opacity-40 hover:bg-transparent'
                  )}
                >
                  <Icon className={cn('h-4 w-4', isActive ? 'text-violet-400' : 'text-slate-500')} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {plan && (
            <div className="mt-6 rounded-xl border border-slate-800 bg-[#101525] p-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Active Event
              </div>
              <div className="mt-1 truncate text-sm font-semibold text-white">
                {plan.input.eventType}
              </div>
              <div className="mt-1 font-mono text-xs text-slate-400">
                {plan.input.eventDate} • {plan.input.guestCount} guests
              </div>
              <div className="mt-2 inline-flex rounded-md bg-slate-800/80 px-2 py-0.5 text-[11px] text-cyan-300">
                {plan.dateIntelligence.modeLabel}
              </div>
            </div>
          )}
        </aside>

        {/* Mobile Drawer Nav */}
        {mobileMenuOpen && (
          <div className="no-print fixed inset-x-0 top-16 z-30 border-b border-slate-800 bg-[#0B0F1C] p-4 lg:hidden">
            <nav className="grid grid-cols-2 gap-2">
              {WORKSPACE_NAV.map((item) => {
                const Icon = item.icon;
                const disabled = Boolean(item.requiresPlan && !plan);
                const isActive = activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    disabled={disabled}
                    onClick={() => {
                      onNavigate(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={cn(
                      'flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium',
                      isActive
                        ? 'bg-violet-500/20 text-white ring-1 ring-violet-500/40'
                        : 'bg-[#151D30] text-slate-300',
                      disabled && 'opacity-40'
                    )}
                  >
                    <Icon className="h-4 w-4 text-violet-400" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}

        {/* Main Content */}
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
};
