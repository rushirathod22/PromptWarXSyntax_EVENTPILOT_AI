import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  CalendarClock,
  Wallet,
  CheckSquare,
  ShieldCheck,
  Flame,
  FileText,
  Sparkles,
  FileCode2,
  Menu,
  X,
  Plus,
  AlertTriangle,
  Calendar,
  Users,
  MapPin,
} from 'lucide-react';
import type { OrchestrationResult } from '../../types';
import { cn, formatDisplayDate } from '../../utils/formatters';

export type AppScreen =
  | 'landing'
  | 'setup'
  | 'command-center'
  | 'schedule'
  | 'budget'
  | 'checklist'
  | 'local-vendors'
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
  { id: 'command-center', label: 'Overview', icon: LayoutDashboard },
  { id: 'schedule', label: 'Event Schedule', icon: CalendarClock, requiresPlan: true },
  { id: 'budget', label: 'Budget Planner', icon: Wallet, requiresPlan: true },
  { id: 'checklist', label: 'Smart Checklist', icon: CheckSquare, requiresPlan: true },
  { id: 'local-vendors', label: 'Local Partners', icon: MapPin, requiresPlan: true },
  { id: 'audit', label: 'Audit & Safety', icon: ShieldCheck, requiresPlan: true },
  { id: 'crisis-lab', label: 'Crisis Simulator', icon: Flame, requiresPlan: true },
  { id: 'final-plan', label: 'Final Event Plan', icon: FileText, requiresPlan: true },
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
    <div className="flex min-h-screen flex-col bg-[#F6FAFF] text-[#0F172A]">
      {/* Top White Navigation Bar */}
      <header className="no-print sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-xl p-2 text-[#475569] transition hover:bg-[#EFF6FF] hover:text-[#0F172A] lg:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <button
              onClick={() => onNavigate('landing')}
              className="flex items-center gap-2.5 text-left focus:outline-none"
            >
              <div className="cta-gradient flex h-9 w-9 items-center justify-center rounded-xl shadow-sm">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold tracking-tight text-[#0F172A]">
                    EventPilot AI
                  </span>
                  {isDemoMode && (
                    <span className="rounded-full bg-[#FFF5DF] px-2.5 py-0.5 text-[11px] font-semibold text-[#AD761D]">
                      Demo Mode
                    </span>
                  )}
                </div>
                <p className="hidden text-xs text-[#475569] sm:block">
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
                    ? 'bg-[#E8F8EF] text-[#218653]'
                    : 'bg-[#FFF5DF] text-[#AD761D]'
                )}
              >
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    plan.finalStatus === 'VALIDATED' ? 'bg-[#218653]' : 'bg-[#AD761D]'
                  )}
                />
                {plan.finalStatus === 'VALIDATED' ? 'Plan Verified' : 'Needs Attention'}
              </div>
            )}

            <button
              onClick={onOpenPrompts}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition hover:border-[#0284C7] hover:bg-[#F6FAFF]"
            >
              <FileCode2 className="h-3.5 w-3.5 text-[#6366F1]" />
              <span className="hidden sm:inline">Prompt Docs</span>
            </button>

            <button
              onClick={() => onNavigate('setup')}
              disabled={isRunning}
              className="cta-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Event</span>
            </button>
          </div>
        </div>

        {/* Explicit Demo Mode Notice Banner */}
        {isDemoMode && (
          <div className="border-t border-[#E2E8F0] bg-[#FFF5DF] px-4 py-1.5 text-center text-xs text-[#AD761D]">
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>
                <strong>Demo Mode (Simulated):</strong> Running local simulation. Configure <code className="rounded bg-white/70 px-1 font-mono">GEMINI_API_KEY</code> on the backend for live Gemini AI execution.
              </span>
            </span>
          </div>
        )}
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1">
        {/* Spacious White / Light Blush Sidebar */}
        <aside className="no-print hidden w-64 shrink-0 flex-col justify-between border-r border-[#E2E8F0] bg-white p-5 lg:flex">
          <div>
            <div className="mb-3 px-3 text-xs font-semibold text-[#64748B]">
              Planning Workspace
            </div>
            <nav aria-label="Workspace navigation" className="space-y-1.5">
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
                      'relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition',
                      isActive
                        ? 'bg-[#E0F2FE] font-semibold text-[#0369A1]'
                        : 'text-[#475569] hover:bg-[#F6FAFF] hover:text-[#0F172A]',
                      disabled && 'cursor-not-allowed opacity-40 hover:bg-transparent'
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="activeSidebarPill"
                        className="absolute inset-y-1.5 left-0 w-1 rounded-r-full bg-[#0284C7]"
                      />
                    )}
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0',
                        isActive ? 'text-[#0284C7]' : 'text-[#64748B]'
                      )}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Active Event Summary Card at Bottom of Sidebar */}
          {plan && (
            <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] p-4">
              <div className="text-xs font-semibold text-[#64748B]">Active Event</div>
              <div className="mt-1 truncate text-sm font-bold text-[#0F172A]">
                {plan.input.eventType}
              </div>
              <div className="mt-2 space-y-1 text-xs text-[#475569]">
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#0284C7]" />
                  <span>{formatDisplayDate(plan.input.eventDate)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-[#6366F1]" />
                  <span>{plan.input.guestCount} guests</span>
                </div>
              </div>
              <div className="mt-3 inline-flex rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#6366F1]">
                {plan.dateIntelligence.modeLabel}
              </div>
            </div>
          )}
        </aside>

        {/* Mobile Drawer Nav */}
        {mobileMenuOpen && (
          <div className="no-print fixed inset-x-0 top-16 z-30 border-b border-[#E2E8F0] bg-white p-4 shadow-lg lg:hidden">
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
                      'flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold',
                      isActive
                        ? 'bg-[#E0F2FE] text-[#0369A1]'
                        : 'bg-[#F6FAFF] text-[#475569]',
                      disabled && 'opacity-40'
                    )}
                  >
                    <Icon className={cn('h-4 w-4', isActive ? 'text-[#0284C7]' : 'text-[#64748B]')} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}

        {/* Main Workspace Content */}
        <main className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">{children}</main>
      </div>
    </div>
  );
};
