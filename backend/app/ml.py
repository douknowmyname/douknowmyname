"""Rule-based ML allocation engine.

Computes a risk score from a questionnaire, classifies the user, and
produces a diversified allocation across Gold / Stocks / Mutual Funds / Insurance.
Also projects compound growth for each asset class.
"""
from __future__ import annotations

from typing import Dict, List


# Expected annual returns and volatility per asset class (India-centric defaults)
ASSET_ASSUMPTIONS = {
    "stocks":      {"return": 0.14, "risk": 0.22, "label": "Stocks"},
    "mutual_funds":{"return": 0.11, "risk": 0.12, "label": "Mutual Funds"},
    "gold":        {"return": 0.08, "risk": 0.10, "label": "Gold"},
    "insurance":   {"return": 0.06, "risk": 0.02, "label": "Insurance"},
}


def compute_risk_score(answers: dict) -> int:
    """
    Expected answer fields (all optional, defaults applied):
      age (int), dependents (int 0-5+), income (float),
      monthly_expenses (float), monthly_savings (float),
      risk_tolerance: 'low' | 'medium' | 'high',
      horizon_years (int), experience: 'none' | 'some' | 'experienced',
      primary_goal: 'wealth' | 'retirement' | 'child_edu' | 'home' | 'safety'
    Returns 0-100.
    """
    score = 50

    age = int(answers.get("age", 30) or 30)
    if age < 25: score += 12
    elif age < 35: score += 8
    elif age < 45: score += 2
    elif age < 55: score -= 6
    else: score -= 15

    deps = int(answers.get("dependents", 0) or 0)
    score -= min(deps, 5) * 3

    income = float(answers.get("income", 0) or 0)
    expenses = float(answers.get("monthly_expenses", 0) or 0)
    savings = float(answers.get("monthly_savings", 0) or 0)
    monthly_income = income / 12 if income > 100000 else income
    surplus_ratio = 0.0
    if monthly_income > 0:
        surplus_ratio = max(0.0, (monthly_income - expenses)) / monthly_income
    score += int(surplus_ratio * 20)
    if savings > 0 and monthly_income > 0:
        score += min(10, int((savings / monthly_income) * 20))

    tol = (answers.get("risk_tolerance") or "medium").lower()
    score += {"low": -15, "medium": 0, "high": 18}.get(tol, 0)

    horizon = int(answers.get("horizon_years", 5) or 5)
    if horizon >= 15: score += 12
    elif horizon >= 10: score += 8
    elif horizon >= 5: score += 3
    else: score -= 8

    exp = (answers.get("experience") or "some").lower()
    score += {"none": -5, "some": 0, "experienced": 8}.get(exp, 0)

    goal = (answers.get("primary_goal") or "wealth").lower()
    score += {"safety": -10, "child_edu": -3, "home": 0,
              "retirement": 3, "wealth": 8}.get(goal, 0)

    return max(0, min(100, score))


def classify(score: int) -> str:
    if score < 35: return "Conservative"
    if score < 65: return "Moderate"
    return "Aggressive"


BASE_ALLOCATIONS = {
    "Conservative": {"gold": 28, "stocks": 10, "mutual_funds": 32, "insurance": 30},
    "Moderate":     {"gold": 18, "stocks": 28, "mutual_funds": 40, "insurance": 14},
    "Aggressive":   {"gold": 10, "stocks": 50, "mutual_funds": 32, "insurance":  8},
}


def allocate(answers: dict) -> dict:
    score = compute_risk_score(answers)
    category = classify(score)
    alloc = dict(BASE_ALLOCATIONS[category])

    # Age adjustment: "100 - age" rule lite
    age = int(answers.get("age", 30) or 30)
    if age >= 50:
        shift = min(alloc["stocks"], 8)
        alloc["stocks"] -= shift
        alloc["insurance"] += shift // 2
        alloc["gold"] += shift - (shift // 2)

    # Normalise to 100
    total = sum(alloc.values())
    if total != 100:
        diff = 100 - total
        alloc["mutual_funds"] += diff

    return {"score": score, "category": category, "allocation": alloc}


def project_growth(monthly_investment: float, allocation: Dict[str, int],
                   years: int = 10) -> List[dict]:
    """Compound-growth projection month by month, blended across assets."""
    # weighted expected monthly return
    weighted = 0.0
    for k, pct in allocation.items():
        assump = ASSET_ASSUMPTIONS.get(k, {"return": 0.08})
        weighted += (pct / 100.0) * assump["return"]
    monthly_rate = weighted / 12.0

    months = max(1, years * 12)
    series = []
    balance = 0.0
    for m in range(1, months + 1):
        balance = balance * (1 + monthly_rate) + monthly_investment
        if m % 3 == 0 or m == 1 or m == months:
            series.append({
                "month": m,
                "year": round(m / 12.0, 2),
                "invested": round(monthly_investment * m, 2),
                "value": round(balance, 2),
            })
    return series


def allocation_returns_breakdown(allocation: Dict[str, int]) -> List[dict]:
    rows = []
    for k, pct in allocation.items():
        assump = ASSET_ASSUMPTIONS.get(k, {})
        rows.append({
            "asset": assump.get("label", k.title()),
            "key": k,
            "pct": pct,
            "expected_return": round(assump.get("return", 0) * 100, 2),
            "risk": round(assump.get("risk", 0) * 100, 2),
        })
    return rows
