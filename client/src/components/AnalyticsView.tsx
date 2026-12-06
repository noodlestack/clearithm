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

const COLORS = ['#166534', '#4d7c0f', '#b45309', '#5e554a', '#9a3412', '#a89f93'];

export const AnalyticsView: React.FC<{ analytics: AnalyticsData | null }> = ({ analytics }) => {
  if (!analytics) {
    return (
      <div className="rounded-xl border border-[#1f1b16]/10 bg-white p-8 text-center text-sm text-[#5e554a]">
        Loading analytics…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#1f1b16]">Spend & Pipeline Analytics</h1>
        <p className="text-xs text-[#5e554a]">
          Vendor concentration, expense categories, and straight-through processing metrics
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#1f1b16]/10 bg-white p-5">
          <h2 className="text-sm font-semibold text-[#1f1b16]">Spend by Expense Category</h2>
          <p className="mb-4 text-xs text-[#5e554a]">Distribution across AP cost centers</p>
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
              <div key={c.category} className="flex items-center justify-between rounded-md bg-[#f7f4ee] px-2.5 py-1.5">
                <span className="flex items-center gap-1.5 truncate text-[#4a4238]">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                  />
                  <span className="truncate">{c.category}</span>
                </span>
                <span className="font-semibold tabular-nums text-[#1f1b16]">
                  {formatMoney(c.total)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#1f1b16]/10 bg-white p-5">
          <h2 className="text-sm font-semibold text-[#1f1b16]">Invoice Pipeline Status</h2>
          <p className="mb-4 text-xs text-[#5e554a]">Current volume by workflow state</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.statusBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e3ddd3" vertical={false} />
                <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#5e554a' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5e554a' }} />
                <Tooltip />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} fill="#166534" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
