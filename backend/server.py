"""Wealth Management System — FastAPI backend."""
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import logging
import os
from datetime import datetime, timezone
from typing import List, Optional

from bson import ObjectId
from fastapi import APIRouter, Depends, FastAPI, HTTPException, Query, Request, Response
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field
from starlette.middleware.cors import CORSMiddleware

from app.auth import (
    build_get_current_user,
    clear_auth_cookies,
    clear_login_attempts,
    create_access_token,
    create_refresh_token,
    hash_password,
    is_locked_out,
    record_failed_login,
    sanitize_user,
    seed_admin,
    set_auth_cookies,
    verify_password,
)
from app.llm import generate_advice
from app.market import gold_price, stock_daily, stock_quote, stock_search
from app.ml import (
    allocate,
    allocation_returns_breakdown,
    project_growth,
)

# -----------------------------------------------------------------------------
# DB
# -----------------------------------------------------------------------------
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

# -----------------------------------------------------------------------------
# App
# -----------------------------------------------------------------------------
app = FastAPI(title="WealthOS API")
api = APIRouter(prefix="/api")
get_current_user = build_get_current_user(db)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("wealthos")

# -----------------------------------------------------------------------------
# Models
# -----------------------------------------------------------------------------
class RegisterIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class ProfileIn(BaseModel):
    age: int = Field(ge=15, le=100)
    dependents: int = Field(ge=0, le=10)
    income: float = Field(ge=0)
    monthly_expenses: float = Field(ge=0)
    monthly_savings: float = Field(ge=0)
    risk_tolerance: str  # low | medium | high
    horizon_years: int = Field(ge=1, le=40)
    experience: str  # none | some | experienced
    primary_goal: str  # wealth | retirement | child_edu | home | safety


class TransactionIn(BaseModel):
    type: str  # income | expense
    category: str
    amount: float = Field(gt=0)
    note: Optional[str] = None
    date: Optional[str] = None  # ISO date


class GoalIn(BaseModel):
    name: str
    target_amount: float = Field(gt=0)
    years: int = Field(ge=1, le=40)
    monthly_contribution: float = Field(ge=0)


class WatchlistIn(BaseModel):
    symbol: str
    name: Optional[str] = None


# -----------------------------------------------------------------------------
# Utils
# -----------------------------------------------------------------------------
def _iso(dt: datetime) -> str:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.isoformat()


def _client_identifier(request: Request, email: str) -> str:
    ip = request.client.host if request.client else "unknown"
    return f"{ip}:{email.lower()}"


# -----------------------------------------------------------------------------
# Auth Routes
# -----------------------------------------------------------------------------
@api.post("/auth/register")
async def register(data: RegisterIn, response: Response):
    email = data.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    doc = {
        "email": email,
        "password_hash": hash_password(data.password),
        "name": data.name.strip(),
        "role": "user",
        "created_at": datetime.now(timezone.utc),
    }
    res = await db.users.insert_one(doc)
    uid = str(res.inserted_id)
    access = create_access_token(uid, email)
    refresh = create_refresh_token(uid)
    set_auth_cookies(response, access, refresh)
    return {"user": sanitize_user({**doc, "_id": res.inserted_id}),
            "access_token": access}


@api.post("/auth/login")
async def login(data: LoginIn, request: Request, response: Response):
    email = data.email.lower()
    ident = _client_identifier(request, email)
    if await is_locked_out(db, ident):
        raise HTTPException(status_code=429,
                            detail="Too many attempts. Try again in 15 minutes.")
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        await record_failed_login(db, ident)
        raise HTTPException(status_code=401, detail="Invalid credentials")
    await clear_login_attempts(db, ident)
    uid = str(user["_id"])
    access = create_access_token(uid, email)
    refresh = create_refresh_token(uid)
    set_auth_cookies(response, access, refresh)
    return {"user": sanitize_user(user), "access_token": access}


@api.post("/auth/logout")
async def logout(response: Response, user=Depends(get_current_user)):
    clear_auth_cookies(response)
    return {"ok": True}


@api.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return user


# -----------------------------------------------------------------------------
# Profile Routes
# -----------------------------------------------------------------------------
@api.get("/profile")
async def get_profile(user=Depends(get_current_user)):
    doc = await db.profiles.find_one({"user_id": user["id"]}, {"_id": 0})
    return doc or {}


@api.post("/profile")
async def save_profile(data: ProfileIn, user=Depends(get_current_user)):
    payload = data.model_dump()
    alloc = allocate(payload)
    doc = {
        **payload,
        "user_id": user["id"],
        "risk_score": alloc["score"],
        "risk_category": alloc["category"],
        "updated_at": _iso(datetime.now(timezone.utc)),
    }
    await db.profiles.update_one(
        {"user_id": user["id"]},
        {"$set": doc},
        upsert=True,
    )
    return {**doc, "allocation": alloc["allocation"]}


