from __future__ import annotations

import base64
from pathlib import Path
from typing import List, Tuple

from PIL import Image, UnidentifiedImageError


SUPPORTED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp", ".ppm"}


def list_dataset_image_paths(dataset_dir: str | Path) -> List[str]:
    """
    Return supported image paths without opening the files.

    This is useful for quickly checking whether the dataset changed.
    """

    dataset_path = Path(dataset_dir)
    if not dataset_path.exists():
        raise FileNotFoundError(f"Dataset directory not found: {dataset_path}")

    image_paths = [
        str(image_path.as_posix())
        for image_path in sorted(dataset_path.iterdir())
        if image_path.is_file() and image_path.suffix.lower() in SUPPORTED_IMAGE_EXTENSIONS
    ]

    if not image_paths:
        raise ValueError(f"No supported images found in dataset directory: {dataset_path}")

    return image_paths


def load_dataset_images(dataset_dir: str | Path) -> Tuple[List[Image.Image], List[str]]:
    """
    Load all supported images from the dataset folder.

    Returns:
    - a list of PIL Image objects
    - a list of matching file paths as strings
    """

    images: List[Image.Image] = []
    valid_image_paths: List[str] = []

    for image_path_str in list_dataset_image_paths(dataset_dir):
        image_path = Path(image_path_str)
        try:
            with Image.open(image_path) as img:
                images.append(img.convert("RGB"))
                valid_image_paths.append(image_path_str)
        except (UnidentifiedImageError, OSError) as exc:
            # Skip unreadable files so one bad image does not break the whole app.
            print(f"Skipping invalid image '{image_path}': {exc}")

    if not images:
        raise ValueError(f"No valid images found in dataset directory: {dataset_dir}")

    return images, valid_image_paths


def load_uploaded_image(file_bytes: bytes) -> Image.Image:
    if not file_bytes:
        raise ValueError("Uploaded image is empty.")

    try:
        from io import BytesIO

        with Image.open(BytesIO(file_bytes)) as img:
            return img.convert("RGB")
    except (UnidentifiedImageError, OSError) as exc:
        raise ValueError("Uploaded file is not a valid image.") from exc


def load_base64_image(image_data: str) -> Image.Image:
    """
    Load a base64-encoded image sent from the frontend canvas.

    The frontend usually sends a data URL like:
    data:image/png;base64,<base64-content>
    """

    if not image_data or not image_data.strip():
        raise ValueError("Sketch image data is empty.")

    try:
        _, encoded_image = image_data.split(",", maxsplit=1)
    except ValueError:
        encoded_image = image_data

    try:
        image_bytes = base64.b64decode(encoded_image)
    except (ValueError, base64.binascii.Error) as exc:
        raise ValueError("Sketch image is not valid base64 data.") from exc

    return load_uploaded_image(image_bytes)
