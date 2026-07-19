from __future__ import annotations

from typing import List

import clip
import numpy as np
import torch
from PIL import Image


class CLIPEmbeddingModel:
    """
    Small wrapper around OpenAI CLIP.

    This class is responsible for:
    - loading the model once
    - preprocessing images
    - generating normalized embeddings for text and images
    """

    def __init__(self, model_name: str = "ViT-B/32") -> None:
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.model, self.preprocess = clip.load(model_name, device=self.device)
        self.model.eval()



    
    @torch.no_grad()
    def encode_text(self, texts: List[str]) -> np.ndarray:
        if not texts:
            raise ValueError("Text list cannot be empty.")

        tokens = clip.tokenize(texts).to(self.device)
        features = self.model.encode_text(tokens)
        return self._normalize(features)

    @torch.no_grad()
    def encode_image(self, image: Image.Image) -> np.ndarray:
        processed = self.preprocess(image).unsqueeze(0).to(self.device)
        features = self.model.encode_image(processed)
        return self._normalize(features)

    @torch.no_grad()
    def encode_images(self, images: List[Image.Image]) -> np.ndarray:
        if not images:
            raise ValueError("Image list cannot be empty.")

        batch = torch.stack([self.preprocess(image) for image in images]).to(self.device)
        features = self.model.encode_image(batch)
        return self._normalize(features)

    def _normalize(self, features: torch.Tensor) -> np.ndarray:
        # Cosine similarity with FAISS can be implemented as inner-product search
        # after L2 normalization.
        features = features / features.norm(dim=-1, keepdim=True)
        return features.cpu().numpy().astype("float32")
