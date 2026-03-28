import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.database import SessionLocal
from app.routers.analyze import router as analyze_router
from app.routers.compare import router as compare_router
from app.routers.compile import router as compile_router
from app.routers.data import router as data_router
from app.routers.experiences import router as experiences_router
from app.routers.import_resume import router as import_router
from app.routers.export import router as export_router
from app.routers.optimize import router as optimize_router
from app.routers.profiles import router as profiles_router
from app.routers.relevance import router as relevance_router
from app.routers.resumes import router as resumes_router
from app.routers.settings import router as settings_router
from app.routers.skill_categories import router as skill_categories_router
from app.routers.skill_pool import router as skill_pool_router
from app.routers.snippet_categories import router as snippet_categories_router
from app.routers.snippets import router as snippets_router
from app.routers.templates import router as templates_router
from app.services.seed_skill_pool import seed_default_skill_pool
from app.services.seed_template import seed_default_template

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown lifecycle handler."""
    # Seed default template on startup
    db = SessionLocal()
    try:
        seed_default_template(db)
        seed_default_skill_pool(db)
    except Exception:
        logger.exception("Failed to seed startup data")
    finally:
        db.close()
    yield


app = FastAPI(
    title="BaanResumeGen",
    description="AI-powered resume generator API",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(profiles_router)
app.include_router(settings_router)
app.include_router(skill_pool_router)
app.include_router(skill_categories_router)
app.include_router(experiences_router)
app.include_router(templates_router)
app.include_router(resumes_router)
app.include_router(compare_router)
app.include_router(analyze_router)
app.include_router(optimize_router)
app.include_router(snippet_categories_router)
app.include_router(snippets_router)
app.include_router(relevance_router)
app.include_router(compile_router)
app.include_router(export_router)
app.include_router(data_router)
app.include_router(import_router)


@app.get("/api/health")
async def health_check() -> dict[str, str]:
    return {"status": "ok"}


# Serve frontend static files in production (Docker).
# Must be mounted AFTER API routes so /api/* takes priority.
_static_dir = Path(__file__).resolve().parent.parent / "static"
if _static_dir.is_dir():
    from fastapi.responses import FileResponse

    app.mount("/assets", StaticFiles(directory=_static_dir / "assets"), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        """Serve index.html for all non-API, non-asset routes (SPA client-side routing)."""
        file = _static_dir / full_path
        if file.is_file():
            return FileResponse(file)
        return FileResponse(_static_dir / "index.html")
