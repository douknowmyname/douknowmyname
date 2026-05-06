import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import SectionTitle from "@/components/SectionTitle";
import { api, inr, formatApiError } from "@/lib/api";
import { Trash2, Plus } from "lucide-react";

const CATEGORIES = {
  income: ["Salary", "Freelance", "Dividend", "Rental", "Bonus", "Other"],
  expense: ["Rent", "Food", "Transport", "Utilities", "Entertainment", "Shopping", "EMI", "Health", "Education", "Other"],
};

export default function Transactions() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({
    type: "income", category: "Salary", amount: "",
    note: "", date: new Date().toISOString().slice(0, 10),
  });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get("/transactions");
      setItems(data);
    } catch (e) { setErr(formatApiError(e)); }
  };

  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      await api.post("/transactions", { ...form, amount: Number(form.amount) });
      setForm((f) => ({ ...f, amount: "", note: "" }));
      load();
    } catch (e) { setErr(formatApiError(e)); }
    finally { setBusy(false); }
  };

  const remove = async (id) => {
    await api.delete(`/transactions/${id}`);
    setItems((s) => s.filter((t) => t.id !== id));
  };

  const totals = items.reduce(
    (acc, t) => {
      const amt = Number(t.amount) || 0;
      if (t.type === "income") acc.income += amt;
      else acc.expense += amt;
      return acc;
    },
    { income: 0, expense: 0 },
  );

  return (
    <AppShell>
      <SectionTitle
        eyebrow="Ledger"
        title="Transactions"
        subtitle="Track income and expense. Totals feed your risk profile and allocation."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="card-flat p-6">
          <div className="text-[11px] uppercase tracking-widest text-zinc-500">Income</div>
          <div className="text-2xl tabular mt-2 text-growth">{inr(totals.income)}</div>
        </div>
        <div className="card-flat p-6">
          <div className="text-[11px] uppercase tracking-widest text-zinc-500">Expense</div>
          <div className="text-2xl tabular mt-2 text-decline">{inr(totals.expense)}</div>
        </div>
        <div className="card-flat p-6">
          <div className="text-[11px] uppercase tracking-widest text-zinc-500">Net savings</div>
          <div className="text-2xl tabular mt-2">{inr(totals.income - totals.expense)}</div>
        </div>
      </div>

      <form onSubmit={submit} className="card-flat p-6 mb-6" data-testid="tx-form">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <select
            className="input-dark"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value, category: CATEGORIES[e.target.value][0] })}
            data-testid="tx-type"
          >
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
          <select
            className="input-dark"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            data-testid="tx-category"
          >
            {CATEGORIES[form.type].map((c) => <option key={c}>{c}</option>)}
          </select>
          <input
            type="number"
            min="0.01"
            step="0.01"
            placeholder="Amount"
            className="input-dark tabular"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            required
            data-testid="tx-amount"
          />
          <input
            type="date"
            className="input-dark tabular"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            data-testid="tx-date"
          />
          <button disabled={busy} className="btn-accent h-11 text-sm inline-flex items-center justify-center gap-2" data-testid="tx-submit">
            <Plus size={14} /> {busy ? "Adding…" : "Add"}
          </button>
        </div>
        <input
          type="text"
          placeholder="Note (optional)"
          className="input-dark mt-3"
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
          data-testid="tx-note"
        />
        {err && <div className="text-sm text-decline mt-3">{err}</div>}
      </form>

      <div className="card-flat overflow-hidden" data-testid="tx-list">
        {items.length === 0 ? (
          <div className="p-8 text-center text-zinc-500 text-sm">No transactions yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-zinc-500 text-left bg-zinc-950">
              <tr>
                <th className="px-4 py-3 font-normal">Type</th>
                <th className="px-4 py-3 font-normal">Category</th>
                <th className="px-4 py-3 font-normal">Note</th>
                <th className="px-4 py-3 font-normal">Date</th>
                <th className="px-4 py-3 font-normal text-right">Amount</th>
                <th className="px-4 py-3 font-normal w-10" />
              </tr>
            </thead>
            <tbody>
              {items.map((t) => (
                <tr key={t.id} className="border-t border-zinc-900">
                  <td className="px-4 py-3">
                    <span className={`text-xs uppercase ${t.type === "income" ? "text-growth" : "text-decline"}`}>
                      {t.type}
                    </span>
                  </td>
                  <td className="px-4 py-3">{t.category}</td>
                  <td className="px-4 py-3 text-zinc-400">{t.note || "—"}</td>
                  <td className="px-4 py-3 tabular text-zinc-500">{t.date}</td>
                  <td className={`px-4 py-3 text-right tabular ${t.type === "income" ? "text-growth" : "text-white"}`}>
                    {inr(t.amount)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => remove(t.id)} className="text-zinc-500 hover:text-decline" data-testid={`tx-delete-${t.id}`}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AppShell>
  );
}
