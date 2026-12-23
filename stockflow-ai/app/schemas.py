from datetime import date
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

MAX_HISTORY_DAYS = 90
MAX_PRODUCTS = 250
MAX_UNITS = 2_147_483_647
PositiveId = Annotated[int, Field(strict=True, gt=0, le=9_007_199_254_740_991)]
Units = Annotated[int, Field(strict=True, ge=0, le=MAX_UNITS)]
DailyUnits = Annotated[int, Field(strict=True, ge=0, le=1_000_000_000_000)]
Horizon = Literal[7, 30, 90]
ModelName = Literal["MOVING_AVERAGE_28", "WEEKDAY_RIDGE"]
Risk = Literal[
    "OUT_OF_STOCK", "STOCKOUT_RISK", "BELOW_MINIMUM",
    "INSUFFICIENT_HISTORY", "HEALTHY"
]


class WireModel(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)


class DailySale(WireModel):
    date: date
    quantity: DailyUnits


class ProductInput(WireModel):
    product_id: PositiveId
    on_hand: Units
    minimum_stock: Units
    # First confirmed sale ever observed for this SKU/warehouse.
    # It may predate the 90-day transmitted history; null if never observed.
    first_sale_date: date | None = None
    daily_sales: list[DailySale] = Field(default_factory=list, max_length=MAX_HISTORY_DAYS)

    @model_validator(mode="after")
    def validate_history(self):
        if self.first_sale_date is None and self.daily_sales:
            raise ValueError("first_sale_date is required when history is provided")
        dates = [item.date for item in self.daily_sales]
        if len(set(dates)) != len(dates):
            raise ValueError("daily_sales contains duplicate dates")
        if self.first_sale_date and any(item.date < self.first_sale_date for item in self.daily_sales):
            raise ValueError("sales cannot precede first_sale_date")
        return self


class ForecastRequest(WireModel):
    warehouse_id: PositiveId
    # Tunisia local calendar date of current stock snapshot; exclude this day from training.
    as_of_date: date = Field(ge=date(2000, 1, 1), le=date(2100, 12, 31))
    horizon_days: Horizon
    products: list[ProductInput] = Field(min_length=1, max_length=MAX_PRODUCTS)

    @model_validator(mode="after")
    def validate_products(self):
        ids = [item.product_id for item in self.products]
        if len(set(ids)) != len(ids):
            raise ValueError("duplicate product_id")
        for product in self.products:
            if product.first_sale_date is not None and product.first_sale_date > self.as_of_date:
                raise ValueError("first_sale_date is after as_of_date")
            for sale in product.daily_sales:
                age = (self.as_of_date - sale.date).days
                if not 1 <= age <= MAX_HISTORY_DAYS:
                    raise ValueError("daily_sales must cover only the previous 90 complete days")
            if product.first_sale_date is not None:
                first_age = (self.as_of_date - product.first_sale_date).days
                if 1 <= first_age <= MAX_HISTORY_DAYS and not any(
                    sale.date == product.first_sale_date and sale.quantity > 0 for sale in product.daily_sales
                ):
                    raise ValueError("history is missing the first confirmed sale within the observation window")

        return self


class DayPoint(WireModel):
    date: date
    quantity: float = Field(ge=0)


class ForecastResult(WireModel):
    product_id: PositiveId
    on_hand: Units
    minimum_stock: Units
    history_days: int
    nonzero_days: int
    model: ModelName | None
    expected_demand: float | None
    projected_stock: float | None
    estimated_stockout_date: date | None
    suggested_reorder: int | None
    validation_mae_daily: float | None
    validation_mae_weekly: float | None
    validation_folds: int
    risk: Risk
    history: list[DayPoint]
    forecast: list[DayPoint]


class ForecastResponse(WireModel):
    warehouse_id: PositiveId
    as_of_date: date
    horizon_days: Horizon
    model_version: str
    results: list[ForecastResult]
