import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import SectionTitle from "@/components/SectionTitle";
import { api, inr, formatApiError } from "@/lib/api";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  LineChart, Line, CartesianGrid, XAxis, YAxis,
} from "recharts";
import { RefreshCw, Sparkles } from "lucide-react";

const COLORS = { stocks: "#CCFF00", mutual_funds: "#0055FF", gold: "#F5B700", insurance: "#A1A1AA" };
const LABELS  = { stocks: "Stocks", mutual_funds: "Mutual Funds", gold: "Gold", insurance: "Insurance" };

export default function Portfolio() {
  const [reco, setReco] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  const fetchReco = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/recommendations");
      setReco(data || {});
    } catch (e) {
      setError(formatApiError(e));
    } finally {
      setLoading(false);
    }
  };

  const regenerate = async () => {
    setGenerating(true);
    setError("");
    try {
      const { data } = await api.post("/recommendations/generate");
      setReco(data);
    } catch (e) {
      setError(formatApiError(e));
    } finally {
      setGenerating(false);
    }
  };

  useEffect(() => { fetchReco(); }, []);

  const allocation = reco?.allocation || {};
  const pieData = Object.entries(allocation).map(([k, v]) => ({
    key: k, name: LABELS[k] || k, value: v,
  }));

  return (
    <AppShell>
      <SectionTitle
        eyebrow="Allocation · ML + AI"
        title="Your portfolio"
        subtitle="Rule-based ML allocation combined with an AI-written narrative explanation."
        right={
          <button
            onClick={regenerate}
            disabled={generating}
            className="btn-primary h-10 px-4 text-sm inline-flex items-center gap-2"
            data-testid="regenerate-btn"
          >
            <RefreshCw size={14} className={generating ? "animate-spin" : ""} />
            {generating ? "Regenerating…" : "Regenerate"}
          </button>
        }
      />

      {error && <div className="text-sm text-decline mb-4">{error}</div>}

      {!reco?.allocation ? (
        <div className="card-flat p-8 text-center" data-testid="no-reco">
          <div className="text-lg mb-2">No portfolio yet</div>
          <div className="text-sm text-zinc-400 mb-4">Complete your risk profile to generate a recommendation.</div>
          <a href="/onboarding" className="btn-accent inline-flex h-11 px-6 items-center text-sm">Start profiling</a>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="card-flat p-6" data-testid="risk-summary">
            <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Risk category</div>
            <div className="text-3xl font-semibold mt-3">{reco.risk_category}</div>
            <div className="text-sm text-zinc-400">Score · <span className="tabular">{reco.risk_score}/100</span></div>
            <div className="mt-4 h-2 w-full bg-zinc-900 rounded-full overflow-hidden">
              <div className="h-2 bg-[#CCFF00]" style={{ width: `${reco.risk_score}%` }} />
            </div>
            <div className="mt-6 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-400">Monthly investment</span>
                <span className="tabular">{inr(reco.monthly_investment)}</span>
              </div>
            </div>
          </div>

          <div className="card-flat p-6 lg:col-span-2" data-testid="allocation-pie">
            <div className="flex items-center justify-between">
              <div className="text-lg font-medium">Allocation mix</div>
              <div className="text-xs text-zinc-500 tabular">{reco.generated_at?.slice(0, 10)}</div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 items-center gap-4 mt-4">
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" cx="50%" cy="50%" innerRadius={60} outerRadius={95} stroke="#050505" strokeWidth={2}>
                    {pieData.map((d) => <Cell key={d.key} fill={COLORS[d.key]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: "#111", border: "1px solid #27272a" }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-3">
                {pieData.map((d) => (
                  <div key={d.key} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm">
                      <span className="h-2 w-2 rounded-full" style={{ background: COLORS[d.key] }} />
                      {d.name}
                    </span>
                    <span className="text-xl tabular">{d.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card-flat p-6 lg:col-span-3" data-testid="breakdown">
            <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-500 mb-2">Asset breakdown</div>
            <div className="text-lg font-medium mb-4">Expected returns & risk per asset</div>
            <table className="w-full text-sm">
              <thead className="text-zinc-500 text-left">
                <tr className="border-b border-zinc-900">
                  <th className="py-3 font-normal">Asset</th>
                  <th className="py-3 font-normal text-right">Allocation</th>
                  <th className="py-3 font-normal text-right">Expected return</th>
                  <th className="py-3 font-normal text-right">Risk (volatility)</th>
                </tr>
              </thead>
              <tbody>
                {(reco.breakdown || []).map((r) => (
                  <tr key={r.key} className="border-b border-zinc-900 last:border-0">
                    <td className="py-3">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ background: COLORS[r.key] }} />
                        {r.asset}
                      </span>
                    </td>
                    <td className="py-3 text-right tabular">{r.pct}%</td>
                    <td className="py-3 text-right tabular text-growth">{r.expected_return}%</td>
                    <td className="py-3 text-right tabular">{r.risk}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card-flat p-6 lg:col-span-2" data-testid="projection-chart">
            <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-500 mb-2">Projection</div>
            <div className="text-lg font-medium mb-4">Projected portfolio value</div>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={reco.projection || []}>
                <CartesianGrid stroke="#1f1f22" />
                <XAxis dataKey="year" stroke="#52525b" fontSize={12} label={{ value: "years", fill: "#52525b", fontSize: 11, dy: 10 }} />
                <YAxis stroke="#52525b" fontSize={12} tickFormatter={(v) => `${(v/100000).toFixed(0)}L`} />
                <Tooltip contentStyle={{ background: "#111", border: "1px solid #27272a" }} formatter={(v) => inr(v)} />
                <Line type="monotone" dataKey="invested" stroke="#A1A1AA" strokeWidth={2} dot={false} name="Invested" />
                <Line type="monotone" dataKey="value" stroke="#CCFF00" strokeWidth={2.5} dot={false} name="Projected" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="card-flat p-6" data-testid="ai-advice">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#CCFF00] mb-3">
              <Sparkles size={12} /> AI advisor · Claude
            </div>
            <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
              {reco.advice || "Regenerate to create a personalized narrative."}
            </p>
          </div>
        </div>
      )}
      {loading && <div className="text-sm text-zinc-500 mt-6">Loading…</div>}
    </AppShell>
  );
}
