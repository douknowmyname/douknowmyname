"""WealthOS backend API tests."""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://wealth-builder-1242.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@wealthos.io")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "Admin@12345")
TEST_USER_PASSWORD = os.environ.get("TEST_USER_PASSWORD", "TestUser@123")


# ---------- fixtures ----------
@pytest.fixture(scope="session")
def admin_token():
    r = requests.post(f"{API}/auth/login",
                      json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
                      timeout=20)
    assert r.status_code == 200, f"admin login failed: {r.status_code} {r.text}"
    return r.json()["access_token"]


@pytest.fixture(scope="session")
def new_user():
    """Register a fresh test user."""
    unique = uuid.uuid4().hex[:8]
    email = f"test_user_{unique}@example.com"
    password = TEST_USER_PASSWORD
    r = requests.post(f"{API}/auth/register",
                      json={"name": "Test User", "email": email, "password": password},
                      timeout=20)
    assert r.status_code == 200, f"register failed: {r.status_code} {r.text}"
    data = r.json()
    return {"email": email, "password": password,
            "token": data["access_token"], "user": data["user"]}


def auth(token):
    return {"Authorization": f"Bearer {token}"}


# ---------- health ----------
class TestHealth:
    def test_root(self):
        r = requests.get(f"{API}/", timeout=10)
        assert r.status_code == 200
        data = r.json()
        assert data.get("status") == "ok"


# ---------- auth ----------
class TestAuth:
    def test_admin_login_returns_token_and_cookies(self):
        r = requests.post(f"{API}/auth/login",
                          json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
                          timeout=20)
        assert r.status_code == 200
        data = r.json()
        assert "access_token" in data and isinstance(data["access_token"], str)
        assert data["user"]["email"] == ADMIN_EMAIL
        assert data["user"]["role"] == "admin"
        # httpOnly cookies
        cookies = {c.name: c for c in r.cookies}
        assert "access_token" in cookies
        assert "refresh_token" in cookies

    def test_register_unique(self, new_user):
        assert new_user["user"]["email"].startswith("test_user_") or \
               new_user["user"]["email"].startswith("TEST_user_".lower())
        assert "id" in new_user["user"]

    def test_register_duplicate(self, new_user):
        r = requests.post(f"{API}/auth/register",
                          json={"name": "Dup", "email": new_user["email"],
                                "password": new_user["password"]},
                          timeout=20)
        assert r.status_code == 400

    def test_login_wrong_password(self, new_user):
        r = requests.post(f"{API}/auth/login",
                          json={"email": new_user["email"], "password": "WRONG_pw_1!"},
                          timeout=20)
        assert r.status_code == 401

    def test_me_with_bearer(self, new_user):
        r = requests.get(f"{API}/auth/me", headers=auth(new_user["token"]), timeout=20)
        assert r.status_code == 200
        assert r.json()["email"] == new_user["email"]

    def test_me_requires_auth(self):
        r = requests.get(f"{API}/auth/me", timeout=20)
        assert r.status_code == 401


# ---------- profile ----------
PROFILE_PAYLOAD = {
    "age": 28, "dependents": 1, "income": 1200000, "monthly_expenses": 40000,
    "monthly_savings": 30000, "risk_tolerance": "high", "horizon_years": 15,
    "experience": "some", "primary_goal": "wealth",
}


class TestProfile:
    def test_save_and_get(self, new_user):
        r = requests.post(f"{API}/profile", json=PROFILE_PAYLOAD,
                          headers=auth(new_user["token"]), timeout=20)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "risk_score" in data and 0 <= data["risk_score"] <= 100
        assert data["risk_category"] in ("Conservative", "Moderate", "Aggressive")
        alloc = data["allocation"]
        assert sum(alloc.values()) == 100
        # GET verifies persistence
        r2 = requests.get(f"{API}/profile", headers=auth(new_user["token"]), timeout=20)
        assert r2.status_code == 200
        assert r2.json()["age"] == PROFILE_PAYLOAD["age"]

    def test_profile_requires_auth(self):
        r = requests.post(f"{API}/profile", json=PROFILE_PAYLOAD, timeout=20)
        assert r.status_code == 401


# ---------- recommendations ----------
class TestRecommendations:
    def test_generate_with_advice(self, new_user):
        # ensure profile exists
        requests.post(f"{API}/profile", json=PROFILE_PAYLOAD,
                      headers=auth(new_user["token"]), timeout=20)
        r = requests.post(f"{API}/recommendations/generate",
                          headers=auth(new_user["token"]), timeout=90)
        assert r.status_code == 200, r.text
        data = r.json()
        assert sum(data["allocation"].values()) == 100
        assert isinstance(data["projection"], list) and len(data["projection"]) > 0
        assert isinstance(data["breakdown"], list) and len(data["breakdown"]) == 4
        assert isinstance(data["advice"], str) and len(data["advice"]) > 30

    def test_get_latest(self, new_user):
        r = requests.get(f"{API}/recommendations",
                         headers=auth(new_user["token"]), timeout=20)
        assert r.status_code == 200
        assert "allocation" in r.json()


