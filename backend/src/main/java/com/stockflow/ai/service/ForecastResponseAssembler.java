package com.stockflow.ai.service;

import com.stockflow.ai.dto.ForecastContracts.*;

import java.time.LocalDate;
import java.util.*;

public final class ForecastResponseAssembler {
    private ForecastResponseAssembler() {}

    private static void require(boolean valid, String message) {
        if (!valid) throw new IllegalArgumentException("Invalid AI response: " + message);
    }

    private static boolean nonnegative(Double value) {
        return value != null && Double.isFinite(value) && value >= 0;
    }

    private static void validatePoints(List<DayPoint> points, LocalDate start, int count) {
        require(points != null && points.size() == count, "series length");
        for (int i = 0; i < count; i++) {
            DayPoint point = points.get(i);
            require(point != null && Objects.equals(point.date(), start.plusDays(i).toString())
                    && nonnegative(point.quantity()), "series point");
        }
    }

    /** Reject incomplete results instead of counting their missing products as zero. */
    public static void validateBatch(AiRequest request, AiResponse response) {
        require(response != null, "empty result");
        require(Objects.equals(response.warehouseId(), request.warehouseId())
                && Objects.equals(response.asOfDate(), request.asOfDate())
                && Objects.equals(response.horizonDays(), request.horizonDays())
                && response.modelVersion() != null && !response.modelVersion().isBlank()
                && response.modelVersion().length() <= 80, "snapshot metadata");
        require(response.results() != null && response.results().size() == request.products().size(),
                "result count");

        Map<Long, AiProductInput> expected = new HashMap<>();
        for (AiProductInput input : request.products()) expected.put(input.productId(), input);
        LocalDate asOf = LocalDate.parse(request.asOfDate());

        for (AiProductResult row : response.results()) {
            require(row != null, "empty product");
            AiProductInput input = expected.remove(row.productId());
            require(input != null && Objects.equals(row.onHand(), input.onHand())
                    && Objects.equals(row.minimumStock(), input.minimumStock()), "product identity");
            require(row.historyDays() != null && row.historyDays() >= 0 && row.historyDays() <= 90
                    && row.nonzeroDays() != null && row.nonzeroDays() >= 0 && row.nonzeroDays() <= row.historyDays()
                    && row.validationFolds() != null && row.validationFolds() >= 0 && row.validationFolds() <= 6
                    && row.risk() != null, "history or risk");
            int expectedDays = input.firstSaleDate() == null ? 0 :
                    (int) Math.min(90, java.time.temporal.ChronoUnit.DAYS.between(LocalDate.parse(input.firstSaleDate()), asOf));
            require(expectedDays == row.historyDays(), "history coverage");
            validatePoints(row.history(), asOf.minusDays(row.historyDays()), row.historyDays());

            Map<String, Long> daily = new HashMap<>();
            input.dailySales().forEach(day -> daily.put(day.date(), day.quantity()));
            int observedNonzero = 0;
            for (DayPoint point : row.history()) {
                long quantity = daily.getOrDefault(point.date(), 0L);
                require(point.quantity() == (double) quantity, "historical value mismatch");
                if (quantity > 0) observedNonzero++;
            }
            require(observedNonzero == row.nonzeroDays(), "nonzero count");

            boolean enough = row.historyDays() >= 28 && row.nonzeroDays() >= 4;
            require(enough == (row.model() != null), "model eligibility");
            if (row.model() == null) {
                require(row.expectedDemand() == null && row.projectedStock() == null
                        && row.suggestedReorder() == null && row.validationMaeDaily() == null
                        && row.validationMaeWeekly() == null && row.validationFolds() == 0
                        && row.forecast() != null && row.forecast().isEmpty(), "unsupported prediction");
            } else {
                require(nonnegative(row.expectedDemand()) && nonnegative(row.projectedStock())
                        && row.suggestedReorder() != null && row.suggestedReorder() >= 0
                        && nonnegative(row.validationMaeDaily()) && nonnegative(row.validationMaeWeekly())
                        && row.validationFolds() >= 2, "forecast estimates");
                validatePoints(row.forecast(), asOf.plusDays(1), request.horizonDays());
                double sum = row.forecast().stream().mapToDouble(DayPoint::quantity).sum();
                require(Math.abs(sum - row.expectedDemand()) <= request.horizonDays() * .001 + .002,
                        "forecast total");
                require(Math.abs(Math.max(0d, input.onHand() - row.expectedDemand()) - row.projectedStock()) <= .002,
                        "projected stock");
                double desired = Math.max(0d, Math.ceil(row.expectedDemand() + input.minimumStock() - input.onHand()));
                require(Math.abs(desired - row.suggestedReorder()) <= 1, "reorder estimate");
            }
            if (input.onHand() == 0) {
                require(row.risk() == Risk.OUT_OF_STOCK && request.asOfDate().equals(row.estimatedStockoutDate()),
                        "observed stockout");
            } else {
                require(row.risk() != Risk.OUT_OF_STOCK, "observed stockout");
                if (input.onHand() <= input.minimumStock()) {
                    require(row.risk() == Risk.BELOW_MINIMUM || row.risk() == Risk.STOCKOUT_RISK,
                            "observed minimum");
                }
                if (!enough) {
                    require(row.estimatedStockoutDate() == null
                            && (row.risk() == Risk.BELOW_MINIMUM || row.risk() == Risk.INSUFFICIENT_HISTORY),
                            "unavailable forecast risk");
                }
                if (row.estimatedStockoutDate() != null) {
                    LocalDate date = LocalDate.parse(row.estimatedStockoutDate());
                    require(date.isAfter(asOf) && !date.isAfter(asOf.plusDays(request.horizonDays())),
                            "stockout date");
                }
                if (enough) {
                    // Python classifies against unrounded demand. Allow a tiny tolerance
                    // near boundaries where the wire value is rounded to three decimals.
                    double demand = row.expectedDemand();
                    double remaining = input.onHand() - demand;
                    if (demand > input.onHand() + .001) {
                        require(row.risk() == Risk.STOCKOUT_RISK
                                && row.estimatedStockoutDate() != null, "projected stockout risk");
                    } else if (demand < input.onHand() - .001) {
                        require(row.risk() != Risk.STOCKOUT_RISK
                                && row.estimatedStockoutDate() == null, "unexpected stockout");
                        if (remaining < input.minimumStock() - .001) {
                            require(row.risk() == Risk.BELOW_MINIMUM, "projected minimum risk");
                        } else if (remaining > input.minimumStock() + .001) {
                            require(row.risk() == Risk.HEALTHY, "healthy forecast risk");
                        }
                    }
                    require(row.risk() != Risk.INSUFFICIENT_HISTORY, "model risk mismatch");
                }
            }
        }
        require(expected.isEmpty(), "missing product");
    }

