from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from pathlib import Path
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.exc import IntegrityError

from app.api import categories, dashboard, orders, products
from app.core.config import settings
from app.core.database import Base, engine
from app.core.exceptions import AppError

# Importing the models package registers every table on Base.metadata so
# create_all() below can see them.
import app.models  # noqa: F401

logger = logging.getLogger("app")

# RFC 9457 problem-details responses are served under this media type so clients
# can distinguish a structured error body from an ordinary JSON payload.
PROBLEM_JSON = "application/problem+json"


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)

    # Seed gallery rows for products that predate the multi-image feature so
    # their existing picture is visible and reorderable in the new UI.
    from app.core.database import SessionLocal
    from app.services import product_service

    with SessionLocal() as db:
        migrated = product_service.backfill_image_gallery(db)
        if migrated:
            logger.info("Backfilled image gallery for %d product(s).", migrated)

    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.app_name,
        debug=settings.debug,
        lifespan=lifespan,
    )

    # Origins are whitelisted via settings; methods and headers are pinned to
    # what the API actually uses rather than a wildcard so credentialed
    # cross-origin requests stay locked to the intended surface.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    _register_middleware(app)
    _register_exception_handlers(app)
    _register_routes(app)

    return app


def _register_routes(app: FastAPI) -> None:
    upload_path = Path(settings.upload_dir)
    upload_path.mkdir(parents=True, exist_ok=True)
    app.mount("/static/uploads", StaticFiles(directory=upload_path), name="uploads")

    @app.get("/health", tags=["meta"])
    def health() -> dict[str, str]:
        return {"status": "ok"}

    for module in (products, categories, orders, dashboard):
        app.include_router(module.router, prefix=settings.api_prefix)


def _register_middleware(app: FastAPI) -> None:
    @app.middleware("http")
    async def request_id_middleware(request: Request, call_next):
        # Tag every request so log lines and error bodies can be correlated when
        # debugging a failure reported by the client.
        request_id = request.headers.get("X-Request-ID") or uuid4().hex
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        return response


def _register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def handle_app_error(request: Request, exc: AppError) -> JSONResponse:
        return _problem_response(
            request, status_code=exc.status_code, title=exc.title, detail=exc.detail
        )

    @app.exception_handler(IntegrityError)
    async def handle_integrity_error(
        request: Request, exc: IntegrityError
    ) -> JSONResponse:
        # A constraint slipped past the service-layer checks (e.g. a race on a
        # unique column). Surface it as a clean 409 rather than a 500.
        logger.warning("Integrity error on %s: %s", request.url.path, exc)
        return _problem_response(
            request,
            status_code=409,
            title="Conflict",
            detail="The request conflicts with the current state of a resource.",
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        return _problem_response(
            request,
            status_code=422,
            title="Unprocessable Entity",
            detail="Request validation failed.",
            errors=_serializable_errors(exc.errors()),
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(
        request: Request, exc: Exception
    ) -> JSONResponse:
        request_id = getattr(request.state, "request_id", None)
        logger.exception("Unhandled error [%s] on %s", request_id, request.url.path)
        return _problem_response(
            request,
            status_code=500,
            title="Internal Server Error",
            detail="An unexpected error occurred.",
        )


def _problem_response(
    request: Request,
    *,
    status_code: int,
    title: str,
    detail: str,
    errors: list[dict] | None = None,
) -> JSONResponse:
    body: dict = {
        "type": "about:blank",
        "title": title,
        "status": status_code,
        "detail": detail,
        "instance": request.url.path,
    }
    if errors is not None:
        body["errors"] = errors

    headers = {}
    request_id = getattr(request.state, "request_id", None)
    if request_id:
        headers["X-Request-ID"] = request_id

    return JSONResponse(
        status_code=status_code,
        content=body,
        media_type=PROBLEM_JSON,
        headers=headers,
    )


def _serializable_errors(errors: list[dict]) -> list[dict]:
    # Pydantic may attach the raw exception (and other non-JSON objects) under
    # `ctx`; drop it so the error body is always serialisable.
    cleaned: list[dict] = []
    for error in errors:
        item = {key: value for key, value in error.items() if key != "ctx"}
        cleaned.append(item)
    return cleaned


app = create_app()
