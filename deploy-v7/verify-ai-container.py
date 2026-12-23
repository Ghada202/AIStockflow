"""Run INSIDE the private AI container via stdin. No token is printed."""
import json
from datetime import date, timedelta
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError

base = "http://127.0.0.1:8000"
token = Path("/run/secrets/ai_token").read_text(encoding="ascii").strip()
as_of = date.today()
payload = {
    "warehouse_id": 123,
    "as_of_date": as_of.isoformat(),
    "horizon_days": 30,
    "products": [
        {
            "product_id": 101, "on_hand": 30, "minimum_stock": 10,
            "first_sale_date": (as_of - timedelta(days=42)).isoformat(),
            "daily_sales": [
                {"date": (as_of - timedelta(days=n)).isoformat(), "quantity": 3}
                for n in range(42, 0, -1)
            ],
        },
        {"product_id": 102, "on_hand": 0, "minimum_stock": 5,
         "first_sale_date": None, "daily_sales": []},
    ],
}

def require(condition, label):
    if not condition:
        raise SystemExit("FAIL: " + label)

def call(body, key):
    headers = {"Content-Type": "application/json"}
    if key is not None:
        headers["X-StockFlow-AI-Key"] = key
    request = Request(base + "/internal/v1/forecast",
                      data=json.dumps(body).encode("utf-8"), headers=headers, method="POST")
    try:
        with urlopen(request, timeout=20) as response:
            return response.status, json.load(response)
    except HTTPError as error:
        return error.code, None

with urlopen(base + "/healthz", timeout=5) as response:
    health = json.load(response)
require(health.get("status") == "ok", "AI health")
require(call(payload, None)[0] == 401, "Missing-key denial")
require(call(payload, "not-the-secret")[0] == 401, "Wrong-key denial")
require(call({**payload, "horizon_days": 14}, token)[0] == 422, "Invalid horizon")
status, result = call(payload, token)
require(status == 200 and result.get("warehouse_id") == 123, "Authorized inference")
rows = {row["product_id"]: row for row in result["results"]}
p, empty = rows[101], rows[102]
require(p["model"] is not None and p["expected_demand"] == 90.0, "Constant-demand prediction")
require(p["risk"] == "STOCKOUT_RISK" and p["suggested_reorder"] == 70, "Risk/reorder")
require(len(p["history"]) == 42 and len(p["forecast"]) == 30, "Series lengths")
require(empty["model"] is None and empty["expected_demand"] is None and empty["risk"] == "OUT_OF_STOCK",
        "Insufficient-history current stock")
print("PASS: private AI health, key enforcement, validation, actual ML prediction, risk and insufficient history.")