# ---------- transactions ----------
class TestTransactions:
    def test_crud_and_summary(self, new_user):
        h = auth(new_user["token"])
        # create income
        r1 = requests.post(f"{API}/transactions",
                           json={"type": "income", "category": "Salary",
                                 "amount": 50000, "note": "Nov"}, headers=h, timeout=20)
        assert r1.status_code == 200, r1.text
        tx_id = r1.json()["id"]

        # create expense
        r2 = requests.post(f"{API}/transactions",
                           json={"type": "expense", "category": "Food",
                                 "amount": 2500}, headers=h, timeout=20)
        assert r2.status_code == 200

        # list
        r3 = requests.get(f"{API}/transactions", headers=h, timeout=20)
        assert r3.status_code == 200
        assert len(r3.json()) >= 2

        # summary
        r4 = requests.get(f"{API}/transactions/summary", headers=h, timeout=20)
        assert r4.status_code == 200
        s = r4.json()
        assert s["income_total"] >= 50000
        assert s["expense_total"] >= 2500

        # delete
        r5 = requests.delete(f"{API}/transactions/{tx_id}", headers=h, timeout=20)
        assert r5.status_code == 200


# ---------- goals ----------
class TestGoals:
    def test_create_goal(self, new_user):
        h = auth(new_user["token"])
        r = requests.post(f"{API}/goals",
                          json={"name": "Retirement", "target_amount": 5000000,
                                "years": 10, "monthly_contribution": 25000},
                          headers=h, timeout=20)
        assert r.status_code == 200, r.text
        g = r.json()
        assert "on_track" in g
        assert isinstance(g["series"], list) and len(g["series"]) > 0

        # list
        r2 = requests.get(f"{API}/goals", headers=h, timeout=20)
        assert r2.status_code == 200
        assert any(x["id"] == g["id"] for x in r2.json())


# ---------- market ----------
class TestMarket:
    def test_stock_quote(self):
        r = requests.get(f"{API}/market/stock/quote", params={"symbol": "IBM"}, timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["symbol"] == "IBM"
        # price may be 0 only if rate-limited; treat as soft warning
        if data.get("note"):
            pytest.skip(f"Alpha Vantage rate-limited: {data['note']}")
        assert data["price"] > 0

    def test_stock_search(self):
        r = requests.get(f"{API}/market/stock/search", params={"q": "apple"}, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert "results" in data and isinstance(data["results"], list)

    def test_gold_usd(self):
        r = requests.get(f"{API}/market/gold", params={"currency": "usd"}, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert float(data.get("price", 0)) > 0
        assert data["currency"] == "USD"


# ---------- watchlist ----------
class TestWatchlist:
    def test_crud_isolation(self, new_user):
        h = auth(new_user["token"])
        r = requests.post(f"{API}/watchlist",
                         json={"symbol": "ibm", "name": "IBM"}, headers=h, timeout=20)
        assert r.status_code == 200
        assert r.json()["symbol"] == "IBM"
        r2 = requests.get(f"{API}/watchlist", headers=h, timeout=20)
        assert r2.status_code == 200
        assert any(x["symbol"] == "IBM" for x in r2.json())
        r3 = requests.delete(f"{API}/watchlist/IBM", headers=h, timeout=20)
        assert r3.status_code == 200
        assert r3.json()["ok"] is True


# ---------- analytics ----------
class TestAnalytics:
    def test_overview(self, new_user):
        h = auth(new_user["token"])
        r = requests.get(f"{API}/analytics/overview", headers=h, timeout=20)
        assert r.status_code == 200, r.text
        data = r.json()
        for key in ("profile", "recommendation", "income_total",
                    "expense_total", "savings_total", "savings_rate"):
            assert key in data


# ---------- auth protection ----------
class TestAuthProtection:
    @pytest.mark.parametrize("method,url", [
        ("get", "/profile"),
        ("post", "/profile"),
        ("get", "/transactions"),
        ("get", "/transactions/summary"),
        ("get", "/goals"),
        ("get", "/watchlist"),
        ("get", "/recommendations"),
        ("post", "/recommendations/generate"),
        ("get", "/analytics/overview"),
    ])
    def test_requires_auth(self, method, url):
        r = requests.request(method, f"{API}{url}", timeout=20)
        assert r.status_code == 401
