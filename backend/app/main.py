from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import ALLOW_ORIGIN_REGEX, CORS_ORIGINS
from app.database import init_db
from app.routers import auth_router, records_router, zones_router
from app.seed import seed_demo_data


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    seed_demo_data()
    yield


app = FastAPI(
    title="AWS Route 53 Clone API",
    description="FastAPI + SQLite backend replicating Amazon Route 53 Hosted Zones & DNS Record workflows.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_origin_regex=ALLOW_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(zones_router.router)
app.include_router(records_router.router)


@app.get("/", tags=["Health"])
def root():
    return {
        "service": "AWS Route 53 Clone API",
        "status": "ok",
        "docs": "/docs",
        "health": "/api/health",
    }


@app.get("/api/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": "aws-route53-clone-api"}
