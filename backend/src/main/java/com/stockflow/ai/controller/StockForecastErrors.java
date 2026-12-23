package com.stockflow.ai.controller;

import com.stockflow.ai.exception.AiForecastException;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@Order(Ordered.HIGHEST_PRECEDENCE)
@RestControllerAdvice(assignableTypes = StockForecastController.class)
public class StockForecastErrors {
    public record ForecastError(String code, String message, int status) {}

    @ExceptionHandler(AiForecastException.class)
    public ResponseEntity<ForecastError> handle(AiForecastException ex) {
        return ResponseEntity.status(ex.status()).cacheControl(CacheControl.noStore())
                .body(new ForecastError(ex.code(), ex.getMessage(), ex.status().value()));
    }
}
