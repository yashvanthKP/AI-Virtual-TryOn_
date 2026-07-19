from __future__ import annotations

import json
from pathlib import Path
from typing import List

import numpy as np


class IndexStore:
    """
    Handles saving and loading index-related files from disk.

    Files:
    - embeddings.npy: cached CLIP embeddings
    - paths.json: dataset and indexed image path metadata
    - faiss.index: serialized FAISS index
    """

    def __init__(self, cache_dir: str | Path) -> None:
        self.cache_dir = Path(cache_dir)
        self.cache_dir.mkdir(parents=True, exist_ok=True)

        self.embeddings_path = self.cache_dir / "embeddings.npy"
        self.index_path = self.cache_dir / "faiss.index"
        self.paths_path = self.cache_dir / "paths.json"

    def cache_exists(self) -> bool:
        return (
            self.embeddings_path.exists()
            and self.index_path.exists()
            and self.paths_path.exists()
        )

    def load_embeddings(self) -> np.ndarray:
        return np.load(self.embeddings_path).astype("float32")

    def save_embeddings(self, embeddings: np.ndarray) -> None:
        np.save(self.embeddings_path, embeddings)

    def load_metadata(self) -> dict:
        with self.paths_path.open("r", encoding="utf-8") as file:
            return json.load(file)

    def load_dataset_paths(self) -> List[str]:
        metadata = self.load_metadata()
        return [str(path) for path in metadata.get("dataset_paths", [])]

    def load_indexed_image_paths(self) -> List[str]:
        metadata = self.load_metadata()
        return [str(path) for path in metadata.get("indexed_paths", [])]

    def save_metadata(self, dataset_paths: List[str], indexed_paths: List[str]) -> None:
        payload = {
            "dataset_paths": dataset_paths,
            "indexed_paths": indexed_paths,
        }
        with self.paths_path.open("w", encoding="utf-8") as file:
            json.dump(payload, file, indent=2)
