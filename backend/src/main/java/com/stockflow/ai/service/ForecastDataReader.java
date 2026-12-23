package com.stockflow.ai.service;

import com.stockflow.ai.dto.ForecastContracts.*;
import com.stockflow.ai.exception.AiForecastException;
import com.stockflow.ai.repository.ForecastReadRepository;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.time.format.DateTimeParseException;
import java.util.List;

@Service
public class ForecastDataReader {
    private static final ZoneId ZONE = ZoneId.of("Africa/Tunis");
    private final ForecastReadRepository repository;

    public ForecastDataReader(ForecastReadRepository repository) {
        this.repository = repository;
    }

    /** Capture one consistent stock/history snapshot, commit before contacting Python. */
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ, timeout = 15)
    public Snapshot read(long warehouseId, Long productId) {
        try {
            // Start the REPEATABLE READ snapshot with the warehouse lookup.
            WarehouseRef warehouse = repository.warehouse(warehouseId).orElseThrow(() ->
                    new AiForecastException(HttpStatus.NOT_FOUND, "WAREHOUSE_NOT_FOUND",
                            "Active warehouse not found."));
            Instant now = Instant.now();
            LocalDate asOf = now.atZone(ZONE).toLocalDate();
            OffsetDateTime snapshotTime = now.atOffset(ZoneOffset.UTC);
            OffsetDateTime todayStart = asOf.atStartOfDay(ZONE).toOffsetDateTime();
            OffsetDateTime historyStart = asOf.minusDays(ForecastDataAssembler.LOOKBACK_DAYS)
                    .atStartOfDay(ZONE).toOffsetDateTime();

            List<StockRow> stocks = repository.stocks(warehouseId, productId,
                    ForecastDataAssembler.MAX_PRODUCTS + 1);
            if (productId != null && stocks.isEmpty()) {
                throw new AiForecastException(HttpStatus.NOT_FOUND, "WAREHOUSE_PRODUCT_NOT_FOUND",
                        "Active product stock not found in this warehouse.");
            }
            if (stocks.size() > ForecastDataAssembler.MAX_PRODUCTS) {
                throw new AiForecastException(HttpStatus.UNPROCESSABLE_ENTITY, "FORECAST_PRODUCT_LIMIT",
                        "Too many products in this warehouse. Select a specific product.");
            }
            List<Long> ids = stocks.stream().map(StockRow::productId).toList();
            if (repository.hasInvalidConfirmedHistory(warehouseId, ids, snapshotTime)) {
                throw AiForecastException.invalidData();
            }

            return ForecastDataAssembler.assemble(warehouse, asOf, snapshotTime.toString(), stocks,
                    repository.firstSales(warehouseId, ids, snapshotTime),
                    repository.dailySales(warehouseId, ids, historyStart, todayStart));
        } catch (DataAccessException ex) {
            throw new AiForecastException(HttpStatus.SERVICE_UNAVAILABLE, "FORECAST_DATA_UNAVAILABLE",
                    "Forecast data could not be loaded. Verify the database connection and V6 schema.");
        } catch (IllegalArgumentException | DateTimeParseException | NullPointerException ex) {
            throw AiForecastException.invalidData();
        }
    }
}
