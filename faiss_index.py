from __future__ import annotations

from pathlib import Path
from typing import List

import faiss
import numpy as np


class FaissImageIndex:
    """
    In-memory FAISS index for cosine similarity search.

    Because all vectors are normalized first, IndexFlatIP acts like
    cosine similarity search.
    """

    def __init__(self, dimension: int) -> None:
        self.dimension = dimension
        self.index = faiss.IndexFlatIP(dimension)
        self.image_paths: List[str] = []

    def add(self, embeddings: np.ndarray, image_paths: List[str]) -> None:
        if embeddings.ndim != 2:
            raise ValueError("Embeddings must be a 2D array.")
        if embeddings.shape[0] != len(image_paths):
            raise ValueError("Embeddings count must match image paths count.")
        if embeddings.shape[1] != self.dimension:
            raise ValueError("Embedding dimension does not match the FAISS index.")

        self.index.add(embeddings)
        self.image_paths.extend(image_paths)

    def save(self, index_path: str | Path) -> None:
        faiss.write_index(self.index, str(index_path))

    @classmethod
    def load(cls, index_path: str | Path, image_paths: List[str]) -> "FaissImageIndex":
        loaded_index = faiss.read_index(str(index_path))
        dimension = loaded_index.d

        instance = cls(dimension=dimension)
        instance.index = loaded_index
        instance.image_paths = image_paths
        return instance

    def search(self, query_embedding: np.ndarray, top_k: int = 5) -> List[dict]:
        if not self.image_paths:
            raise ValueError("Index is empty. Add embeddings before searching.")

        if query_embedding.ndim != 2 or query_embedding.shape[1] != self.dimension:
            raise ValueError("Query embedding has an invalid shape.")

        top_k = min(top_k, len(self.image_paths))
        scores, indices = self.index.search(query_embedding, top_k)

        results: List[dict] = []
        for score, idx in zip(scores[0], indices[0]):
            if idx == -1:
                continue
            results.append(
                {
                    "image_path": self.image_paths[idx],
                    "score": float(score),
                }
            )
        return results
