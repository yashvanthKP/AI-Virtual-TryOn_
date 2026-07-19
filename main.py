from __future__ import annotations

from contextlib import asynccontextmanager
import logging
import os
from pathlib import Path
from threading import Lock
from typing import Optional

from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

# Torch and FAISS can load different OpenMP runtimes on Windows.
# This keeps the demo app running reliably in local environments.
os.environ.setdefault("KMP_DUPLICATE_LIB_OK", "TRUE")

from clip_model import CLIPEmbeddingModel
from faiss_index import FaissImageIndex
from index_store import IndexStore
from utils import (
    list_dataset_image_paths,
    load_base64_image,
    load_dataset_images,
    load_uploaded_image,
)


BASE_DIR = Path(__file__).resolve().parent
DATASET_DIR = BASE_DIR / "dataset" / "images"
CACHE_DIR = BASE_DIR / "index_cache"
CORS_ORIGIN_REGEX = r"https?://(localhost|127\.0\.0\.1)(:\d+)?"

logger = logging.getLogger("multimodal-search")
logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")


class TextQueryRequest(BaseModel):
    query: str = Field(..., min_length=1, description="Text query used for image search.")
    top_k: int = Field(5, ge=1, le=100, description="Number of results to return.")


class SearchResponse(BaseModel):
    query_type: str
    query: Optional[str] = None
    total_results: int
    results: list[dict]


class SketchSearchRequest(BaseModel):
    image_data: str = Field(..., description="Base64 image data from the sketch canvas.")
    top_k: int = Field(5, ge=1, le=100, description="Number of results to return.")


class ReindexResponse(BaseModel):
    message: str
    indexed_images: int
    cache_dir: str


class AppState:
    def __init__(self) -> None:
        self.model: Optional[CLIPEmbeddingModel] = None
        self.index: Optional[FaissImageIndex] = None
        self.store = IndexStore(CACHE_DIR)
        self.lock = Lock()


app_state = AppState()


def build_index(model: CLIPEmbeddingModel) -> FaissImageIndex:
    print("Rebuilding index...")

    dataset_paths = list_dataset_image_paths(DATASET_DIR)
    images, image_paths = load_dataset_images(DATASET_DIR)
    embeddings = model.encode_images(images)

    index = FaissImageIndex(dimension=embeddings.shape[1])
    index.add(embeddings, image_paths)

    app_state.store.save_embeddings(embeddings)
    app_state.store.save_metadata(dataset_paths=dataset_paths, indexed_paths=image_paths)
    index.save(app_state.store.index_path)

    print(f"Indexed {len(image_paths)} images and saved cache to {CACHE_DIR}")
    return index


def load_or_build_index(model: CLIPEmbeddingModel) -> FaissImageIndex:
    current_image_paths = list_dataset_image_paths(DATASET_DIR)

    if app_state.store.cache_exists():
        try:
            cached_dataset_paths = app_state.store.load_dataset_paths()
            cached_indexed_paths = app_state.store.load_indexed_image_paths()

            if cached_dataset_paths == current_image_paths:
                embeddings = app_state.store.load_embeddings()
                if len(cached_indexed_paths) != embeddings.shape[0]:
                    raise ValueError("Saved embeddings count does not match saved image path count.")

                index = FaissImageIndex.load(
                    app_state.store.index_path,
                    image_paths=cached_indexed_paths,
                )
                if index.index.ntotal != len(cached_indexed_paths):
                    raise ValueError("Saved FAISS index count does not match saved indexed image path count.")

                print("Loaded index from disk")
                print(f"Loaded {len(cached_indexed_paths)} indexed images from {CACHE_DIR}")
                return index
        except Exception as exc:
            print(f"Cached index could not be used: {exc}")

    # If files are missing, corrupted, or the dataset changed, rebuild everything.
    return build_index(model)


def rebuild_index() -> int:
    if app_state.model is None:
        raise RuntimeError("CLIP model is not loaded.")

    with app_state.lock:
        app_state.index = build_index(app_state.model)
        return len(app_state.index.image_paths)


@asynccontextmanager
async def lifespan(_: FastAPI):
    try:
        logger.info("CORS middleware enabled for local origins matching: %s", CORS_ORIGIN_REGEX)
        model = CLIPEmbeddingModel(model_name="ViT-B/32")
        app_state.model = model
        app_state.index = load_or_build_index(model)
    except Exception as exc:
        # Startup should fail loudly so configuration issues are easy to spot.
        raise RuntimeError(f"Application startup failed: {exc}") from exc

    yield


