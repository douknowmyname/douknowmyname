import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import SectionTitle from "@/components/SectionTitle";
import { api, inr } from "@/lib/api";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  LineChart, Line,
} from "recharts";

const COLORS = { stocks: "#CCFF00", mutual_funds: "#0055FF", gold: "#F5B700", insurance: "#A1A1AA" };
const LABELS  = { stocks: "Stocks", mutual_funds: "Mutual Funds", gold: "Gold", insurance: "Insurance" };

export default function Analytics() {
  const [overview, setOverview] = useState(null);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    (async () => {
      const [o, s] = await Promise.all([
        api.get("/analytics/overview"),
        api.get("/transactions/summary"),
      ]);
      setOverview(o.data);
      setSummary(s.data);
    })();
  }, []);

  const reco = overview?.recommendation;
  const alloc = reco?.allocation || {};
  const pieData = Object.entries(alloc).map(([k, v]) => ({ key: k, name: LABELS[k] || k, value: v }));
  const returnsData = (reco?.breakdown || []).map((r) => ({
    name: r.asset, return: r.expected_return, risk: r.risk,
  }));
  const monthsData = (summary?.months || []).map((m) => ({
    month: m.month.slice(2), income: m.income, expense: m.expense, savings: m.savings,
  }));
  const categoryData = summary?.top_expense_categories || [];

  return (
    <AppShell>
      <SectionTitle
        eyebrow="Insights"
        title="Analytics"
        subtitle="All charts in one place: allocation, returns comparison, growth and risk."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card-flat p-6" data-testid="pie-allocation">
          <div className="text-[11px] uppercase tracking-widest text-zinc-500">Allocation</div>
          <div className="text-lg font-medium">Portfolio mix</div>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={pieData} dataKey="value" innerRadius={60} outerRadius={100} stroke="#050505" strokeWidth={2}>
                {pieData.map((d) => <Cell key={d.key} fill={COLORS[d.key]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: "#111", border: "1px solid #27272a" }} />
              <Legend wrapperStyle={{ color: "#A1A1AA" }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card-flat p-6" data-testid="bar-returns">
          <div className="text-[11px] uppercase tracking-widest text-zinc-500">Comparison</div>
          <div className="text-lg font-medium">Expected returns vs risk</div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={returnsData}>
              <CartesianGrid stroke="#1f1f22" />
              <XAxis dataKey="name" stroke="#52525b" fontSize={11} />
              <YAxis stroke="#52525b" fontSize={11} />
              <Tooltip contentStyle={{ background: "#111", border: "1px solid #27272a" }} />
              <Legend wrapperStyle={{ color: "#A1A1AA" }} />
              <Bar dataKey="return" fill="#CCFF00" radius={[4,4,0,0]} name="Return %" />
              <Bar dataKey="risk" fill="#FF3B30" radius={[4,4,0,0]} name="Risk %" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card-flat p-6" data-testid="radar-risk">
          <div className="text-[11px] uppercase tracking-widest text-zinc-500">Risk radar</div>
          <div className="text-lg font-medium">Asset risk profile</div>
          <ResponsiveContainer width="100%" height={260}>
            <RadarChart data={returnsData}>
              <PolarGrid stroke="#27272a" />
              <PolarAngleAxis dataKey="name" stroke="#A1A1AA" fontSize={11} />
              <PolarRadiusAxis stroke="#52525b" fontSize={10} />
              <Radar dataKey="risk" stroke="#FF3B30" fill="#FF3B30" fillOpacity={0.25} />
              <Radar dataKey="return" stroke="#CCFF00" fill="#CCFF00" fillOpacity={0.25} />
              <Legend wrapperStyle={{ color: "#A1A1AA" }} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="card-flat p-6" data-testid="line-growth">
          <div className="text-[11px] uppercase tracking-widest text-zinc-500">Growth</div>
          <div className="text-lg font-medium">Monthly cash flow</div>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={monthsData}>
              <CartesianGrid stroke="#1f1f22" />
              <XAxis dataKey="month" stroke="#52525b" fontSize={11} />
              <YAxis stroke="#52525b" fontSize={11} tickFormatter={(v) => `${(v/1000).toFixed(0)}K`} />
              <Tooltip contentStyle={{ background: "#111", border: "1px solid #27272a" }} formatter={(v) => inr(v)} />
              <Legend wrapperStyle={{ color: "#A1A1AA" }} />
              <Line dataKey="income" stroke="#CCFF00" strokeWidth={2} dot={false} />
              <Line dataKey="expense" stroke="#FF3B30" strokeWidth={2} dot={false} />
              <Line dataKey="savings" stroke="#FFFFFF" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card-flat p-6 lg:col-span-2" data-testid="bar-categories">
          <div className="text-[11px] uppercase tracking-widest text-zinc-500">Breakdown</div>
          <div className="text-lg font-medium">Top expense categories</div>
          {categoryData.length === 0 ? (
            <div className="text-sm text-zinc-500 mt-4">No expense data yet.</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={categoryData} layout="vertical">
                <CartesianGrid stroke="#1f1f22" />
                <XAxis type="number" stroke="#52525b" fontSize={11} />
                <YAxis type="category" dataKey="category" stroke="#A1A1AA" fontSize={12} width={120} />
                <Tooltip contentStyle={{ background: "#111", border: "1px solid #27272a" }} formatter={(v) => inr(v)} />
                <Bar dataKey="amount" fill="#CCFF00" radius={[0,4,4,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </AppShell>
  );
}
