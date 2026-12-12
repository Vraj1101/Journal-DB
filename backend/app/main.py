import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.api import health, journals, search, rankings, compare, analytics

logging.basicConfig(level=settings.LOG_LEVEL)
logger = logging.getLogger("journaldb")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Backend API for JournalDB — search, rankings, comparison and analytics for academic journals.",
    docs_url="/docs",
    redoc_url="/redoc",
)

allowed_origins = [origin.strip() for origin in settings.FRONTEND_ORIGIN.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix=settings.API_V1_STR, tags=["Health"])
app.include_router(journals.router, prefix=settings.API_V1_STR, tags=["Journals"])
app.include_router(search.router, prefix=settings.API_V1_STR, tags=["Search"])
app.include_router(rankings.router, prefix=settings.API_V1_STR, tags=["Rankings"])
app.include_router(compare.router, prefix=settings.API_V1_STR, tags=["Compare"])
app.include_router(analytics.router, prefix=settings.API_V1_STR, tags=["Analytics"])


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    # Log the full traceback server-side; never expose internals to the client.
    logger.exception("Unhandled exception on %s %s", request.method, request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})
