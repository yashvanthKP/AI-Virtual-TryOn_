# Multimodal Image Search using CLIP and FAISS

A beginner-friendly FastAPI project that searches a local image dataset using:

- **CLIP (ViT-B/32)** for image and text embeddings
- **FAISS** for fast similarity search
- **FastAPI** for clean API endpoints

This project supports:

- text-to-image search with `POST /search-text`
- image-to-image search with `POST /search-image`

The FAISS index is built in memory during application startup.

## Project Structure

```text
multimodal-search/
|-- main.py
|-- clip_model.py
|-- faiss_index.py
|-- utils.py
|-- requirements.txt
|-- README.md
`-- dataset/
    `-- images/
        |-- blue_ocean.ppm
        |-- green_forest.ppm
        |-- orange_fruit.ppm
        |-- purple_flower.ppm
        |-- red_square.ppm
        `-- yellow_sun.ppm
```

## How It Works

1. On startup, the app loads all images from `dataset/images/`
2. CLIP generates embeddings for every dataset image
3. Embeddings are normalized for cosine similarity
4. FAISS stores the embeddings in memory
5. API requests search the FAISS index and return the top matching image paths

## Setup

### 1. Create a virtual environment

```bash
python -m venv .venv
```

### 2. Activate the virtual environment

On Windows PowerShell:

```bash
.venv\Scripts\Activate.ps1
```

On macOS/Linux:

```bash
source .venv/bin/activate
```

### 3. Install dependencies

```bash
pip install --upgrade pip
pip install -r requirements.txt
```

## Run the Application

```bash
uvicorn main:app --reload
```

The API will start at:

```text
http://127.0.0.1:8000
```

Interactive docs:

```text
http://127.0.0.1:8000/docs
```

## Frontend Setup

The React frontend lives in `frontend/` and is built with Vite, Tailwind CSS, and Axios.

### 1. Create the frontend app

If you want to recreate it from scratch, the equivalent Vite command is:

```bash
npm create vite@latest frontend -- --template react
```

### 2. Install frontend dependencies

```bash
cd frontend
npm install
```

### 3. Start the frontend

```bash
npm run dev
```

The frontend will run at:

```text
http://127.0.0.1:5173
```

Make sure the FastAPI backend is also running on:

```text
http://127.0.0.1:8000
```

## API Endpoints

### `POST /search-text`

Search the image dataset using a natural language query.

Example request body:

```json
{
  "query": "blue ocean",
  "top_k": 5
}
```

Example curl:

```bash
curl -X POST "http://127.0.0.1:8000/search-text" -H "Content-Type: application/json" -d "{\"query\": \"blue ocean\", \"top_k\": 5}"
```

### `POST /search-image`

Upload an image and search for visually similar images.

Example curl:

```bash
curl -X POST "http://127.0.0.1:8000/search-image?top_k=5" -H "accept: application/json" -F "file=@dataset/images/blue_ocean.ppm"
```

## Example Response

```json
{
  "query_type": "text",
  "query": "blue ocean",
  "total_results": 5,
  "results": [
    {
      "image_path": "dataset/images/blue_ocean.ppm",
      "score": 0.9123
    }
  ]
}
```

## Sample Dataset Loading

The dataset loading logic lives in `utils.py`.

It:

- scans `dataset/images/`
- filters supported image file extensions
- loads each image with Pillow
- converts them to RGB
- returns both image objects and image paths

You can replace the sample dataset with your own files by dropping new images into `dataset/images/`.

## Notes

- The project uses `openai/CLIP` with the `ViT-B/32` model.
- Image and text embeddings are normalized before search.
- FAISS uses an in-memory `IndexFlatIP` index, which works like cosine similarity after normalization.
- The first startup may take longer because CLIP model weights need to be downloaded.

## Beginner Tips

- If you want more images, add them to `dataset/images/`
- If you want more results, increase `top_k`
- If you want to deploy later, you can swap the in-memory index for a saved FAISS index on disk
