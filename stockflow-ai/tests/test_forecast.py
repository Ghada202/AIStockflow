from datetime import date, timedelta
import unittest

from pydantic import ValidationError

from app.forecast import run_forecast
from app.schemas import ForecastRequest

AS_OF = date(2026, 12, 17)


def product(pid=1, on_hand=100, min_stock=10, history_days=56, rate=3, weekday=False):
    first = AS_OF - timedelta(days=history_days)
    sales = []
    for i in range(history_days):
        day = first + timedelta(days=i)
        units = (12 if day.weekday() < 2 else 0) if weekday else rate
        if units:
            sales.append({"date": day.isoformat(), "quantity": units})
    return {
        "product_id": pid, "on_hand": on_hand, "minimum_stock": min_stock,
        "first_sale_date": sales[0]["date"] if sales else first.isoformat(), "daily_sales": sales,
    }


def request(products, horizon=30):
    return ForecastRequest.model_validate({
        "warehouse_id": 5, "as_of_date": AS_OF.isoformat(),
        "horizon_days": horizon, "products": products,
    })


class ForecastTests(unittest.TestCase):
    def test_constant_demand_and_reorder(self):
        result = run_forecast(request([product(on_hand=20)], 7)).results[0]
        self.assertEqual(result.model, "MOVING_AVERAGE_28")
        self.assertEqual(result.expected_demand, 21)
        self.assertEqual(result.projected_stock, 0)
        self.assertEqual(result.suggested_reorder, 11)
        self.assertEqual(result.risk, "STOCKOUT_RISK")
        self.assertEqual(result.estimated_stockout_date, AS_OF + timedelta(days=7))
        self.assertEqual(result.validation_mae_weekly, 0)
        self.assertEqual(len(result.forecast), 7)
        self.assertEqual(result.forecast[0].date, AS_OF + timedelta(days=1))

    def test_weekday_model_can_win_on_weekly_pattern(self):
        result = run_forecast(request([product(weekday=True, history_days=84)], 30)).results[0]
        self.assertEqual(result.model, "WEEKDAY_RIDGE")
        self.assertGreater(result.expected_demand, 0)
        self.assertGreater(result.validation_folds, 0)
        self.assertGreater(max(point.quantity for point in result.forecast),
                           min(point.quantity for point in result.forecast))
        self.assertTrue(all(point.quantity >= 0 for point in result.forecast))

    def test_insufficient_history_is_not_zero_forecast(self):
        result = run_forecast(request([product(history_days=12)])).results[0]
        self.assertEqual(result.risk, "INSUFFICIENT_HISTORY")
        self.assertIsNone(result.expected_demand)
        self.assertIsNone(result.suggested_reorder)
        self.assertEqual(result.history_days, 12)
        self.assertEqual(result.forecast, [])

    def test_zero_stock_can_be_detected_without_history(self):
        result = run_forecast(request([{
            "product_id": 1, "on_hand": 0, "minimum_stock": 5, "first_sale_date": None, "daily_sales": []
        }])).results[0]
        self.assertEqual(result.risk, "OUT_OF_STOCK")
        self.assertEqual(result.estimated_stockout_date, AS_OF)
        self.assertIsNone(result.suggested_reorder)

    def test_actual_below_minimum_is_flagged_even_without_history(self):
        result = run_forecast(request([product(history_days=2, on_hand=2)])).results[0]
        self.assertEqual(result.risk, "BELOW_MINIMUM")
        self.assertIsNone(result.expected_demand)

    def test_sparse_history_does_not_produce_forecast(self):
        p = product(history_days=70, rate=0)
        p["daily_sales"] = [{"date": (AS_OF - timedelta(days=70)).isoformat(), "quantity": 5}]
        row = run_forecast(request([p])).results[0]
        self.assertEqual(row.history_days, 70)
        self.assertEqual(row.nonzero_days, 1)
        self.assertIsNone(row.model)

    def test_horizon_sizes_and_warehouse_identity(self):
        for horizon in (7, 30, 90):
            with self.subTest(horizon=horizon):
                response = run_forecast(request([product(pid=1), product(pid=2, on_hand=1000)], horizon))
                self.assertEqual(response.warehouse_id, 5)
                self.assertEqual(response.horizon_days, horizon)
                self.assertEqual({row.product_id for row in response.results}, {1, 2})
                self.assertEqual(len(response.results[0].forecast), horizon)
                self.assertEqual(response.results[1].risk, "HEALTHY")

    def test_duplicate_daily_dates_rejected(self):
        p = product()
        p["daily_sales"].append(p["daily_sales"][0])
        with self.assertRaises(ValidationError):
            request([p])

    def test_current_day_not_trainable(self):
        p = product()
        p["daily_sales"].append({"date": AS_OF.isoformat(), "quantity": 99})
        with self.assertRaises(ValidationError):
            request([p])

    def test_first_sale_before_window_allows_complete_90_day_series(self):
        p = product(history_days=90)
        p["first_sale_date"] = (AS_OF - timedelta(days=300)).isoformat()
        result = run_forecast(request([p])).results[0]
        self.assertEqual(result.history_days, 90)

    def test_bad_inputs_rejected(self):
        for invalid in (
            {"on_hand": -1}, {"product_id": 0}, {"minimum_stock": "5"}, {"unknown": 1},
            {"first_sale_date": (AS_OF + timedelta(days=1)).isoformat()},
        ):
            with self.subTest(invalid=invalid):
                with self.assertRaises(ValidationError):
                    request([{**product(), **invalid}])
        with self.assertRaises(ValidationError):
            request([product(), product()])
        with self.assertRaises(ValidationError):
            request([product()], 14)

    def test_forecast_repeat_is_deterministic(self):
        value = request([product(weekday=True)])
        self.assertEqual(run_forecast(value).model_dump(), run_forecast(value).model_dump())


if __name__ == "__main__":
    unittest.main()
