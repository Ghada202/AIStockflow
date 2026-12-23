package com.stockflow.ai.exception;

import org.springframework.http.HttpStatus;

public final class AiForecastException extends RuntimeException {
    private final HttpStatus status;
    private final String code;

    public AiForecastException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus status() { return status; }
    public String code() { return code; }

    public static AiForecastException unavailable() {
        return new AiForecastException(HttpStatus.SERVICE_UNAVAILABLE, "AI_UNAVAILABLE",
                "Forecast service is unavailable. Please try again later.");
    }

    public static AiForecastException invalidResult() {
        return new AiForecastException(HttpStatus.BAD_GATEWAY, "AI_INVALID_RESPONSE",
                "Forecast service returned an invalid or incomplete result.");
    }

    public static AiForecastException invalidData() {
        return new AiForecastException(HttpStatus.CONFLICT, "FORECAST_INVALID_DATA",
                "Stock or confirmed sales history is inconsistent. Verify inventory data.");
    }
}
