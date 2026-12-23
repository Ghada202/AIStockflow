import { getErrorStatus } from "../../../lib/errors";
import { InvalidForecastResponse } from "./forecastDomain";

export function forecastErrorMessage(error: unknown): string {
    if (error instanceof InvalidForecastResponse) return "The server returned an incomplete or incompatible response. No forecast is shown.";
    switch (getErrorStatus(error)) {
        case 400: return "The forecast filters are invalid. Check the selected warehouse and horizon.";
        case 401: return "Your session has expired. Please sign in again.";
        case 403: return "You do not have permission to access stock forecasts.";
        case 404: return "The active warehouse or product stock was not found, or the V7 endpoint is not deployed.";
        case 409: return "Confirmed sales history or stock data is inconsistent. Check the inventory records.";
        case 422: return "The warehouse may exceed the 500-product analysis limit. Select one product and run the forecast again.";
        case 429: return "The forecasting service is busy. Wait before retrying.";
        case 502: return "The forecasting service returned an invalid result.";
        case 503: return "The forecasting or database service is unavailable. Existing StockFlow features remain available.";
        default: return "Forecast data could not be loaded. Check your connection and the V7 backend, then retry.";
    }
}
