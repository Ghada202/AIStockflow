package com.stockflow.ai.dto;

import java.util.List;

/** Public camelCase DTOs and private AI wire DTOs. The AI client alone uses snake_case. */
public final class ForecastContracts {
    private ForecastContracts() {}

    public enum Risk {
        OUT_OF_STOCK, STOCKOUT_RISK, BELOW_MINIMUM, INSUFFICIENT_HISTORY, HEALTHY
    }

    public enum Model {
        MOVING_AVERAGE_28, WEEKDAY_RIDGE
    }

    public record DayPoint(String date, Double quantity) {}

    public record DailySale(String date, long quantity) {}

    public record AiProductInput(
        long productId,
        int onHand,
        int minimumStock,
        String firstSaleDate,
        List<DailySale> dailySales
    ) {
        public AiProductInput {
            dailySales = List.copyOf(dailySales);
        }
    }

    public record AiRequest(
        long warehouseId,
        String asOfDate,
        int horizonDays,
        List<AiProductInput> products
    ) {
        public AiRequest {
            products = List.copyOf(products);
        }
    }

    public record AiProductResult(
        Long productId,
        Integer onHand,
        Integer minimumStock,
        Integer historyDays,
        Integer nonzeroDays,
        Model model,
        Double expectedDemand,
        Double projectedStock,
        String estimatedStockoutDate,
        Long suggestedReorder,
        Double validationMaeDaily,
        Double validationMaeWeekly,
        Integer validationFolds,
        Risk risk,
        List<DayPoint> history,
        List<DayPoint> forecast
    ) {}

    public record AiResponse(
        Long warehouseId,
        String asOfDate,
        Integer horizonDays,
        String modelVersion,
        List<AiProductResult> results
    ) {}

    public record WarehouseRef(long id, String code, String name) {}

    public record StockRow(long productId, String sku, String name, int quantity, int minStock) {}

    public record FirstSale(long productId, String date) {}

    public record SalesDay(long productId, String date, long quantity) {}

    public record Snapshot(
        WarehouseRef warehouse,
        String asOfDate,
        String snapshotAt,
        List<StockRow> stocks,
        List<AiProductInput> products
    ) {
        public Snapshot {
            stocks = List.copyOf(stocks);
            products = List.copyOf(products);
        }
    }

    public record ForecastProduct(
        long productId,
        String productSku,
        String productName,
        int onHand,
        int minimumStock,
        int historyDays,
        int nonzeroDays,
        Model model,
        Double expectedDemand,
        Double projectedStock,
        String estimatedStockoutDate,
        Long suggestedReorder,
        Double validationMaeDaily,
        Double validationMaeWeekly,
        int validationFolds,
        Risk risk,
        List<DayPoint> history,
        List<DayPoint> forecast
    ) {}

    public record ForecastSummary(
        int totalProducts,
        int forecastedProducts,
        int insufficientHistory,
        int outOfStock,
        int stockoutRisk,
        int belowMinimum,
        int healthy,
        int reorderCandidates
    ) {}

    public record StockForecastResponse(
        long warehouseId,
        String warehouseCode,
        String warehouseName,
        String asOfDate,
        String snapshotAt,
        int horizonDays,
        String modelVersion,
        boolean seriesIncluded,
        ForecastSummary summary,
        List<ForecastProduct> products
    ) {}
}
