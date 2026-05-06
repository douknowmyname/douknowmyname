import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Sparkles } from "lucide-react";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await register(name.trim(), email.trim(), password);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    navigate("/onboarding", { replace: true });
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#050505]" data-testid="register-page">
      <div className="flex items-center justify-center p-8">
        <form onSubmit={onSubmit} className="w-full max-w-sm animate-fade-up">
          <Link to="/" className="inline-flex items-center gap-2 mb-10">
            <div className="h-7 w-7 rounded-md bg-[#CCFF00] flex items-center justify-center">
              <Sparkles size={14} className="text-black" />
            </div>
            <span className="font-semibold">WealthOS</span>
          </Link>
          <h1 className="text-3xl font-semibold tracking-tight">Create your account</h1>
          <p className="text-sm text-zinc-400 mt-2">Two minutes. Real numbers follow.</p>

          <div className="mt-8 space-y-4">
            <div>
              <label className="text-xs uppercase tracking-widest text-zinc-500 mb-2 block">Full name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-dark"
                data-testid="register-name"
                placeholder="Ashmitha A"
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest text-zinc-500 mb-2 block">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-dark"
                data-testid="register-email"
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
                data-testid="register-password"
                placeholder="at least 6 characters"
              />
            </div>
            {error && (
              <div className="text-sm text-decline" data-testid="register-error">{error}</div>
            )}
            <button
              type="submit"
              disabled={busy}
              className="btn-primary h-11 w-full text-sm"
              data-testid="register-submit"
            >
              {busy ? "Creating account…" : "Create account"}
            </button>
            <div className="text-xs text-zinc-500 text-center">
              Already registered?{" "}
              <Link to="/login" className="text-white underline" data-testid="register-goto-login">
                Log in
              </Link>
            </div>
          </div>
        </form>
      </div>

      <div className="hidden lg:block relative">
        <img
          src="https://images.unsplash.com/photo-1744443232079-3300f0d9a4bb?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NzV8MHwxfHNlYXJjaHwxfHxtaW5pbWFsaXN0JTIwbW9kZXJuJTIwYXJjaGl0ZWN0dXJlJTIwZGFya3xlbnwwfHx8fDE3NzgwNDkxNzJ8MA&ixlib=rb-4.1.0&q=85"
          alt="Staircase"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-bl from-black via-black/30 to-transparent" />
      </div>
    </div>
  );
}
