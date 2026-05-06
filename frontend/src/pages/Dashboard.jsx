import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import SectionTitle from "@/components/SectionTitle";
import StatCard from "@/components/StatCard";
import { api, inr } from "@/lib/api";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";

const COLORS = { stocks: "#CCFF00", mutual_funds: "#0055FF", gold: "#F5B700", insurance: "#A1A1AA" };
const LABELS  = { stocks: "Stocks", mutual_funds: "Mutual Funds", gold: "Gold", insurance: "Insurance" };

export default function Dashboard() {
  const [overview, setOverview] = useState(null);
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [gold, setGold] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [ov, sm, tx, g] = await Promise.all([
          api.get("/analytics/overview"),
          api.get("/transactions/summary"),
          api.get("/transactions?limit=6"),
          api.get("/market/gold?currency=usd"),
        ]);
        setOverview(ov.data);
        setSummary(sm.data);
        setTransactions(tx.data);
        setGold(g.data);
      } catch (e) {
        console.error("dashboard load failed", e);
      }
    })();
  }, []);

  const reco = overview?.recommendation;
  const profile = overview?.profile;
  const hasProfile = !!profile?.age;

  const allocationData = reco?.allocation
    ? Object.entries(reco.allocation).map(([k, v]) => ({ name: LABELS[k] || k, key: k, value: v }))
    : [];

  const cashflowData = (summary?.months || []).map((m) => ({
    month: m.month.slice(2),
    income: m.income,
    expense: m.expense,
    savings: m.savings,
  }));

  return (
    <AppShell>
      <SectionTitle
        eyebrow="Overview"
        title={`Hi${overview?.profile?.age ? "" : " there"}, welcome back`}
        subtitle="Your live financial snapshot, risk profile, and portfolio at a glance."
      />

      {!hasProfile && (
        <div
          className="card-flat p-6 flex items-center justify-between mb-8 border-[#CCFF00]/50"
          data-testid="profile-cta"
        >
          <div>
            <div className="text-xs uppercase tracking-widest text-[#CCFF00] mb-2">
              Get started
            </div>
            <div className="text-lg font-medium">Complete your risk profile to unlock recommendations.</div>
            <div className="text-sm text-zinc-400 mt-1">Takes 90 seconds. We build an allocation tuned to you.</div>
          </div>
          <Link to="/onboarding" className="btn-accent h-11 px-5 inline-flex items-center gap-2 text-sm">
            Start <ArrowRight size={14} />
          </Link>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total income"
          value={inr(overview?.income_total || 0)}
          testid="kpi-income"
        />
        <StatCard
          label="Total expenses"
          value={inr(overview?.expense_total || 0)}
          testid="kpi-expense"
        />
        <StatCard
          label="Net savings"
          value={inr(overview?.savings_total || 0)}
          testid="kpi-savings"
          accent
        />
        <StatCard
          label="Savings rate"
          value={`${overview?.savings_rate || 0}%`}
          testid="kpi-savings-rate"
        />
      </div>

      {/* Risk + Allocation + Gold */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
        <div className="card-flat p-6 col-span-1" data-testid="risk-card">
          <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Risk score</div>
          <div className="mt-3 text-5xl font-semibold tabular">{reco?.risk_score ?? "—"}</div>
          <div className="text-sm text-zinc-400 mt-1">{reco?.risk_category ?? "Not assessed"}</div>
          <div className="mt-5 h-2 w-full bg-zinc-900 rounded-full overflow-hidden">
            <div
              className="h-2 bg-[#CCFF00]"
              style={{ width: `${reco?.risk_score || 0}%` }}
            />
          </div>
          <Link
            to="/portfolio"
            className="btn-ghost h-9 mt-6 inline-flex items-center gap-2 px-4 text-xs"
            data-testid="view-portfolio"
          >
            View full portfolio <ArrowRight size={12} />
          </Link>
        </div>

        <div className="card-flat p-6 col-span-1 lg:col-span-2" data-testid="allocation-card">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Recommended allocation</div>
              <div className="text-lg font-medium mt-1">Diversified across 4 asset classes</div>
            </div>
            <div className="text-xs text-zinc-500 tabular">{reco?.generated_at?.slice(0, 10)}</div>
          </div>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={allocationData}
                  dataKey="value"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  stroke="#050505"
                  strokeWidth={2}
                >
                  {allocationData.map((d) => (
                    <Cell key={d.key} fill={COLORS[d.key] || "#666"} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: "#111", border: "1px solid #27272a" }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2">
              {allocationData.length === 0 ? (
                <div className="text-sm text-zinc-500">No allocation yet. Complete onboarding.</div>
              ) : (
                allocationData.map((d) => (
                  <div key={d.key} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full" style={{ background: COLORS[d.key] }} />
                      {d.name}
                    </span>
                    <span className="tabular">{d.value}%</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Cash flow + gold + AI */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
        <div className="card-flat p-6 lg:col-span-2" data-testid="cashflow-card">
          <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-500 mb-2">Cash flow</div>
          <div className="text-lg font-medium mb-4">Monthly income vs expense</div>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={cashflowData}>
              <defs>
                <linearGradient id="inc" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#CCFF00" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#CCFF00" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="exp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF3B30" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#FF3B30" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1f1f22" />
              <XAxis dataKey="month" stroke="#52525b" fontSize={12} />
              <YAxis stroke="#52525b" fontSize={12} />
              <Tooltip contentStyle={{ background: "#111", border: "1px solid #27272a" }} />
              <Area type="monotone" dataKey="income" stroke="#CCFF00" fill="url(#inc)" strokeWidth={2} />
              <Area type="monotone" dataKey="expense" stroke="#FF3B30" fill="url(#exp)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
          {cashflowData.length === 0 && (
            <div className="text-sm text-zinc-500 mt-3">Add transactions to see your cash flow.</div>
          )}
        </div>

        <div className="card-flat p-6 flex flex-col gap-4" data-testid="gold-card">
          <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Live · Gold</div>
          <div className="text-4xl tabular font-semibold">
            ${Number(gold?.price || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}
          </div>
          <div className={`text-sm tabular ${(gold?.change_24h || 0) >= 0 ? "text-growth" : "text-decline"}`}>
            {(gold?.change_24h >= 0 ? "▲" : "▼")} {Math.abs(gold?.change_24h || 0).toFixed(2)}% · 24h
          </div>
          <div className="text-xs text-zinc-500">Source: CoinGecko (PAX Gold proxy)</div>
          <div className="divider-y my-2" />
          <div className="text-xs text-zinc-500 uppercase tracking-widest">AI Advisor</div>
          <div className="flex items-start gap-2 text-sm text-zinc-300 leading-relaxed">
            <Sparkles size={14} className="text-[#CCFF00] mt-0.5 shrink-0" />
            <span className="line-clamp-6">
              {reco?.advice || "Once you complete onboarding, an AI-written explanation of your allocation appears here."}
            </span>
          </div>
        </div>
      </div>

      {/* Recent transactions */}
      <div className="card-flat p-6 mt-4" data-testid="recent-transactions-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Recent activity</div>
            <div className="text-lg font-medium">Last transactions</div>
          </div>
          <Link to="/transactions" className="text-xs text-zinc-400 hover:text-white">See all →</Link>
        </div>
        {transactions.length === 0 ? (
          <div className="text-sm text-zinc-500">No transactions yet.</div>
        ) : (
          <div className="divide-y divide-zinc-900">
            {transactions.map((t) => (
              <div key={t.id} className="py-3 flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <span
                    className={`h-8 w-8 rounded-md border border-zinc-800 flex items-center justify-center text-xs uppercase ${
                      t.type === "income" ? "text-growth" : "text-decline"
                    }`}
                  >
                    {t.type === "income" ? "+" : "−"}
                  </span>
                  <div>
                    <div className="text-white">{t.category}</div>
                    <div className="text-xs text-zinc-500">{t.note || t.date}</div>
                  </div>
                </div>
                <div className={`tabular ${t.type === "income" ? "text-growth" : "text-white"}`}>
                  {inr(t.amount)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