app = FastAPI(
    title="Multimodal Image Search using CLIP and FAISS",
    description="Search a local image dataset with either text or an uploaded image.",
    version="1.0.0",
    lifespan=lifespan,
)

# The frontend runs on Vite dev ports like 5173, 5174, or 5175.
# A fixed allow_origins list broke browser requests whenever Vite picked a different port.
# Using allow_origin_regex is better for local development because it accepts any localhost
# or 127.0.0.1 port without needing manual backend changes every time.
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=CORS_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    # Demo-only fallback if you ever want to open CORS completely:
    # allow_origins=["*"],
)

app.mount("/dataset/images", StaticFiles(directory=DATASET_DIR), name="dataset-images")


@app.middleware("http")
async def log_request_origin(request: Request, call_next):
    origin = request.headers.get("origin", "no-origin-header")
    logger.info("Incoming request: %s %s | origin=%s", request.method, request.url.path, origin)
    return await call_next(request)


@app.get("/")
def root() -> dict:
    return {
        "message": "Multimodal Image Search using CLIP and FAISS is running.",
        "dataset_dir": str(DATASET_DIR.as_posix()),
        "cache_dir": str(CACHE_DIR.as_posix()),
        "indexed_images": len(app_state.index.image_paths) if app_state.index is not None else 0,
        "endpoints": ["/health", "/search-text", "/search-image", "/search-sketch", "/reindex"],
    }


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "model_loaded": app_state.model is not None,
        "index_ready": app_state.index is not None,
        "indexed_images": len(app_state.index.image_paths) if app_state.index is not None else 0,
    }


@app.post("/search-text", response_model=SearchResponse)
def search_text(request: TextQueryRequest) -> SearchResponse:
    if app_state.model is None or app_state.index is None:
        raise HTTPException(status_code=503, detail="Search service is not ready yet.")

    query = request.query.strip()
    if not query:
        raise HTTPException(status_code=400, detail="Query cannot be empty.")

    try:
        query_embedding = app_state.model.encode_text([query])
        results = app_state.index.search(query_embedding, top_k=request.top_k)
        return SearchResponse(
            query_type="text",
            query=query,
            total_results=len(results),
            results=results,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Text search failed: {exc}") from exc


@app.post("/search-image", response_model=SearchResponse)
async def search_image(file: UploadFile = File(...), top_k: int = 5) -> SearchResponse:
    if app_state.model is None or app_state.index is None:
        raise HTTPException(status_code=503, detail="Search service is not ready yet.")

    if not file.filename:
        raise HTTPException(status_code=400, detail="Uploaded file must have a filename.")

    if top_k < 1 or top_k > 100:
        raise HTTPException(status_code=400, detail="top_k must be between 1 and 100.")

    try:
        file_bytes = await file.read()
        image = load_uploaded_image(file_bytes)
        query_embedding = app_state.model.encode_image(image)
        results = app_state.index.search(query_embedding, top_k=top_k)

        return SearchResponse(
            query_type="image",
            query=file.filename,
            total_results=len(results),
            results=results,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Image search failed: {exc}") from exc


@app.post("/search-sketch", response_model=SearchResponse)
def search_sketch(request: SketchSearchRequest) -> SearchResponse:
    if app_state.model is None or app_state.index is None:
        raise HTTPException(status_code=503, detail="Search service is not ready yet.")

    try:
        sketch_image = load_base64_image(request.image_data)
        query_embedding = app_state.model.encode_image(sketch_image)
        results = app_state.index.search(query_embedding, top_k=request.top_k)

        return SearchResponse(
            query_type="sketch",
            query="sketch-canvas",
            total_results=len(results),
            results=results,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Sketch search failed: {exc}") from exc


@app.post("/reindex", response_model=ReindexResponse)
def reindex() -> ReindexResponse:
    try:
        indexed_images = rebuild_index()
        return ReindexResponse(
            message="Index rebuilt successfully.",
            indexed_images=indexed_images,
            cache_dir=str(CACHE_DIR.as_posix()),
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Reindex failed: {exc}") from exc