# -----------------------------------------------------------------------------
# Transactions
# -----------------------------------------------------------------------------
@api.get("/transactions")
async def list_transactions(user=Depends(get_current_user),
                            limit: int = Query(100, ge=1, le=500)):
    cur = db.transactions.find({"user_id": user["id"]}, {"_id": 0}) \
        .sort("created_at", -1).limit(limit)
    return await cur.to_list(limit)


@api.post("/transactions")
async def create_transaction(data: TransactionIn, user=Depends(get_current_user)):
    if data.type not in ("income", "expense"):
        raise HTTPException(status_code=400, detail="type must be income|expense")
    now = datetime.now(timezone.utc)
    doc = {
        "id": str(ObjectId()),
        "user_id": user["id"],
        "type": data.type,
        "category": data.category.strip(),
        "amount": float(data.amount),
        "note": (data.note or "").strip(),
        "date": data.date or now.date().isoformat(),
        "created_at": _iso(now),
    }
    await db.transactions.insert_one(dict(doc))
    return doc


@api.delete("/transactions/{tid}")
async def delete_transaction(tid: str, user=Depends(get_current_user)):
    res = await db.transactions.delete_one({"id": tid, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}


@api.get("/transactions/summary")
async def transactions_summary(user=Depends(get_current_user)):
    cur = db.transactions.find({"user_id": user["id"]}, {"_id": 0})
    items = await cur.to_list(1000)
    by_month: dict[str, dict[str, float]] = {}
    income_total = expense_total = 0.0
    cat_expense: dict[str, float] = {}
    for it in items:
        ym = (it.get("date") or "")[:7] or "unknown"
        by_month.setdefault(ym, {"income": 0.0, "expense": 0.0})
        amt = float(it.get("amount", 0) or 0)
        if it["type"] == "income":
            by_month[ym]["income"] += amt
            income_total += amt
        else:
            by_month[ym]["expense"] += amt
            expense_total += amt
            cat_expense[it["category"]] = cat_expense.get(it["category"], 0) + amt
    months_series = [
        {"month": m, "income": round(v["income"], 2),
         "expense": round(v["expense"], 2),
         "savings": round(v["income"] - v["expense"], 2)}
        for m, v in sorted(by_month.items())
    ]
    top_cats = sorted(
        [{"category": k, "amount": round(v, 2)} for k, v in cat_expense.items()],
        key=lambda x: x["amount"], reverse=True,
    )[:6]
    return {
        "income_total": round(income_total, 2),
        "expense_total": round(expense_total, 2),
        "savings_total": round(income_total - expense_total, 2),
        "months": months_series,
        "top_expense_categories": top_cats,
    }


# -----------------------------------------------------------------------------
# Goals
# -----------------------------------------------------------------------------
@api.get("/goals")
async def list_goals(user=Depends(get_current_user)):
    cur = db.goals.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1)
    return await cur.to_list(200)


@api.post("/goals")
async def create_goal(data: GoalIn, user=Depends(get_current_user)):
    profile = await db.profiles.find_one({"user_id": user["id"]}, {"_id": 0}) or {}
    alloc = allocate(profile) if profile else {"allocation":
        {"gold": 20, "stocks": 30, "mutual_funds": 35, "insurance": 15}}
    series = project_growth(
        monthly_investment=float(data.monthly_contribution),
        allocation=alloc["allocation"] if isinstance(alloc, dict) and "allocation" in alloc else alloc,
        years=int(data.years),
    )
    projected_final = series[-1]["value"] if series else 0
    doc = {
        "id": str(ObjectId()),
        "user_id": user["id"],
        "name": data.name.strip(),
        "target_amount": float(data.target_amount),
        "years": int(data.years),
        "monthly_contribution": float(data.monthly_contribution),
        "projected_final": projected_final,
        "on_track": projected_final >= data.target_amount,
        "series": series,
        "created_at": _iso(datetime.now(timezone.utc)),
    }
    await db.goals.insert_one(dict(doc))
    return doc


