package com.stockflow.ai.service;

import com.stockflow.ai.dto.ForecastContracts.*;

import java.time.LocalDate;
import java.util.*;

/** Pure aggregation boundary, independently testable without Spring or a database. */
public final class ForecastDataAssembler {
    public static final int LOOKBACK_DAYS = 90;
    public static final int MAX_PRODUCTS = 500;
    public static final int AI_BATCH_SIZE = 250;
    public static final long MAX_DAILY_UNITS = 1_000_000_000_000L;
    public static final long MAX_ID = 9_007_199_254_740_991L;

    private ForecastDataAssembler() {}

    public static void validateId(long id) {
        if (id <= 0 || id > MAX_ID) throw new IllegalArgumentException("Invalid identifier.");
    }

    public static void validateHorizon(int horizonDays) {
        if (horizonDays != 7 && horizonDays != 30 && horizonDays != 90) {
            throw new IllegalArgumentException("horizonDays must be 7, 30 or 90.");
        }
    }

    public static Snapshot assemble(WarehouseRef warehouse, LocalDate asOf, String snapshotAt,
            List<StockRow> stocks, List<FirstSale> firstSales, List<SalesDay> salesDays) {
        validateId(warehouse.id());
        if (stocks.size() > MAX_PRODUCTS) throw new IllegalArgumentException("Analysis product limit exceeded.");

        Map<Long, StockRow> stockMap = new LinkedHashMap<>();
        for (StockRow stock : stocks) {
            validateId(stock.productId());
            if (stock.quantity() < 0 || stock.minStock() < 0 || stock.sku() == null || stock.name() == null
                    || stockMap.putIfAbsent(stock.productId(), stock) != null) {
                throw new IllegalArgumentException("Invalid or duplicate stock record.");
            }
        }

        Map<Long, LocalDate> firstMap = new HashMap<>();
        for (FirstSale first : firstSales) {
            LocalDate firstDate = LocalDate.parse(first.date());
            if (!stockMap.containsKey(first.productId()) || firstDate.isAfter(asOf)
                    || firstMap.putIfAbsent(first.productId(), firstDate) != null) {
                throw new IllegalArgumentException("Invalid first-sale history.");
            }
        }

        Map<Long, TreeMap<LocalDate, Long>> daily = new HashMap<>();
        LocalDate oldest = asOf.minusDays(LOOKBACK_DAYS);
        for (SalesDay sale : salesDays) {
            LocalDate day = LocalDate.parse(sale.date());
            LocalDate first = firstMap.get(sale.productId());
            if (!stockMap.containsKey(sale.productId()) || first == null || day.isBefore(first)
                    || day.isBefore(oldest) || !day.isBefore(asOf)
                    || sale.quantity() <= 0 || sale.quantity() > MAX_DAILY_UNITS) {
                throw new IllegalArgumentException("Invalid daily sales aggregate.");
            }
            if (daily.computeIfAbsent(sale.productId(), k -> new TreeMap<>())
                    .putIfAbsent(day, sale.quantity()) != null) {
                throw new IllegalArgumentException("Duplicate daily sales aggregate.");
            }
        }

        List<AiProductInput> inputs = new ArrayList<>(stocks.size());
        for (StockRow stock : stocks) {
            LocalDate first = firstMap.get(stock.productId());
            TreeMap<LocalDate, Long> days = daily.getOrDefault(stock.productId(), new TreeMap<>());
            if (first != null && !first.isBefore(oldest) && first.isBefore(asOf) && !days.containsKey(first)) {
                throw new IllegalArgumentException("Incomplete first sale inside the history window.");
            }
            List<DailySale> history = days.entrySet().stream()
                    .map(day -> new DailySale(day.getKey().toString(), day.getValue())).toList();
            inputs.add(new AiProductInput(stock.productId(), stock.quantity(), stock.minStock(),
                    first == null ? null : first.toString(), history));
        }
        return new Snapshot(warehouse, asOf.toString(), snapshotAt, stocks, inputs);
    }

    public static List<AiRequest> batches(Snapshot snapshot, int horizonDays) {
        validateHorizon(horizonDays);
        List<AiRequest> requests = new ArrayList<>();
        for (int i = 0; i < snapshot.products().size(); i += AI_BATCH_SIZE) {
            requests.add(new AiRequest(snapshot.warehouse().id(), snapshot.asOfDate(), horizonDays,
                    snapshot.products().subList(i, Math.min(i + AI_BATCH_SIZE, snapshot.products().size()))));
        }
        return List.copyOf(requests);
    }
}
