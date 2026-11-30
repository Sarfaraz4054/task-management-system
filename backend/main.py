"""Application entry point: creates the FastAPI app and wires everything together."""
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

import config
import models  # noqa: F401  (registers the tables on Base)
from database import Base, engine
from routers import auth, dashboard, tasks


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)  # creates tables on first run
    yield


app = FastAPI(
    title="Task Management System API",
    description="REST API with cookie-based JWT authentication and per-user tasks.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.FRONTEND_ORIGINS,
    allow_credentials=True,  # required so the browser sends cookies
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Content-Type", "X-CSRF-Token"],
)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_request: Request, exc: RequestValidationError):
    """Consistent error shape: {"detail": "...", "errors": [{"field": "...", "message": "..."}]}"""
    errors = []
    for err in exc.errors():
        field = str(err["loc"][-1]) if err.get("loc") else "body"
        message = str(err.get("msg", "Invalid value")).removeprefix("Value error, ")
        errors.append({"field": field, "message": message})
    return JSONResponse(status_code=422, content={"detail": "Validation failed", "errors": errors})


app.include_router(auth.router)
app.include_router(tasks.router)
app.include_router(dashboard.router)


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok"}