@api.delete("/goals/{gid}")
async def delete_goal(gid: str, user=Depends(get_current_user)):
    res = await db.goals.delete_one({"id": gid, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}


# -----------------------------------------------------------------------------
# Recommendations (ML + AI narrative)
# -----------------------------------------------------------------------------
@api.post("/recommendations/generate")
async def generate_recommendations(user=Depends(get_current_user)):
    profile = await db.profiles.find_one({"user_id": user["id"]}, {"_id": 0})
    if not profile:
        raise HTTPException(status_code=400, detail="Complete your risk profile first")
    result = allocate(profile)
    monthly_inv = float(profile.get("monthly_savings") or 0) or \
                  max(0.0, float(profile.get("income", 0) or 0) / 12 - float(profile.get("monthly_expenses", 0) or 0))
    series = project_growth(monthly_inv, result["allocation"],
                            years=int(profile.get("horizon_years", 10) or 10))
    breakdown = allocation_returns_breakdown(result["allocation"])
    advice = await generate_advice(profile, result["allocation"],
                                   result["category"], result["score"])
    doc = {
        "user_id": user["id"],
        "risk_score": result["score"],
        "risk_category": result["category"],
        "allocation": result["allocation"],
        "breakdown": breakdown,
        "projection": series,
        "advice": advice,
        "monthly_investment": round(monthly_inv, 2),
        "generated_at": _iso(datetime.now(timezone.utc)),
    }
    await db.recommendations.update_one(
        {"user_id": user["id"]}, {"$set": doc}, upsert=True,
    )
    return doc


@api.get("/recommendations")
async def get_recommendations(user=Depends(get_current_user)):
    doc = await db.recommendations.find_one({"user_id": user["id"]}, {"_id": 0})
    return doc or {}


# -----------------------------------------------------------------------------
# Market
# -----------------------------------------------------------------------------
@api.get("/market/stock/quote")
async def market_quote(symbol: str = Query(..., min_length=1, max_length=10)):
    return await stock_quote(symbol)


@api.get("/market/stock/search")
async def market_search(q: str = Query(..., min_length=1, max_length=40)):
    return {"results": await stock_search(q)}


@api.get("/market/stock/daily")
async def market_daily(symbol: str = Query(..., min_length=1, max_length=10)):
    return {"symbol": symbol.upper(), "series": await stock_daily(symbol)}


@api.get("/market/gold")
async def market_gold(currency: str = Query("usd", min_length=3, max_length=3)):
    return await gold_price(currency.lower())


# -----------------------------------------------------------------------------
# Watchlist
# -----------------------------------------------------------------------------
@api.get("/watchlist")
async def list_watchlist(user=Depends(get_current_user)):
    cur = db.watchlist.find({"user_id": user["id"]}, {"_id": 0})
    return await cur.to_list(100)


@api.post("/watchlist")
async def add_watchlist(data: WatchlistIn, user=Depends(get_current_user)):
    symbol = data.symbol.upper().strip()
    doc = {
        "id": str(ObjectId()),
        "user_id": user["id"],
        "symbol": symbol,
        "name": (data.name or "").strip(),
        "created_at": _iso(datetime.now(timezone.utc)),
    }
    await db.watchlist.update_one(
        {"user_id": user["id"], "symbol": symbol},
        {"$setOnInsert": dict(doc)},
        upsert=True,
    )
    return doc


@api.delete("/watchlist/{symbol}")
async def remove_watchlist(symbol: str, user=Depends(get_current_user)):
    res = await db.watchlist.delete_one({"user_id": user["id"],
                                         "symbol": symbol.upper()})
    return {"ok": res.deleted_count > 0}


# -----------------------------------------------------------------------------
# Analytics
# -----------------------------------------------------------------------------
@api.get("/analytics/overview")
async def analytics_overview(user=Depends(get_current_user)):
    profile = await db.profiles.find_one({"user_id": user["id"]}, {"_id": 0}) or {}
    reco = await db.recommendations.find_one({"user_id": user["id"]}, {"_id": 0}) or {}
    tx = await db.transactions.find({"user_id": user["id"]}, {"_id": 0}).to_list(1000)
    income = sum(float(t.get("amount", 0)) for t in tx if t.get("type") == "income")
    expense = sum(float(t.get("amount", 0)) for t in tx if t.get("type") == "expense")
    savings = income - expense
    savings_rate = round((savings / income * 100), 2) if income > 0 else 0
    return {
        "profile": profile,
        "recommendation": reco,
        "income_total": round(income, 2),
        "expense_total": round(expense, 2),
        "savings_total": round(savings, 2),
        "savings_rate": savings_rate,
    }


# -----------------------------------------------------------------------------
# Health
# -----------------------------------------------------------------------------
@api.get("/")
async def root():
    return {"service": "wealthos", "status": "ok"}


# -----------------------------------------------------------------------------
# App wire-up
# -----------------------------------------------------------------------------
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get("FRONTEND_URL", "*"), "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    await db.profiles.create_index("user_id", unique=True)
    await db.transactions.create_index([("user_id", 1), ("created_at", -1)])
    await db.goals.create_index([("user_id", 1), ("created_at", -1)])
    await db.watchlist.create_index([("user_id", 1), ("symbol", 1)], unique=True)
    await db.recommendations.create_index("user_id", unique=True)
    await db.login_attempts.create_index("identifier")
    await seed_admin(db)
    logger.info("WealthOS API ready.")


@app.on_event("shutdown")
async def on_shutdown():
    client.close()
