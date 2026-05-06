"""Market data helpers: Alpha Vantage (stocks) + CoinGecko (gold).

Both endpoints are rate-limited on free tiers, so we add a tiny in-memory
TTL cache.
"""
from __future__ import annotations

import os
import time
from typing import Any, Dict, Optional

import httpx

ALPHA_BASE = "https://www.alphavantage.co/query"
COINGECKO_BASE = "https://api.coingecko.com/api/v3"

_cache: Dict[str, tuple[float, Any]] = {}
_CACHE_TTL = 60.0  # seconds


def _cache_get(key: str) -> Optional[Any]:
    v = _cache.get(key)
    if not v:
        return None
    ts, val = v
    if time.time() - ts > _CACHE_TTL:
        _cache.pop(key, None)
        return None
    return val


def _cache_set(key: str, val: Any) -> None:
    _cache[key] = (time.time(), val)


def _alpha_key() -> str:
    return os.environ.get("ALPHA_VANTAGE_KEY", "demo")


async def stock_quote(symbol: str) -> dict:
    symbol = symbol.upper().strip()
    key = f"quote:{symbol}"
    cached = _cache_get(key)
    if cached is not None:
        return cached
    params = {"function": "GLOBAL_QUOTE", "symbol": symbol, "apikey": _alpha_key()}
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.get(ALPHA_BASE, params=params)
        r.raise_for_status()
        data = r.json()
    q = data.get("Global Quote") or {}
    out = {
        "symbol": symbol,
        "price": float(q.get("05. price", 0) or 0),
        "change": float(q.get("09. change", 0) or 0),
        "change_percent": (q.get("10. change percent") or "0%").rstrip("%"),
        "volume": int(float(q.get("06. volume", 0) or 0)),
        "latest_trading_day": q.get("07. latest trading day"),
        "note": data.get("Note") or data.get("Information"),
    }
    try:
        out["change_percent"] = float(out["change_percent"])
    except Exception:
        out["change_percent"] = 0.0
    _cache_set(key, out)
    return out


async def stock_search(query: str) -> list:
    query = query.strip()
    if not query:
        return []
    key = f"search:{query.lower()}"
    cached = _cache_get(key)
    if cached is not None:
        return cached
    params = {"function": "SYMBOL_SEARCH", "keywords": query, "apikey": _alpha_key()}
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.get(ALPHA_BASE, params=params)
        r.raise_for_status()
        data = r.json()
    matches = data.get("bestMatches") or []
    out = []
    for m in matches[:10]:
        out.append({
            "symbol": m.get("1. symbol"),
            "name": m.get("2. name"),
            "type": m.get("3. type"),
            "region": m.get("4. region"),
            "currency": m.get("8. currency"),
        })
    _cache_set(key, out)
    return out


async def stock_daily(symbol: str) -> list:
    """Return the last 30 closing prices for charting."""
    symbol = symbol.upper().strip()
    key = f"daily:{symbol}"
    cached = _cache_get(key)
    if cached is not None:
        return cached
    params = {
        "function": "TIME_SERIES_DAILY",
        "symbol": symbol,
        "apikey": _alpha_key(),
        "outputsize": "compact",
    }
    async with httpx.AsyncClient(timeout=20) as client:
        r = await client.get(ALPHA_BASE, params=params)
        r.raise_for_status()
        data = r.json()
    series = data.get("Time Series (Daily)") or {}
    rows = []
    for date, vals in sorted(series.items())[-30:]:
        rows.append({
            "date": date,
            "close": float(vals.get("4. close", 0) or 0),
            "open": float(vals.get("1. open", 0) or 0),
            "high": float(vals.get("2. high", 0) or 0),
            "low": float(vals.get("3. low", 0) or 0),
        })
    _cache_set(key, rows)
    return rows


async def gold_price(currency: str = "usd") -> dict:
    """Use PAX Gold via CoinGecko as a free gold-price proxy."""
    key = f"gold:{currency}"
    cached = _cache_get(key)
    if cached is not None:
        return cached
    params = {
        "ids": "pax-gold",
        "vs_currencies": currency,
        "include_24hr_change": "true",
        "include_last_updated_at": "true",
    }
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.get(f"{COINGECKO_BASE}/simple/price", params=params)
        r.raise_for_status()
        data = r.json()
    gold = data.get("pax-gold") or {}
    out = {
        "price": gold.get(currency, 0),
        "change_24h": gold.get(f"{currency}_24h_change", 0),
        "currency": currency.upper(),
        "last_updated": gold.get("last_updated_at"),
        "asset": "Gold (PAX Gold)",
    }
    _cache_set(key, out)
    return out
