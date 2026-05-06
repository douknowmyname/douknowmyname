import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, formatApiError } from "@/lib/api";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";

const QUESTIONS = [
  { key: "age", label: "What is your age?", type: "number", min: 15, max: 100, placeholder: "e.g. 28" },
  { key: "dependents", label: "How many dependents do you support?", type: "number", min: 0, max: 10, placeholder: "0" },
  { key: "income", label: "Monthly income (₹)", type: "number", min: 0, placeholder: "e.g. 60000" },
  { key: "monthly_expenses", label: "Monthly expenses (₹)", type: "number", min: 0, placeholder: "e.g. 30000" },
  { key: "monthly_savings", label: "Monthly savings you can invest (₹)", type: "number", min: 0, placeholder: "e.g. 20000" },
  { key: "risk_tolerance", label: "How much risk can you stomach?", type: "choice",
    options: [
      { value: "low",    label: "Low — I can't sleep if I see red." },
      { value: "medium", label: "Medium — Some dips are OK for long-term gains." },
      { value: "high",   label: "High — Volatility is the price of growth." },
    ]},
  { key: "horizon_years", label: "Investment horizon (years)", type: "number", min: 1, max: 40, placeholder: "e.g. 10" },
  { key: "experience", label: "Your experience with investing", type: "choice",
    options: [
      { value: "none",         label: "None" },
      { value: "some",         label: "Some — I've done a few SIPs" },
      { value: "experienced",  label: "Experienced" },
    ]},
  { key: "primary_goal", label: "What are you saving for?", type: "choice",
    options: [
      { value: "wealth",     label: "Long-term wealth" },
      { value: "retirement", label: "Retirement" },
      { value: "child_edu",  label: "Child's education" },
      { value: "home",       label: "Buying a home" },
      { value: "safety",     label: "Safety net" },
    ]},
];

export default function Onboarding() {
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/profile").then(({ data }) => {
      if (data && data.age) {
        setAnswers(data);
      }
    }).catch(() => {});
  }, []);

  const q = QUESTIONS[idx];
  const progress = ((idx) / QUESTIONS.length) * 100;

  const setValue = (v) => setAnswers((a) => ({ ...a, [q.key]: v }));

  const next = () => {
    if (idx < QUESTIONS.length - 1) setIdx(idx + 1);
    else submit();
  };

  const submit = async () => {
    setSubmitting(true);
    setError("");
    try {
      const payload = { ...answers };
      ["age", "dependents", "horizon_years"].forEach(k => { if (payload[k] !== undefined) payload[k] = Number(payload[k]); });
      ["income", "monthly_expenses", "monthly_savings"].forEach(k => { if (payload[k] !== undefined) payload[k] = Number(payload[k]); });
      await api.post("/profile", payload);
      await api.post("/recommendations/generate");
      navigate("/portfolio");
    } catch (e) {
      setError(formatApiError(e));
    } finally {
      setSubmitting(false);
    }
  };

  const current = answers[q.key];
  const canProceed = q.type === "choice"
    ? !!current
    : current !== undefined && current !== "" && !isNaN(Number(current));

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col" data-testid="onboarding">
      {/* Progress */}
      <div className="w-full h-1 bg-zinc-900">
        <div
          className="h-1 bg-[#CCFF00] transition-all duration-500"
          style={{ width: `${progress}%` }}
          data-testid="onboarding-progress"
        />
      </div>

      <div className="border-b border-zinc-900 px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-md bg-[#CCFF00] flex items-center justify-center">
            <Sparkles size={14} className="text-black" />
          </div>
          <span className="font-semibold">WealthOS</span>
        </div>
        <div className="text-xs text-zinc-500 tabular">
          {idx + 1} / {QUESTIONS.length}
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-2xl animate-fade-up" key={idx}>
          <div className="text-xs uppercase tracking-[0.25em] text-[#CCFF00] mb-6">
            Risk profile · step {idx + 1}
          </div>
          <h2 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-tight">
            {q.label}
          </h2>

          <div className="mt-10">
            {q.type === "number" ? (
              <input
                type="number"
                min={q.min}
                max={q.max}
                placeholder={q.placeholder}
                value={current ?? ""}
                onChange={(e) => setValue(e.target.value)}
                className="input-dark text-2xl tabular h-14"
                autoFocus
                data-testid={`q-${q.key}`}
              />
            ) : (
              <div className="space-y-2">
                {q.options.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setValue(opt.value)}
                    className={`w-full text-left px-5 h-14 rounded-md border transition-colors ${
                      current === opt.value
                        ? "border-[#CCFF00] bg-[#CCFF00]/5"
                        : "border-zinc-800 hover:border-zinc-600"
                    }`}
                    data-testid={`q-${q.key}-${opt.value}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {error && (
            <div className="text-sm text-decline mt-4" data-testid="onboarding-error">{error}</div>
          )}

          <div className="mt-10 flex items-center justify-between">
            <button
              disabled={idx === 0}
              onClick={() => setIdx(idx - 1)}
              className="btn-ghost h-11 px-5 text-sm inline-flex items-center gap-2 disabled:opacity-40"
              data-testid="onboarding-back"
            >
              <ArrowLeft size={14} /> Back
            </button>
            <button
              onClick={next}
              disabled={!canProceed || submitting}
              className="btn-accent h-11 px-6 text-sm inline-flex items-center gap-2 disabled:opacity-40"
              data-testid="onboarding-next"
            >
              {idx === QUESTIONS.length - 1
                ? submitting ? "Building portfolio…" : "Generate portfolio"
                : "Continue"} <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
