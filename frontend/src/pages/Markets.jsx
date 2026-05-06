import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import SectionTitle from "@/components/SectionTitle";
import { api, formatApiError } from "@/lib/api";
import { Search, Plus, Trash2, RefreshCw } from "lucide-react";

export default function Markets() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [watchlist, setWatchlist] = useState([]);
  const [quotes, setQuotes] = useState({});
  const [gold, setGold] = useState(null);
  const [err, setErr] = useState("");
  const [loadingQuotes, setLoadingQuotes] = useState(false);

  const loadWatch = async () => {
    const { data } = await api.get("/watchlist");
    setWatchlist(data);
    if (data.length) fetchQuotes(data);
  };

  const fetchQuotes = async (list) => {
    setLoadingQuotes(true);
    const map = {};
    for (const row of list) {
      try {
        const { data } = await api.get(`/market/stock/quote?symbol=${row.symbol}`);
        map[row.symbol] = data;
      } catch (e) {
        console.error(`quote failed for ${row.symbol}`, e);
        map[row.symbol] = { error: true };
      }
    }
    setQuotes(map);
    setLoadingQuotes(false);
  };

  const loadGold = async () => {
    try {
      const { data } = await api.get("/market/gold?currency=usd");
      setGold(data);
    } catch (e) {
      console.error("gold fetch failed", e);
    }
  };

  useEffect(() => { loadWatch(); loadGold(); }, []);

  const doSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true); setErr("");
    try {
      const { data } = await api.get(`/market/stock/search?q=${encodeURIComponent(query)}`);
      setResults(data.results || []);
    } catch (e) { setErr(formatApiError(e)); }
    finally { setSearching(false); }
  };

  const addSymbol = async (symbol, name) => {
    await api.post("/watchlist", { symbol, name });
    loadWatch();
  };

  const remove = async (symbol) => {
    await api.delete(`/watchlist/${symbol}`);
    loadWatch();
  };

  return (
    <AppShell>
      <SectionTitle
        eyebrow="Markets · Live"
        title="Stocks & gold"
        subtitle="Search stocks via Alpha Vantage, track them, and monitor live gold price."
      />

      {/* Gold */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="card-flat p-6 md:col-span-1" data-testid="gold-widget">
          <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Gold (PAXG)</div>
          <div className="text-4xl tabular mt-2 font-semibold">
            ${Number(gold?.price || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}
          </div>
          <div className={`text-sm tabular mt-1 ${(gold?.change_24h || 0) >= 0 ? "text-growth" : "text-decline"}`}>
            {(gold?.change_24h >= 0 ? "▲" : "▼")} {Math.abs(gold?.change_24h || 0).toFixed(2)}% · 24h
          </div>
          <div className="text-xs text-zinc-500 mt-3">Source: CoinGecko</div>
        </div>

        <form onSubmit={doSearch} className="card-flat p-6 md:col-span-2" data-testid="search-form">
          <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-500 mb-2">Search stock</div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-3.5 text-zinc-500" />
              <input
                className="input-dark pl-9"
                placeholder="AAPL, TCS, MSFT…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                data-testid="search-input"
              />
            </div>
            <button disabled={searching} className="btn-primary h-11 px-5 text-sm" data-testid="search-submit">
              {searching ? "Searching…" : "Search"}
            </button>
          </div>
          {err && <div className="text-sm text-decline mt-3">{err}</div>}
          {results.length > 0 && (
            <div className="mt-4 max-h-56 overflow-auto divide-y divide-zinc-900">
              {results.map((r) => (
                <div key={r.symbol} className="py-2 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium">{r.symbol} <span className="text-zinc-500">· {r.region}</span></div>
                    <div className="text-xs text-zinc-400">{r.name}</div>
                  </div>
                  <button
                    onClick={() => addSymbol(r.symbol, r.name)}
                    className="btn-ghost h-8 px-3 text-xs inline-flex items-center gap-1"
                    data-testid={`add-${r.symbol}`}
                  >
                    <Plus size={12} /> Watch
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>

      {/* Watchlist */}
      <div className="card-flat p-6" data-testid="watchlist">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Watchlist</div>
            <div className="text-lg font-medium">Your tracked stocks</div>
          </div>
          <button
            onClick={() => fetchQuotes(watchlist)}
            className="btn-ghost h-9 px-3 text-xs inline-flex items-center gap-2"
            disabled={loadingQuotes}
            data-testid="refresh-quotes"
          >
            <RefreshCw size={12} className={loadingQuotes ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
        {watchlist.length === 0 ? (
          <div className="text-sm text-zinc-500">Add symbols from the search above.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {watchlist.map((w) => {
              const q = quotes[w.symbol] || {};
              const cp = Number(q.change_percent || 0);
              return (
                <div key={w.symbol} className="card-flat p-5" data-testid={`quote-${w.symbol}`}>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-semibold tracking-tight">{w.symbol}</div>
                      <div className="text-xs text-zinc-500 truncate max-w-[200px]">{w.name || "—"}</div>
                    </div>
                    <button onClick={() => remove(w.symbol)} className="text-zinc-500 hover:text-decline" data-testid={`remove-${w.symbol}`}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="mt-3 text-2xl tabular font-semibold">
                    {q.price ? `$${Number(q.price).toLocaleString("en-US", { maximumFractionDigits: 2 })}` : "—"}
                  </div>
                  <div className={`text-xs tabular mt-1 ${cp >= 0 ? "text-growth" : "text-decline"}`}>
                    {q.price ? `${cp >= 0 ? "▲" : "▼"} ${Math.abs(cp).toFixed(2)}%` : (q.note || "loading…")}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
