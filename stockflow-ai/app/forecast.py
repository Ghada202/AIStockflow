"""Deterministic, read-only SKU demand forecasting and stock-risk calculation."""
from dataclasses import dataclass
from datetime import date, timedelta
import math

import numpy as np
from sklearn.linear_model import Ridge

from .schemas import (
    MAX_HISTORY_DAYS, DayPoint, ForecastRequest, ForecastResponse, ForecastResult,
    ModelName, ProductInput, Risk,
)

MIN_HISTORY_DAYS = 28
MIN_NONZERO_DAYS = 4
MODEL_VERSION = "7.1.0"
CANDIDATES: tuple[ModelName, ...] = ("MOVING_AVERAGE_28", "WEEKDAY_RIDGE")


@dataclass(frozen=True)
class ModelFit:
    model: ModelName
    forecast: np.ndarray
    mae_daily: float
    mae_weekly: float
    folds: int


def history_series(product: ProductInput, as_of: date) -> tuple[list[date], np.ndarray]:
    if product.first_sale_date is None or product.first_sale_date >= as_of:
        return [], np.array([], dtype=float)
    first = max(product.first_sale_date, as_of - timedelta(days=MAX_HISTORY_DAYS))
    dates = [first + timedelta(days=i) for i in range((as_of - first).days)]
    sales = {item.date: item.quantity for item in product.daily_sales}
    return dates, np.array([sales.get(day, 0) for day in dates], dtype=float)


def weekday_features(dates: list[date]) -> np.ndarray:
    return np.eye(7, dtype=float)[[day.weekday() for day in dates]]


def predict(model: ModelName, dates: list[date], values: np.ndarray, future: list[date]) -> np.ndarray:
    if len(values) == 0:
        raise ValueError("empty training history")
    if model == "MOVING_AVERAGE_28":
        return np.full(len(future), float(np.mean(values[-28:])), dtype=float)

    # Regularized supervised regression with weekday features.
    # Give recent observations more weight, with a 28-day half-life.
    ages = np.arange(len(values) - 1, -1, -1, dtype=float)
    weights = np.power(0.5, ages / 28.0)
    estimator = Ridge(alpha=5.0)
    estimator.fit(weekday_features(dates), values, sample_weight=weights)
    return np.maximum(0.0, estimator.predict(weekday_features(future)))


def fit_best(dates: list[date], values: np.ndarray, future: list[date]) -> ModelFit:
    evaluations: list[tuple[float, ModelFit]] = []
    # Walk backwards through non-overlapping 7-day holdouts, never train on
    # observations in the holdout. Up to six folds, >=14 training days each.
    ends = list(range(len(values) - 7, max(13, len(values) - 43), -7))
    if len(ends) < 2:
        raise ValueError("insufficient validation history")
    for model in CANDIDATES:
        daily_errors: list[float] = []
        weekly_errors: list[float] = []
        for end in ends:
            actual = values[end:end + 7]
            estimated = predict(model, dates[:end], values[:end], dates[end:end + 7])
            daily_errors.extend(np.abs(estimated - actual).tolist())
            weekly_errors.append(float(abs(estimated.sum() - actual.sum())))
        mae_daily = float(np.mean(daily_errors))
        mae_weekly = float(np.mean(weekly_errors))
        # Compare the weekly demand error per day and the day's error on the
        # same unit scale. Ties prefer the simpler baseline.
        score = (mae_daily + mae_weekly / 7.0) / 2.0
        fit = ModelFit(model, predict(model, dates, values, future), mae_daily, mae_weekly, len(ends))
        evaluations.append((score, fit))
    baseline, challenger = evaluations
    return challenger[1] if challenger[0] + 1e-9 < baseline[0] else baseline[1]


def risk_for(product: ProductInput, expected: float | None) -> Risk:
    if product.on_hand == 0:
        return "OUT_OF_STOCK"
    if expected is not None and expected + 1e-9 >= product.on_hand:
        return "STOCKOUT_RISK"
    if product.on_hand <= product.minimum_stock or (
        expected is not None and product.on_hand - expected <= product.minimum_stock
    ):
        return "BELOW_MINIMUM"
    return "INSUFFICIENT_HISTORY" if expected is None else "HEALTHY"


def one_product(product: ProductInput, as_of: date, horizon: int) -> ForecastResult:
    dates, values = history_series(product, as_of)
    nonzero_days = int(np.count_nonzero(values))
    # Today's snapshot includes current transactions, so predict from the next whole day
    # to avoid double counting already completed sales today.
    future_dates = [as_of + timedelta(days=i + 1) for i in range(horizon)]
    history = [DayPoint(date=day, quantity=float(quantity)) for day, quantity in zip(dates, values)]
    if len(values) < MIN_HISTORY_DAYS or nonzero_days < MIN_NONZERO_DAYS:
        return ForecastResult(
            product_id=product.product_id, on_hand=product.on_hand, minimum_stock=product.minimum_stock,
            history_days=len(values), nonzero_days=nonzero_days,
            model=None, expected_demand=None, projected_stock=None,
            estimated_stockout_date=as_of if product.on_hand == 0 else None, suggested_reorder=None,
            validation_mae_daily=None, validation_mae_weekly=None, validation_folds=0,
            risk=risk_for(product, None), history=history, forecast=[],
        )

    fit = fit_best(dates, values, future_dates)
    expected = float(fit.forecast.sum())
    if not math.isfinite(expected) or expected < 0:
        raise ValueError("invalid forecast result")
    stockout = as_of if product.on_hand == 0 else next(
        (day for day, cum in zip(future_dates, np.cumsum(fit.forecast)) if cum + 1e-9 >= product.on_hand),
        None,
    )
    reorder = max(0, math.ceil(expected + product.minimum_stock - product.on_hand - 1e-9))
    return ForecastResult(
        product_id=product.product_id, on_hand=product.on_hand, minimum_stock=product.minimum_stock,
        history_days=len(values), nonzero_days=nonzero_days,
        model=fit.model, expected_demand=round(expected, 3),
        projected_stock=round(max(0, product.on_hand - expected), 3),
        estimated_stockout_date=stockout, suggested_reorder=reorder,
        validation_mae_daily=round(fit.mae_daily, 3), validation_mae_weekly=round(fit.mae_weekly, 3),
        validation_folds=fit.folds, risk=risk_for(product, expected), history=history,
        forecast=[DayPoint(date=day, quantity=round(float(q), 3)) for day, q in zip(future_dates, fit.forecast)],
    )


def run_forecast(request: ForecastRequest) -> ForecastResponse:
    return ForecastResponse(
        warehouse_id=request.warehouse_id, as_of_date=request.as_of_date,
        horizon_days=request.horizon_days, model_version=MODEL_VERSION,
        results=[one_product(product, request.as_of_date, request.horizon_days) for product in request.products],
    )
