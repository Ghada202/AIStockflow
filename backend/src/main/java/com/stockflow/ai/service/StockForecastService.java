package com.stockflow.ai.service;

import com.stockflow.ai.dto.ForecastContracts.*;
import com.stockflow.ai.exception.AiForecastException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Semaphore;

@Service
public class StockForecastService {
    private final ForecastDataReader reader;
    private final AiForecastClient client;
    private final Semaphore capacity = new Semaphore(2, true);

    public StockForecastService(ForecastDataReader reader, AiForecastClient client) {
        this.reader = reader;
        this.client = client;
    }

    /** No open DB transaction while the remote ML inference runs. */
    public StockForecastResponse forecast(long warehouseId, Long productId, int horizonDays) {
        try {
            ForecastDataAssembler.validateId(warehouseId);
            if (productId != null) ForecastDataAssembler.validateId(productId);
            ForecastDataAssembler.validateHorizon(horizonDays);
        } catch (IllegalArgumentException ex) {
            throw new AiForecastException(HttpStatus.BAD_REQUEST, "FORECAST_BAD_REQUEST", ex.getMessage());
        }

        client.ensureAvailable();
        if (!capacity.tryAcquire()) {
            throw new AiForecastException(HttpStatus.TOO_MANY_REQUESTS, "AI_BUSY",
                    "Forecast capacity is busy. Please try again later.");
        }
        try {
            Snapshot snapshot = reader.read(warehouseId, productId);
            List<AiRequest> batches = ForecastDataAssembler.batches(snapshot, horizonDays);
            List<AiResponse> results = new ArrayList<>();
            for (AiRequest batch : batches) {
                AiResponse result = client.predict(batch);
                try {
                    ForecastResponseAssembler.validateBatch(batch, result);
                } catch (RuntimeException ex) {
                    throw AiForecastException.invalidResult();
                }
                results.add(result);
            }
            try {
                return ForecastResponseAssembler.merge(snapshot, horizonDays, productId != null, batches, results);
            } catch (RuntimeException ex) {
                throw AiForecastException.invalidResult();
            }
        } finally {
            capacity.release();
        }
    }
}
