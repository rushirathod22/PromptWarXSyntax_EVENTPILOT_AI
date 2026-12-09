import React from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { Wallet, AlertTriangle, CheckCircle2, ArrowRight } from 'lucide-react';
import type { OrchestrationResult } from '../types';
import { formatINR, cn } from '../utils/formatters';

interface BudgetPageProps {
  plan: OrchestrationResult;
}

const CHART_COLORS = ['#8B5CF6', '#3B82F6', '#22D3EE', '#22C55E', '#F59E0B', '#EC4899', '#6366F1'];

export const BudgetPage: React.FC<BudgetPageProps> = ({ plan }) => {
  const { input, workhorse, validation, correctionHistory } = plan;
  const utilization = Math.min(100, Math.round((validation.totalAllocated / Math.max(1, input.budget)) * 100));
  const budgetCorrection = correctionHistory.find((c) => c.beforeBudgetTotal !== undefined);

  const chartData = workhorse.budgetCategories.map((cat, idx) => ({
    name: cat.category,
    amount: cat.estimatedAmount,
    color: CHART_COLORS[idx % CHART_COLORS.length],
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Budget Planner</h1>
          <p className="mt-1 text-sm text-slate-400">
            Deterministic INR allocation verified against your {formatINR(input.budget)} ceiling.
          </p>
        </div>

        <div
          className={cn(
            'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold',
            validation.budgetValid
              ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
          )}
        >
          {validation.budgetValid ? (
            <>
              <CheckCircle2 className="h-4 w-4" />
              Within Budget Ceiling
            </>
          ) : (
            <>
              <AlertTriangle className="h-4 w-4" />
              Overrun Detected ({formatINR(validation.overrunAmount)})
            </>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs text-slate-400">Total Available Budget</div>
          <div className="mt-1 font-mono text-2xl font-bold text-white">{formatINR(input.budget)}</div>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs text-slate-400">Allocated Budget</div>
          <div className={cn('mt-1 font-mono text-2xl font-bold', validation.budgetValid ? 'text-blue-400' : 'text-rose-400')}>
            {formatINR(validation.totalAllocated)}
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs text-slate-400">Remaining Buffer</div>
          <div className={cn('mt-1 font-mono text-2xl font-bold', validation.remainingBudget >= 0 ? 'text-emerald-400' : 'text-rose-400')}>
            {formatINR(validation.remainingBudget)}
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs text-slate-400">Cost per Guest ({input.guestCount})</div>
          <div className="mt-1 font-mono text-2xl font-bold text-cyan-400">
            {formatINR(workhorse.costPerGuest)}
          </div>
        </div>
      </div>

      {/* Before / After Reality-Check Comparison */}
      {budgetCorrection && (
        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-5">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Reality-Check Budget Correction Applied
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
            <div className="rounded-xl bg-[#080B14]/70 px-4 py-2.5">
              <div className="text-[11px] text-slate-400">Initial Draft (Rejected)</div>
              <div className="font-mono text-lg font-bold text-rose-400">
                {formatINR(budgetCorrection.beforeBudgetTotal ?? 0)}
              </div>
            </div>
            <ArrowRight className="h-5 w-5 text-amber-400" />
            <div className="rounded-xl bg-[#080B14]/70 px-4 py-2.5">
              <div className="text-[11px] text-slate-400">Revised Allocation (Verified)</div>
              <div className="font-mono text-lg font-bold text-emerald-400">
                {formatINR(budgetCorrection.afterBudgetTotal ?? validation.totalAllocated)}
              </div>
            </div>
            <div className="flex-1 text-xs text-slate-300">{budgetCorrection.correctionDirective}</div>
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-panel rounded-2xl p-6">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
            <Wallet className="h-4 w-4 text-violet-400" />
            Category Split (Donut • {utilization}% utilized)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="amount"
                  nameKey="name"
                  innerRadius={58}
                  outerRadius={92}
                  paddingAngle={3}
                >
                  {chartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => formatINR(Number(value))}
                  contentStyle={{
                    backgroundColor: '#101525',
                    borderColor: 'rgba(148,163,184,0.2)',
                    borderRadius: '12px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6">
          <h2 className="mb-4 text-sm font-semibold text-white">Category Allocation (INR)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis type="number" tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} stroke="#94A3B8" fontSize={11} />
                <YAxis type="category" dataKey="name" width={120} stroke="#94A3B8" fontSize={11} />
                <Tooltip
                  formatter={(value) => formatINR(Number(value))}
                  contentStyle={{
                    backgroundColor: '#101525',
                    borderColor: 'rgba(148,163,184,0.2)',
                    borderRadius: '12px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="amount" radius={[0, 6, 6, 0]}>
                  {chartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Itemized Table */}
      <div className="glass-panel overflow-hidden rounded-2xl">
        <div className="border-b border-slate-800 px-6 py-4">
          <h2 className="text-sm font-semibold text-white">Itemized Expense Breakdown</h2>
        </div>
        <div className="divide-y divide-slate-800/80">
          {workhorse.budgetCategories.map((cat, idx) => (
            <div key={cat.id} className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
              <div className="flex items-start gap-3">
                <span
                  className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                />
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    {cat.category}
                    {cat.isEssential && (
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                        Essential
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">{cat.description}</p>
                </div>
              </div>
              <div className="font-mono text-base font-bold text-white">
                {formatINR(cat.estimatedAmount)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
