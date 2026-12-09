import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { Wallet, AlertTriangle, CheckCircle2, ArrowRight } from 'lucide-react';
import type { OrchestrationResult } from '../types';
import { formatINR, cn } from '../utils/formatters';

interface BudgetPageProps {
  plan: OrchestrationResult;
}

const CHART_COLORS = ['#0284C7', '#6366F1', '#38BDF8', '#818CF8', '#F59E0B', '#0EA5E9', '#0369A1'];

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
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Your Event Budget
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            See where every rupee is going within your {formatINR(input.budget)} limit.
          </p>
        </div>

        <div
          className={cn(
            'inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold',
            validation.budgetValid
              ? 'bg-[#E8F8EF] text-[#218653]'
              : 'bg-[#FDECEC] text-[#C34B55]'
          )}
        >
          {validation.budgetValid ? (
            <>
              <CheckCircle2 className="h-4 w-4" />
              Your budget is within the available limit
            </>
          ) : (
            <>
              <AlertTriangle className="h-4 w-4" />
              Exceeds budget by {formatINR(validation.overrunAmount)}
            </>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="saas-card rounded-3xl p-5">
          <div className="text-xs font-semibold text-[#64748B]">Total Budget</div>
          <div className="mt-1.5 text-2xl font-bold text-[#0F172A]">{formatINR(input.budget)}</div>
        </div>
        <div className="saas-card rounded-3xl p-5">
          <div className="text-xs font-semibold text-[#64748B]">Allocated</div>
          <div className={cn('mt-1.5 text-2xl font-bold', validation.budgetValid ? 'text-[#0369A1]' : 'text-[#C34B55]')}>
            {formatINR(validation.totalAllocated)}
          </div>
        </div>
        <div className="saas-card rounded-3xl p-5">
          <div className="text-xs font-semibold text-[#64748B]">Remaining</div>
          <div className={cn('mt-1.5 text-2xl font-bold', validation.remainingBudget >= 0 ? 'text-[#218653]' : 'text-[#C34B55]')}>
            {formatINR(validation.remainingBudget)}
          </div>
        </div>
        <div className="saas-card rounded-3xl p-5">
          <div className="text-xs font-semibold text-[#64748B]">Cost per Guest ({input.guestCount})</div>
          <div className="mt-1.5 text-2xl font-bold text-[#6366F1]">
            {formatINR(workhorse.costPerGuest)}
          </div>
        </div>
      </div>

      {/* Before / After Budget Comparison */}
      {budgetCorrection && (
        <div className="rounded-3xl border border-[#F2DFB6] bg-[#FFF5DF]/70 p-6">
          <div className="text-xs font-bold text-[#AD761D]">
            {validation.budgetValid
              ? "Your revised budget is within the available limit after Devil's Advocate review."
              : "Devil's Advocate requested a budget revision."}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <div className="rounded-2xl bg-white px-5 py-3 shadow-xs">
              <div className="text-xs text-[#475569]">Initial Draft</div>
              <div className="text-lg font-bold text-[#C34B55]">
                {formatINR(budgetCorrection.beforeBudgetTotal ?? 0)}
              </div>
            </div>
            <ArrowRight className="h-5 w-5 text-[#AD761D]" />
            <div className="rounded-2xl bg-white px-5 py-3 shadow-xs">
              <div className="text-xs text-[#475569]">Revised & Verified</div>
              <div className="text-lg font-bold text-[#218653]">
                {formatINR(budgetCorrection.afterBudgetTotal ?? validation.totalAllocated)}
              </div>
            </div>
            <p className="flex-1 text-xs leading-relaxed text-[#0F172A]">
              {budgetCorrection.correctionDirective}
            </p>
          </div>
        </div>
      )}

      {/* Donut Chart & Horizontal Progress Bars */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="saas-card rounded-3xl p-6">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-[#0F172A]">
            <Wallet className="h-5 w-5 text-[#0284C7]" />
            Expense Distribution ({utilization}% used)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="amount"
                  nameKey="name"
                  innerRadius={62}
                  outerRadius={95}
                  paddingAngle={3}
                >
                  {chartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => formatINR(Number(value))}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderRadius: '16px',
                    color: '#0F172A',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="saas-card rounded-3xl p-6">
          <h2 className="mb-5 text-base font-bold text-[#0F172A]">Category Share</h2>
          <div className="space-y-4">
            {workhorse.budgetCategories.map((cat, idx) => {
              const pct = Math.min(100, Math.round((cat.estimatedAmount / Math.max(1, input.budget)) * 100));
              const color = CHART_COLORS[idx % CHART_COLORS.length];
              return (
                <div key={cat.id}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0F172A]">{cat.category}</span>
                    <span className="font-bold text-[#0F172A]">
                      {formatINR(cat.estimatedAmount)} <span className="font-normal text-[#64748B]">({pct}%)</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#EFF6FF]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Itemized Breakdown */}
      <div className="saas-card overflow-hidden rounded-3xl">
        <div className="border-b border-[#E2E8F0] bg-[#F6FAFF] px-6 py-4">
          <h2 className="text-base font-bold text-[#0F172A]">Itemized Breakdown</h2>
        </div>
        <div className="divide-y divide-[#E2E8F0]">
          {workhorse.budgetCategories.map((cat, idx) => (
            <div key={cat.id} className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
              <div className="flex items-start gap-3">
                <span
                  className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                />
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                    {cat.category}
                    {cat.isEssential && (
                      <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#6366F1]">
                        Essential
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#475569]">{cat.description}</p>
                </div>
              </div>
              <div className="text-base font-bold text-[#0F172A]">
                {formatINR(cat.estimatedAmount)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