    public static StockForecastResponse merge(Snapshot snapshot, int horizonDays, boolean includeSeries,
            List<AiRequest> requests, List<AiResponse> responses) {
        require(requests.size() == responses.size(), "batch count");
        Map<Long, AiProductResult> all = new HashMap<>();
        String version = null;
        for (int i = 0; i < requests.size(); i++) {
            AiResponse response = responses.get(i);
            validateBatch(requests.get(i), response);
            require(version == null || version.equals(response.modelVersion()), "mixed model versions");
            version = response.modelVersion();
            for (AiProductResult row : response.results()) {
                require(all.putIfAbsent(row.productId(), row) == null, "duplicate result across batches");
            }
        }

        List<ForecastProduct> products = new ArrayList<>();
        for (StockRow stock : snapshot.stocks()) {
            AiProductResult row = all.remove(stock.productId());
            require(row != null, "missing stock result");
            products.add(new ForecastProduct(stock.productId(), stock.sku(), stock.name(), stock.quantity(),
                    stock.minStock(), row.historyDays(), row.nonzeroDays(), row.model(), row.expectedDemand(),
                    row.projectedStock(), row.estimatedStockoutDate(), row.suggestedReorder(),
                    row.validationMaeDaily(), row.validationMaeWeekly(), row.validationFolds(), row.risk(),
                    includeSeries ? List.copyOf(row.history()) : List.of(),
                    includeSeries ? List.copyOf(row.forecast()) : List.of()));
        }
        require(all.isEmpty(), "unknown stock result");
        products.sort(Comparator.comparingInt((ForecastProduct row) -> row.risk().ordinal())
                .thenComparing(ForecastProduct::productId));
        int forecasted = (int) products.stream().filter(p -> p.model() != null).count();
        ForecastSummary summary = new ForecastSummary(products.size(), forecasted, products.size() - forecasted,
                count(products, Risk.OUT_OF_STOCK), count(products, Risk.STOCKOUT_RISK),
                count(products, Risk.BELOW_MINIMUM), count(products, Risk.HEALTHY),
                (int) products.stream().filter(p -> p.suggestedReorder() != null && p.suggestedReorder() > 0).count());
        return new StockForecastResponse(snapshot.warehouse().id(), snapshot.warehouse().code(),
                snapshot.warehouse().name(), snapshot.asOfDate(), snapshot.snapshotAt(), horizonDays,
                version, includeSeries, summary, List.copyOf(products));
    }

    private static int count(List<ForecastProduct> products, Risk risk) {
        return (int) products.stream().filter(p -> p.risk() == risk).count();
    }
}
