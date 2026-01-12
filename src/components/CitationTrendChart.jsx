import React, { memo, useMemo } from "react";
import { TrendingUp, Sparkles } from "lucide-react";
import { CITATION_HISTORY } from "../data/history";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

/**
 * Memoized chart component
 */
const CitationTrendChart = memo(function CitationTrendChart({ paperId }) {
  const history = useMemo(() => {
    const h = CITATION_HISTORY?.[paperId] || [];
    return Array.isArray(h) ? [...h].sort((a, b) => String(a.date).localeCompare(String(b.date))) : [];
  }, [paperId]);

  if (!history || history.length === 0) {
    return (
      <div className="mt-6 p-10 text-center border border-dashed border-slate-200 rounded-3xl bg-slate-50 animate-in">
        <Sparkles size={24} className="mx-auto text-blue-400 mb-3 opacity-50" />
        <p className="text-slate-500 font-medium tracking-tight text-sm">
          No historical trend data yet. Waiting for the monthly update...
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 p-8 bg-white border border-slate-100 rounded-[2.5rem] shadow-sm animate-in">
      <div className="flex items-center justify-between mb-8">
        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
          <TrendingUp size={12} className="text-[color:var(--text)]" /> Citation Growth
        </h4>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[color:var(--text)]" />
          <span className="text-[10px] font-bold text-[color:var(--text)] uppercase tracking-tighter">Sync Active</span>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={history}>
            <defs>
              <linearGradient id={`colorCount-${paperId}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#111827" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#111827" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: "#94a3b8", fontWeight: 800 }}
              dy={10}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: "#94a3b8", fontWeight: 800 }}
            />
            <Tooltip
              contentStyle={{
                borderRadius: "20px",
                border: "none",
                boxShadow: "0 25px 50px -12px rgb(0 0 0 / 0.1)",
                padding: "16px",
              }}
              labelStyle={{ fontSize: "10px", color: "#64748b", fontWeight: "bold", marginBottom: "4px" }}
              itemStyle={{ fontSize: "13px", color: "#111827", fontWeight: "bold" }}
            />
            <Area
              type="monotone"
              dataKey="count"
              stroke="#111827"
              strokeWidth={5}
              fillOpacity={1}
              fill={`url(#colorCount-${paperId})`}
              animationDuration={800}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
});

export default CitationTrendChart;
