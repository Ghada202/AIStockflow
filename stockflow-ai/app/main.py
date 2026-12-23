import hmac
import os

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError

from .forecast import MODEL_VERSION, run_forecast
from .schemas import ForecastRequest, ForecastResponse

MAX_BODY_BYTES = 4 * 1024 * 1024


class InternalRequestGuard:
    """Authenticate and bound internal request data before FastAPI parses JSON."""
    def __init__(self, app, token: str):
        self.app = app
        self.token = token.encode("utf-8")

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["path"] != "/internal/v1/forecast":
            await self.app(scope, receive, send)
            return

        supplied = [value for key, value in scope["headers"] if key.lower() == b"x-stockflow-ai-key"]
        if len(supplied) != 1 or not hmac.compare_digest(supplied[0], self.token):
            await JSONResponse(status_code=401, content={"detail": "Unauthorized internal request"})(scope, receive, send)
            return
        if scope["method"] != "POST":
            await self.app(scope, receive, send)
            return

        body = bytearray()
        while True:
            event = await receive()
            if event["type"] == "http.disconnect":
                return
            if event["type"] != "http.request":
                continue
            chunk = event.get("body", b"")
            if len(body) + len(chunk) > MAX_BODY_BYTES:
                await JSONResponse(status_code=413, content={"detail": "Request too large"})(scope, receive, send)
                return
            body.extend(chunk)
            if not event.get("more_body", False):
                break

        first = True

        async def replay():
            nonlocal first
            if first:
                first = False
                return {"type": "http.request", "body": bytes(body), "more_body": False}
            return await receive()

        await self.app(scope, replay, send)


def create_app(token: str | None = None) -> FastAPI:
    token = token if token is not None else os.environ.get("STOCKFLOW_AI_TOKEN", "")
    if len(token) < 32 or not token.isascii():
        raise RuntimeError("Set STOCKFLOW_AI_TOKEN to a random ASCII secret (at least 32 characters).")

    app = FastAPI(
        title="StockFlow Predictive Inventory", version=MODEL_VERSION,
        docs_url=None, redoc_url=None, openapi_url=None,
    )
    app.add_middleware(InternalRequestGuard, token=token)

    @app.exception_handler(RequestValidationError)
    async def validation_error(_request: Request, exception: RequestValidationError):
        # Return field locations and type, not the original request inputs.
        fields = [{"location": list(item["loc"]), "type": item["type"]} for item in exception.errors()[:20]]
        return JSONResponse(status_code=422, content={"detail": "Invalid forecast request", "fields": fields})

    @app.get("/healthz")
    def health():
        return {"status": "ok", "model_version": MODEL_VERSION}

    @app.post("/internal/v1/forecast", response_model=ForecastResponse)
    def forecast(request: ForecastRequest):
        return run_forecast(request)

    return app
