from __future__ import annotations


class AppError(Exception):
    """Base class for domain errors. Carries the HTTP status and a client-safe
    message that the centralized exception handlers translate into a consistent
    problem-details response body."""

    status_code: int = 400
    title: str = "Bad Request"

    def __init__(self, detail: str) -> None:
        super().__init__(detail)
        self.detail = detail


class NotFoundError(AppError):
    status_code = 404
    title = "Not Found"


class ConflictError(AppError):
    status_code = 409
    title = "Conflict"


class ValidationError(AppError):
    status_code = 422
    title = "Unprocessable Entity"


class InsufficientStockError(AppError):
    """Raised when an order line requests more units than are in stock."""

    status_code = 422
    title = "Insufficient Stock"
