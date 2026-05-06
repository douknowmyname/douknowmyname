import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import SectionTitle from "@/components/SectionTitle";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export default function Profile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState({});
  const [err, setErr] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get("/profile").then(({ data }) => setProfile(data || {}));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(""); setSaved(false);
    try {
      const payload = { ...profile };
      ["age", "dependents", "horizon_years"].forEach(k => { if (payload[k] !== undefined && payload[k] !== "") payload[k] = Number(payload[k]); });
      ["income", "monthly_expenses", "monthly_savings"].forEach(k => { if (payload[k] !== undefined && payload[k] !== "") payload[k] = Number(payload[k]); });
      await api.post("/profile", payload);
      await api.post("/recommendations/generate");
      setSaved(true);
    } catch (e) { setErr(formatApiError(e)); }
    finally { setBusy(false); }
  };

  const field = (key, label, type = "number", props = {}) => (
    <div>
      <label className="text-xs uppercase tracking-widest text-zinc-500 mb-2 block">{label}</label>
      <input
        className="input-dark tabular"
        type={type}
        value={profile[key] ?? ""}
        onChange={(e) => setProfile({ ...profile, [key]: e.target.value })}
        data-testid={`profile-${key}`}
        {...props}
      />
    </div>
  );

  return (
    <AppShell>
      <SectionTitle
        eyebrow="Settings"
        title="Profile"
        subtitle="Your account and risk-profile inputs. Changing these regenerates your allocation."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card-flat p-6" data-testid="account-card">
          <div className="text-[11px] uppercase tracking-widest text-zinc-500 mb-2">Account</div>
          <div className="text-sm text-zinc-400 mb-1">Name</div>
          <div className="font-medium mb-4">{user?.name}</div>
          <div className="text-sm text-zinc-400 mb-1">Email</div>
          <div className="font-medium tabular">{user?.email}</div>
          <div className="text-xs text-zinc-500 mt-6">Role · {user?.role}</div>
        </div>

        <form onSubmit={save} className="card-flat p-6 lg:col-span-2 space-y-4" data-testid="profile-form">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {field("age", "Age")}
            {field("dependents", "Dependents")}
            {field("horizon_years", "Horizon (yrs)")}
            {field("income", "Monthly income (₹)")}
            {field("monthly_expenses", "Monthly expenses (₹)")}
            {field("monthly_savings", "Monthly savings (₹)")}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs uppercase tracking-widest text-zinc-500 mb-2 block">Risk tolerance</label>
              <select className="input-dark" value={profile.risk_tolerance || ""} onChange={(e) => setProfile({ ...profile, risk_tolerance: e.target.value })} data-testid="profile-risk_tolerance">
                <option value="">—</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest text-zinc-500 mb-2 block">Experience</label>
              <select className="input-dark" value={profile.experience || ""} onChange={(e) => setProfile({ ...profile, experience: e.target.value })} data-testid="profile-experience">
                <option value="">—</option>
                <option value="none">None</option>
                <option value="some">Some</option>
                <option value="experienced">Experienced</option>
              </select>
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest text-zinc-500 mb-2 block">Primary goal</label>
              <select className="input-dark" value={profile.primary_goal || ""} onChange={(e) => setProfile({ ...profile, primary_goal: e.target.value })} data-testid="profile-primary_goal">
                <option value="">—</option>
                <option value="wealth">Wealth</option>
                <option value="retirement">Retirement</option>
                <option value="child_edu">Child education</option>
                <option value="home">Home</option>
                <option value="safety">Safety</option>
              </select>
            </div>
          </div>
          {err && <div className="text-sm text-decline">{err}</div>}
          {saved && <div className="text-sm text-growth">Saved. Allocation re-generated.</div>}
          <button disabled={busy} className="btn-accent h-11 px-6 text-sm" data-testid="profile-save">
            {busy ? "Saving…" : "Save & regenerate"}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
