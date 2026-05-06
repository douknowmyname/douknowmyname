import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Sparkles } from "lucide-react";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await login(email.trim(), password);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    const dest = location.state?.from?.pathname || "/dashboard";
    navigate(dest, { replace: true });
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#050505]" data-testid="login-page">
      <div className="flex items-center justify-center p-8">
        <form onSubmit={onSubmit} className="w-full max-w-sm animate-fade-up">
          <Link to="/" className="inline-flex items-center gap-2 mb-10">
            <div className="h-7 w-7 rounded-md bg-[#CCFF00] flex items-center justify-center">
              <Sparkles size={14} className="text-black" />
            </div>
            <span className="font-semibold">WealthOS</span>
          </Link>
          <h1 className="text-3xl font-semibold tracking-tight">Welcome back</h1>
          <p className="text-sm text-zinc-400 mt-2">Log in to your WealthOS account.</p>

          <div className="mt-8 space-y-4">
            <div>
              <label className="text-xs uppercase tracking-widest text-zinc-500 mb-2 block">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-dark"
                data-testid="login-email"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest text-zinc-500 mb-2 block">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-dark"
                data-testid="login-password"
                placeholder="••••••••"
              />
            </div>
            {error && (
              <div className="text-sm text-decline" data-testid="login-error">{error}</div>
            )}
            <button
              type="submit"
              disabled={busy}
              className="btn-primary h-11 w-full text-sm"
              data-testid="login-submit"
            >
              {busy ? "Signing in…" : "Sign in"}
            </button>
            <div className="text-xs text-zinc-500 text-center">
              No account?{" "}
              <Link to="/register" className="text-white underline" data-testid="login-goto-register">
                Create one
              </Link>
            </div>
          </div>
        </form>
      </div>

      <div className="hidden lg:block relative">
        <img
          src="https://images.unsplash.com/photo-1770816306485-862b40ecc402?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NzV8MHwxfHNlYXJjaHwzfHxtaW5pbWFsaXN0JTIwbW9kZXJuJTIwYXJjaGl0ZWN0dXJlJTIwZGFya3xlbnwwfHx8fDE3NzgwNDkxNzJ8MA&ixlib=rb-4.1.0&q=85"
          alt="Architecture"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-black via-black/30 to-transparent" />
        <div className="absolute bottom-10 left-10 max-w-md">
          <div className="text-xs uppercase tracking-[0.25em] text-[#CCFF00] mb-3">
            Wealth architected
          </div>
          <div className="text-2xl font-semibold leading-snug">
            "A portfolio isn't a lottery ticket. It's a structure."
          </div>
        </div>
      </div>
    </div>
  );
}
