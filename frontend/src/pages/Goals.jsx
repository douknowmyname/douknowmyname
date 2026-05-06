import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import SectionTitle from "@/components/SectionTitle";
import { api, inr, formatApiError } from "@/lib/api";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Trash2, Target as TargetIcon } from "lucide-react";

export default function Goals() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ name: "", target_amount: "", years: 10, monthly_contribution: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data } = await api.get("/goals");
    setItems(data);
  };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      await api.post("/goals", {
        name: form.name,
        target_amount: Number(form.target_amount),
        years: Number(form.years),
        monthly_contribution: Number(form.monthly_contribution),
      });
      setForm({ name: "", target_amount: "", years: 10, monthly_contribution: "" });
      load();
    } catch (e) { setErr(formatApiError(e)); }
    finally { setBusy(false); }
  };

  const remove = async (id) => {
    await api.delete(`/goals/${id}`);
    load();
  };

  return (
    <AppShell>
      <SectionTitle
        eyebrow="Planner"
        title="Goals & simulations"
        subtitle="Project compound-growth for any target. See if your monthly contribution gets you there."
      />

      <form onSubmit={submit} className="card-flat p-6 mb-6" data-testid="goal-form">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <input className="input-dark md:col-span-2" placeholder="Goal name (e.g. Home down-payment)" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-testid="goal-name" />
          <input className="input-dark tabular" type="number" min="1" placeholder="Target (₹)" required value={form.target_amount} onChange={(e) => setForm({ ...form, target_amount: e.target.value })} data-testid="goal-target" />
          <input className="input-dark tabular" type="number" min="1" max="40" placeholder="Years" required value={form.years} onChange={(e) => setForm({ ...form, years: e.target.value })} data-testid="goal-years" />
          <input className="input-dark tabular" type="number" min="0" placeholder="Monthly (₹)" required value={form.monthly_contribution} onChange={(e) => setForm({ ...form, monthly_contribution: e.target.value })} data-testid="goal-monthly" />
        </div>
        <button disabled={busy} className="btn-accent h-11 px-5 mt-4 text-sm" data-testid="goal-submit">
          {busy ? "Simulating…" : "Add & simulate"}
        </button>
        {err && <div className="text-sm text-decline mt-3">{err}</div>}
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" data-testid="goals-list">
        {items.length === 0 && (
          <div className="card-flat p-8 text-sm text-zinc-500 text-center lg:col-span-2">No goals yet.</div>
        )}
        {items.map((g) => (
          <div key={g.id} className="card-flat p-6" data-testid={`goal-card-${g.id}`}>
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-zinc-500">
                  <TargetIcon size={12} /> {g.years} yrs · {inr(g.monthly_contribution)}/mo
                </div>
                <div className="text-xl font-medium mt-1">{g.name}</div>
              </div>
              <button onClick={() => remove(g.id)} className="text-zinc-500 hover:text-decline" data-testid={`goal-delete-${g.id}`}>
                <Trash2 size={14} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-4 text-sm">
              <div>
                <div className="text-[11px] text-zinc-500 uppercase">Target</div>
                <div className="tabular">{inr(g.target_amount)}</div>
              </div>
              <div>
                <div className="text-[11px] text-zinc-500 uppercase">Projected</div>
                <div className={`tabular ${g.on_track ? "text-growth" : "text-white"}`}>{inr(g.projected_final)}</div>
              </div>
              <div>
                <div className="text-[11px] text-zinc-500 uppercase">Status</div>
                <div className={`text-xs ${g.on_track ? "text-growth" : "text-decline"}`}>
                  {g.on_track ? "On track" : "Shortfall"}
                </div>
              </div>
            </div>
            <div className="mt-4">
              <ResponsiveContainer width="100%" height={160}>
                <LineChart data={g.series || []}>
                  <CartesianGrid stroke="#1f1f22" />
                  <XAxis dataKey="year" stroke="#52525b" fontSize={11} />
                  <YAxis stroke="#52525b" fontSize={11} tickFormatter={(v) => `${(v/100000).toFixed(0)}L`} />
                  <Tooltip contentStyle={{ background: "#111", border: "1px solid #27272a" }} formatter={(v) => inr(v)} />
                  <Line type="monotone" dataKey="invested" stroke="#A1A1AA" dot={false} strokeWidth={2} />
                  <Line type="monotone" dataKey="value" stroke="#CCFF00" dot={false} strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
