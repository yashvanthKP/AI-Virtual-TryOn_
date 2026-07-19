import { useEffect, useState } from "react";
import axios from "axios";
import SearchBar from "./components/SearchBar";
import ImageUpload from "./components/ImageUpload";
import ResultGrid from "./components/ResultGrid";
import ImageModal from "./components/ImageModal";
import SketchCanvas from "./components/SketchCanvas";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
const SEARCH_HISTORY_KEY = "multimodal-search-history";
const PAGE_SIZE = 12;
const SEARCH_MODES = [
  { id: "text", label: "Text Search", helper: "Describe what you want to find." },
  { id: "image", label: "Image Search", helper: "Upload an image to find visually similar results." },
  { id: "sketch", label: "Sketch Search", helper: "Draw a rough sketch and search against the dataset." },
];
const TOP_K_OPTIONS = [12, 24, 36, 60];

function App() {
  const [activeMode, setActiveMode] = useState("text");
  const [query, setQuery] = useState("");
  const [topK, setTopK] = useState(24);
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [selectedUploadFile, setSelectedUploadFile] = useState(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [searchHistory, setSearchHistory] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [apiStatus, setApiStatus] = useState({ status: "checking", indexedImages: 0 });
  const [searchMeta, setSearchMeta] = useState({
    mode: "text",
    label: "Ready",
    helper: "Describe an image, upload one, or sketch one to search.",
  });

  useEffect(() => {
    const savedHistory = window.localStorage.getItem(SEARCH_HISTORY_KEY);
    if (savedHistory) {
      try {
        setSearchHistory(JSON.parse(savedHistory));
      } catch {
        window.localStorage.removeItem(SEARCH_HISTORY_KEY);
      }
    }

    const fetchHealth = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/health`);
        setApiStatus({
          status: response.data.status,
          indexedImages: response.data.indexed_images || 0,
        });
      } catch {
        setApiStatus({ status: "offline", indexedImages: 0 });
      }
    };

    fetchHealth();
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleRequestStart = () => {
    setIsLoading(true);
    setError("");
  };

  const handleRequestSuccess = (data, mode, label, helper) => {
    setResults(data.results || []);
    setVisibleCount(PAGE_SIZE);
    setHasSearched(true);
    setSearchMeta({ mode, label, helper });
  };

  const handleRequestError = (requestError) => {
    const fallbackMessage = "Unable to reach the API. Make sure FastAPI is running on the configured local URL.";
    setError(requestError?.response?.data?.detail || requestError.message || fallbackMessage);
    setResults([]);
    setVisibleCount(PAGE_SIZE);
    setHasSearched(true);
  };

  const updateSearchHistory = (nextQuery) => {
    const normalizedQuery = nextQuery.trim();
    if (!normalizedQuery) {
      return;
    }

    const nextHistory = [normalizedQuery, ...searchHistory.filter((item) => item !== normalizedQuery)].slice(0, 5);
    setSearchHistory(nextHistory);
    window.localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(nextHistory));
  };

  const handleTextSearch = async (nextQuery) => {
    if (!nextQuery.trim()) {
      setError("Please enter a text description before searching.");
      setHasSearched(true);
      setResults([]);
      return;
    }

    try {
      handleRequestStart();
      updateSearchHistory(nextQuery);
      const response = await axios.post(`${API_BASE_URL}/search-text`, {
        query: nextQuery,
        top_k: topK,
      });

      handleRequestSuccess(
        response.data,
        "text",
        "Text search",
        `Showing images that best match "${nextQuery}".`,
      );
    } catch (requestError) {
      handleRequestError(requestError);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileSelect = (file) => {
    if (!file) {
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedUploadFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError("");
  };

  const clearSelectedImage = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedUploadFile(null);
    setPreviewUrl("");
  };

  const handleImageSearch = async () => {
    if (!selectedUploadFile) {
      setError("Please choose an image before searching.");
      setHasSearched(true);
      setResults([]);
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedUploadFile);

    try {
      handleRequestStart();
      const response = await axios.post(`${API_BASE_URL}/search-image?top_k=${topK}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      handleRequestSuccess(
        response.data,
        "image",
        "Image search",
        `Showing visually similar images for "${selectedUploadFile.name}".`,
      );
    } catch (requestError) {
      handleRequestError(requestError);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSketchSearch = async (imageData) => {
    if (!imageData) {
      setError("Please draw a sketch before searching.");
      setHasSearched(true);
      setResults([]);
      return;
    }

    try {
      handleRequestStart();
      const response = await axios.post(`${API_BASE_URL}/search-sketch`, {
        image_data: imageData,
        top_k: topK,
      });

      handleRequestSuccess(
        response.data,
        "sketch",
        "Sketch search",
        "Showing images that best match your sketch.",
      );
    } catch (requestError) {
      handleRequestError(requestError);
    } finally {
      setIsLoading(false);
    }
  };

  const handleHistorySelect = (historyQuery) => {
    setActiveMode("text");
    setQuery(historyQuery);
    handleTextSearch(historyQuery);
  };

  const getImageUrl = (imagePath) => {
    const normalizedPath = String(imagePath).replaceAll("\\", "/");
    const fileName = normalizedPath.split("/").pop();
    return `${API_BASE_URL}/dataset/images/${fileName}`;
  };

  const activeModeConfig = SEARCH_MODES.find((mode) => mode.id === activeMode);
  const apiBadgeClass =
    apiStatus.status === "ok"
      ? "bg-emerald-400/10 text-emerald-200 ring-emerald-300/20"
      : "bg-amber-400/10 text-amber-200 ring-amber-300/20";
  const apiBadgeText = apiStatus.status === "ok" ? `${apiStatus.indexedImages} Indexed` : "API Offline";

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[-8rem] top-8 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="absolute right-[-6rem] top-28 h-80 w-80 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-fuchsia-500/10 blur-3xl" />
      </div>

      <main className="relative mx-auto min-h-screen max-w-7xl px-5 py-8 md:px-8 md:py-12">
        <header className="mb-10 grid gap-6 lg:grid-cols-[1.3fr_0.9fr] lg:items-end">
          <div>
            <p className="inline-flex rounded-full border border-indigo-400/20 bg-indigo-500/10 px-4 py-2 text-xs font-medium uppercase tracking-[0.35em] text-indigo-200">
              CLIP + FAISS
            </p>
            <h1 className="mt-6 max-w-3xl text-4xl font-semibold tracking-tight text-white md:text-6xl">
              AI Multimodal Image Search
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-300">
              Describe what you want to find, upload an image, or draw a quick sketch to search your dataset.
            </p>
          </div>

          <div className="glass-panel rounded-3xl p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Current Mode</p>
                <p className="mt-3 text-2xl font-semibold text-white">{searchMeta.label}</p>
                <p className="mt-2 text-sm leading-6 text-slate-400">{searchMeta.helper}</p>
              </div>
              <div className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${apiBadgeClass}`}>
                {apiBadgeText}
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Top Results</p>
                <p className="mt-1 text-sm text-slate-300">Choose how many matches to request.</p>
              </div>
              <select
                value={topK}
                onChange={(event) => setTopK(Number(event.target.value))}
                className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-sm text-white outline-none"
              >
                {TOP_K_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    Top {option}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        <section className="glass-panel rounded-3xl p-4 md:p-5">
          <div className="flex flex-wrap gap-3">
            {SEARCH_MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setActiveMode(mode.id)}
                className={`rounded-2xl px-4 py-3 text-sm font-medium transition ${
                  activeMode === mode.id
                    ? "bg-indigo-500 text-white shadow-glow"
                    : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
          <p className="mt-4 text-sm text-slate-400">{activeModeConfig?.helper}</p>
        </section>

        <section className="mt-6">
          {activeMode === "text" ? (
            <SearchBar
              isLoading={isLoading}
              query={query}
              onQueryChange={setQuery}
              onSearch={handleTextSearch}
              history={searchHistory}
              onHistorySelect={handleHistorySelect}
            />
          ) : null}

          {activeMode === "image" ? (
            <ImageUpload
              isLoading={isLoading}
              previewUrl={previewUrl}
              selectedFileName={selectedUploadFile?.name || ""}
              onFileSelect={handleFileSelect}
              onSearchImage={handleImageSearch}
              onClearSelection={clearSelectedImage}
            />
          ) : null}

          {activeMode === "sketch" ? (
            <SketchCanvas isLoading={isLoading} onSearch={handleSketchSearch} />
          ) : null}
        </section>

        <section className="mt-10">
          <ResultGrid
            isLoading={isLoading}
            results={results}
            error={error}
            hasSearched={hasSearched}
            getImageUrl={getImageUrl}
            visibleCount={visibleCount}
            onLoadMore={() => setVisibleCount((currentValue) => currentValue + PAGE_SIZE)}
            onOpenImage={setSelectedImage}
          />
        </section>
      </main>

      <ImageModal
        selectedImage={selectedImage}
        onClose={() => setSelectedImage(null)}
        getImageUrl={getImageUrl}
      />
    </div>
  );
}

export default App;