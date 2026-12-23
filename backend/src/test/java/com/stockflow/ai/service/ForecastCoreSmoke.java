package com.stockflow.ai.service;

import com.stockflow.ai.dto.ForecastContracts.*;
import java.nio.ByteBuffer;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.CompletionException;
import java.util.concurrent.Flow;
import java.util.stream.IntStream;

/** JDK-only contract smoke suite. Also called from ForecastCoreTest under Maven. */
public final class ForecastCoreSmoke {
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 17);
    private static final WarehouseRef WAREHOUSE = new WarehouseRef(1, "MAIN", "Main");
    private static final String SNAPSHOT = "2026-12-17T10:00:00Z";
    private static int checks;

    private ForecastCoreSmoke() {}

    private static void check(boolean ok, String message) {
        if (!ok) throw new AssertionError(message);
        checks++;
    }

    private static void rejects(Runnable action) {
        try {
            action.run();
            throw new AssertionError("An invalid result was accepted");
        } catch (IllegalArgumentException expected) {
            checks++;
        }
    }

    private static List<DayPoint> points(LocalDate first, int count, double units) {
        return IntStream.range(0, count).mapToObj(i ->
                new DayPoint(first.plusDays(i).toString(), units)).toList();
    }

    public static void main(String[] args) {
        runAll();
        System.out.println("PASS: " + checks + " forecast core checks.");
    }

    public static void runAll() {
        checks = 0;
        List<StockRow> stocks = List.of(new StockRow(11, "A11", "Product A", 30, 10),
                new StockRow(12, "B12", "Product B", 0, 5));
        List<FirstSale> first = List.of(new FirstSale(11, TODAY.minusDays(42).toString()));
        List<SalesDay> sales = IntStream.range(0, 42)
                .mapToObj(i -> new SalesDay(11, TODAY.minusDays(42).plusDays(i).toString(), 3)).toList();
        Snapshot snapshot = ForecastDataAssembler.assemble(WAREHOUSE, TODAY, SNAPSHOT, stocks, first, sales);
        List<AiRequest> batches = ForecastDataAssembler.batches(snapshot, 30);
        check(batches.size() == 1, "single batch");
        check(batches.getFirst().products().getFirst().dailySales().size() == 42, "history forwarded");
        check(batches.getFirst().products().get(1).firstSaleDate() == null, "no fabricated history");

        // Same result as V7.1 for stable demand of three units per day.
        AiProductResult predicted = new AiProductResult(11L, 30, 10, 42, 42,
                Model.MOVING_AVERAGE_28, 90d, 0d, TODAY.plusDays(10).toString(),
                70L, 0d, 0d, 4, Risk.STOCKOUT_RISK, points(TODAY.minusDays(42), 42, 3),
                points(TODAY.plusDays(1), 30, 3));
        AiProductResult noHistory = new AiProductResult(12L, 0, 5, 0, 0, null, null, null,
                TODAY.toString(), null, null, null, 0, Risk.OUT_OF_STOCK, List.of(), List.of());
        AiResponse ai = new AiResponse(1L, TODAY.toString(), 30, "7.1.0", List.of(predicted, noHistory));
        ForecastResponseAssembler.validateBatch(batches.getFirst(), ai);
        var result = ForecastResponseAssembler.merge(snapshot, 30, false, batches, List.of(ai));
        check(result.summary().totalProducts() == 2, "total");
        check(result.summary().forecastedProducts() == 1, "forecasted");
        check(result.summary().insufficientHistory() == 1, "insufficient");
        check(result.summary().stockoutRisk() == 1 && result.summary().outOfStock() == 1, "risk counts");
        check(result.summary().reorderCandidates() == 1, "reorder");
        check(result.products().getFirst().productId() == 12, "risk sorting");
        check(result.products().get(1).history().isEmpty() && !result.seriesIncluded(), "list compactness");

        var detail = ForecastResponseAssembler.merge(snapshot, 30, true, batches, List.of(ai));
        check(detail.products().get(1).forecast().size() == 30 && detail.seriesIncluded(), "detail series");

        rejects(() -> ForecastDataAssembler.assemble(WAREHOUSE, TODAY, SNAPSHOT, stocks, first,
                List.of(new SalesDay(11, TODAY.toString(), 1))));
        rejects(() -> ForecastDataAssembler.assemble(WAREHOUSE, TODAY, SNAPSHOT, stocks, first, List.of()));
        rejects(() -> ForecastDataAssembler.assemble(WAREHOUSE, TODAY, SNAPSHOT, stocks, first,
                List.of(sales.getFirst(), sales.getFirst())));
        rejects(() -> ForecastDataAssembler.validateHorizon(14));
        rejects(() -> ForecastDataAssembler.validateId(0));
        rejects(() -> ForecastResponseAssembler.validateBatch(batches.getFirst(),
                new AiResponse(2L, TODAY.toString(), 30, "7.1.0", ai.results())));
        rejects(() -> ForecastResponseAssembler.validateBatch(batches.getFirst(),
                new AiResponse(1L, TODAY.toString(), 30, "7.1.0", List.of(predicted))));
        rejects(() -> ForecastResponseAssembler.validateBatch(batches.getFirst(),
                new AiResponse(1L, TODAY.toString(), 30, "7.1.0", List.of(predicted, predicted))));

        List<StockRow> many = IntStream.rangeClosed(1, 251).mapToObj(i ->
                new StockRow(i, "S" + i, "P" + i, 1, 0)).toList();
        var multi = ForecastDataAssembler.assemble(WAREHOUSE, TODAY, SNAPSHOT, many, List.of(), List.of());
        var split = ForecastDataAssembler.batches(multi, 7);
        check(split.size() == 2 && split.getFirst().products().size() == 250
                && split.getLast().products().size() == 1, "batch cap");
        var empty = ForecastDataAssembler.assemble(WAREHOUSE, TODAY, SNAPSHOT, List.of(), List.of(), List.of());
        check(ForecastResponseAssembler.merge(empty, 7, false, List.of(), List.of())
                .summary().totalProducts() == 0, "empty stock");

        var subscriber = new BoundedBodySubscriber(4);
        class Sub implements Flow.Subscription {
            boolean cancelled;
            @Override public void request(long n) {}
            @Override public void cancel() { cancelled = true; }
        }
        Sub subscription = new Sub();
        subscriber.onSubscribe(subscription);
        subscriber.onNext(List.of(ByteBuffer.wrap(new byte[] {1, 2})));
        subscriber.onNext(List.of(ByteBuffer.wrap(new byte[] {3, 4})));
        subscriber.onComplete();
        check(subscriber.getBody().toCompletableFuture().join().length == 4, "body limit accepted");
        var overflow = new BoundedBodySubscriber(4);
        Sub second = new Sub();
        overflow.onSubscribe(second);
        overflow.onNext(List.of(ByteBuffer.wrap(new byte[5])));
        try {
            overflow.getBody().toCompletableFuture().join();
            throw new AssertionError("Oversized body accepted");
        } catch (CompletionException ex) {
            check(second.cancelled && ex.getCause() instanceof BoundedBodySubscriber.ResponseTooLarge,
                    "oversized body rejected");
        }
    }
}
