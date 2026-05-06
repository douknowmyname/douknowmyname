import { Link, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { ArrowRight, Sparkles, PieChart, Target, LineChart, ShieldCheck } from "lucide-react";

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate("/dashboard", { replace: true });
  }, [user, navigate]);

  return (
    <div className="min-h-screen bg-[#050505] text-white" data-testid="landing">
      {/* Nav */}
      <header className="glass-nav sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-md bg-[#CCFF00] flex items-center justify-center">
              <Sparkles size={14} className="text-black" />
            </div>
            <span className="font-semibold tracking-tight">WealthOS</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm text-zinc-400 hover:text-white" data-testid="nav-login">
              Log in
            </Link>
            <Link
              to="/register"
              className="btn-primary h-9 px-4 text-sm inline-flex items-center gap-2"
              data-testid="nav-signup"
            >
              Get started <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-50 pointer-events-none" />
        <div className="max-w-7xl mx-auto px-6 pt-24 pb-20 relative">
          <div className="max-w-4xl animate-fade-up">
            <div className="inline-flex items-center gap-2 border border-zinc-800 rounded-full px-3 py-1 text-xs text-zinc-400 mb-8">
              <span className="h-1.5 w-1.5 rounded-full bg-[#CCFF00]" /> ML-driven wealth management
            </div>
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-semibold tracking-tighter leading-[1.02]">
              Invest with{" "}
              <span className="text-growth">data</span>,<br />
              not gut feel.
            </h1>
            <p className="text-zinc-400 mt-8 max-w-2xl text-lg leading-relaxed">
              WealthOS analyses your income, risk appetite, and goals to build a diversified
              portfolio across gold, stocks, mutual funds, and insurance — with live prices
              and an AI advisor that explains every decision.
            </p>
            <div className="mt-10 flex items-center gap-3">
              <Link
                to="/register"
                className="btn-accent h-12 px-6 inline-flex items-center gap-2 text-sm"
                data-testid="hero-cta-start"
              >
                Start free <ArrowRight size={16} />
              </Link>
              <Link
                to="/login"
                className="btn-ghost h-12 px-6 inline-flex items-center gap-2 text-sm"
                data-testid="hero-cta-login"
              >
                I already have an account
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-6 pb-24">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { key: "risk-profiling", icon: ShieldCheck, title: "Risk profiling", body: "Typeform-style questionnaire scores you 0–100 and classifies your appetite." },
            { key: "smart-allocation", icon: PieChart,    title: "Smart allocation", body: "Gold, stocks, mutual funds, and insurance — diversified by ML rules." },
            { key: "live-prices",    icon: LineChart,   title: "Live prices", body: "Real-time stock quotes via Alpha Vantage and gold via CoinGecko." },
            { key: "goal-simulator", icon: Target,      title: "Goal simulator", body: "Compound growth projections for retirement, home, education." },
          ].map((f) => (
            <div key={f.key} className="card-flat p-6" data-testid={`feature-${f.key}`}>
              <div className="h-9 w-9 rounded-md border border-zinc-800 flex items-center justify-center mb-5">
                <f.icon size={16} className="text-[#CCFF00]" />
              </div>
              <div className="text-base font-medium">{f.title}</div>
              <div className="text-sm text-zinc-400 mt-2 leading-relaxed">{f.body}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="divider-y" />
      <footer className="max-w-7xl mx-auto px-6 py-8 text-xs text-zinc-500 flex justify-between">
        <span>© {new Date().getFullYear()} WealthOS — Built for RNSIT B9</span>
        <span className="tabular">v0.1 · dark</span>
      </footer>
    </div>
  );
}
