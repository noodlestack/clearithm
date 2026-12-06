import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AnalyticsData } from '../types';
import { formatMoney } from './Badges';

const COLORS = ['#533afd', '#0ea5e9', '#059669', '#d97706', '#ea2261', '#64748d'];

export const AnalyticsView: React.FC<{ analytics: AnalyticsData | null }> = ({ analytics }) => {
  if (!analytics) {
    return (
      <div className="rounded-xl border border-[#e3e8ee] bg-white p-8 text-center text-sm text-[#64748d]">
        Loading analytics…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#0d253d]">Spend & Pipeline Analytics</h1>
        <p className="text-xs text-[#64748d]">
          Vendor concentration, expense categories, and straight-through processing metrics
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#e3e8ee] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#0d253d]">Spend by Expense Category</h2>
          <p className="mb-4 text-xs text-[#64748d]">Distribution across AP cost centers</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.spendByCategory}
                  dataKey="total"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={95}
                  paddingAngle={3}
                >
                  {analytics.spendByCategory.map((entry, idx) => (
                    <Cell key={entry.category} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: number) => formatMoney(val)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
            {analytics.spendByCategory.map((c, idx) => (
              <div key={c.category} className="flex items-center justify-between rounded-md bg-[#f6f9fc] px-2.5 py-1.5">
                <span className="flex items-center gap-1.5 truncate text-[#273951]">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                  />
                  <span className="truncate">{c.category}</span>
                </span>
                <span className="font-semibold tabular-nums text-[#0d253d]">
                  {formatMoney(c.total)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#e3e8ee] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#0d253d]">Invoice Pipeline Status</h2>
          <p className="mb-4 text-xs text-[#64748d]">Current volume by workflow state</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.statusBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e3e8ee" vertical={false} />
                <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#64748d' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748d' }} />
                <Tooltip />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} fill="#533afd" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
