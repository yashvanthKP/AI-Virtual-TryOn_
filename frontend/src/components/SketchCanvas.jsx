import { useEffect, useRef, useState } from "react";

const CANVAS_SIZE = 300;
const BRUSH_SIZE = 8;
const DEFAULT_BRUSH_COLOR = "#ffffff";
const PRESET_COLORS = ["#ffffff", "#60a5fa", "#f472b6", "#facc15", "#34d399"];

function SketchCanvas({ isLoading, onSearch }) {
  const canvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const blankSnapshotRef = useRef("");
  const [hasDrawing, setHasDrawing] = useState(false);
  const [brushColor, setBrushColor] = useState(DEFAULT_BRUSH_COLOR);
  const [brushSize, setBrushSize] = useState(BRUSH_SIZE);
  const [isErasing, setIsErasing] = useState(false);
  const [history, setHistory] = useState([]);
  const [redoHistory, setRedoHistory] = useState([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    initializeCanvas(context);

    const initialSnapshot = canvas.toDataURL("image/png");
    blankSnapshotRef.current = initialSnapshot;
    setHistory([initialSnapshot]);
  }, []);

  useEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) {
      return;
    }

    context.strokeStyle = isErasing ? "#000000" : brushColor;
    context.lineWidth = brushSize;
  }, [brushColor, brushSize, isErasing]);

  const initializeCanvas = (context) => {
    context.fillStyle = "#000000";
    context.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = DEFAULT_BRUSH_COLOR;
    context.lineWidth = BRUSH_SIZE;
  };

  const getPoint = (clientX, clientY) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();

    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_SIZE,
      y: ((clientY - rect.top) / rect.height) * CANVAS_SIZE,
    };
  };

  const saveSnapshot = () => {
    const snapshot = canvasRef.current.toDataURL("image/png");
    setHistory((currentHistory) => {
      if (currentHistory[currentHistory.length - 1] === snapshot) {
        return currentHistory;
      }
      return [...currentHistory, snapshot];
    });
    setRedoHistory([]);
    setHasDrawing(snapshot !== blankSnapshotRef.current);
  };

  const restoreSnapshot = (snapshot) => {
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    const image = new Image();

    image.onload = () => {
      context.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      context.drawImage(image, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
      context.lineCap = "round";
      context.lineJoin = "round";
      context.strokeStyle = isErasing ? "#000000" : brushColor;
      context.lineWidth = brushSize;
      setHasDrawing(snapshot !== blankSnapshotRef.current);
    };

    image.src = snapshot;
  };

  const startDrawing = (clientX, clientY) => {
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    const point = getPoint(clientX, clientY);

    isDrawingRef.current = true;
    context.beginPath();
    context.moveTo(point.x, point.y);
  };

  const draw = (clientX, clientY) => {
    if (!isDrawingRef.current) {
      return;
    }

    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    const point = getPoint(clientX, clientY);

    context.lineTo(point.x, point.y);
    context.stroke();
    setHasDrawing(true);
  };

  const stopDrawing = () => {
    if (!isDrawingRef.current) {
      return;
    }

    isDrawingRef.current = false;
    saveSnapshot();
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");

    context.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    initializeCanvas(context);
    const blankSnapshot = canvas.toDataURL("image/png");
    blankSnapshotRef.current = blankSnapshotRef.current || blankSnapshot;
    setHasDrawing(false);
    setHistory((currentHistory) => [...currentHistory, blankSnapshot]);
    setRedoHistory([]);
  };

  const undo = () => {
    if (history.length <= 1) {
      return;
    }

    const previousSnapshot = history[history.length - 2];
    const currentSnapshot = history[history.length - 1];
    setRedoHistory((currentRedo) => [currentSnapshot, ...currentRedo]);
    setHistory((currentHistory) => currentHistory.slice(0, -1));
    restoreSnapshot(previousSnapshot);
  };

  const redo = () => {
    if (!redoHistory.length) {
      return;
    }

    const [nextSnapshot, ...remainingSnapshots] = redoHistory;
    setRedoHistory(remainingSnapshots);
    setHistory((currentHistory) => [...currentHistory, nextSnapshot]);
    restoreSnapshot(nextSnapshot);
  };

  const handleSearch = () => {
    if (!hasDrawing) {
      onSearch("");
      return;
    }

    const imageData = canvasRef.current.toDataURL("image/png");
    onSearch(imageData);
  };

  const handlePointerDown = (event) => {
    event.preventDefault();
    canvasRef.current?.setPointerCapture?.(event.pointerId);
    startDrawing(event.clientX, event.clientY);
  };

  const handlePointerMove = (event) => {
    event.preventDefault();
    draw(event.clientX, event.clientY);
  };

  const handlePointerUp = () => {
    stopDrawing();
  };

  return (
    <section className="glass-panel rounded-3xl p-6 md:p-8">
      <div className="mb-5">
        <p className="text-sm uppercase tracking-[0.3em] text-fuchsia-300/80">Sketch Search</p>
        <h2 className="mt-2 text-2xl font-semibold text-white">Draw what you're looking for</h2>
        <p className="mt-2 text-sm text-slate-400">
          Make a quick sketch, adjust brush color or thickness, and search for visually similar images.
        </p>
      </div>

      <div className="space-y-4">
        <div className="grid gap-4 rounded-3xl border border-white/10 bg-slate-950/25 p-4 md:grid-cols-[1fr_1fr_auto]">
          <label className="space-y-2">
            <span className="text-xs uppercase tracking-[0.24em] text-slate-400">Brush Color</span>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={brushColor}
                onChange={(event) => {
                  setBrushColor(event.target.value);
                  setIsErasing(false);
                }}
                className="h-11 w-14 cursor-pointer rounded-xl border border-white/10 bg-transparent"
              />
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => {
                      setBrushColor(color);
                      setIsErasing(false);
                    }}
                    className="h-8 w-8 rounded-full border border-white/10 transition hover:scale-105"
                    style={{ backgroundColor: color }}
                    aria-label={`Use brush color ${color}`}
                  />
                ))}
              </div>
            </div>
          </label>

          <label className="space-y-2">
            <span className="text-xs uppercase tracking-[0.24em] text-slate-400">Thickness</span>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <input
                type="range"
                min="2"
                max="24"
                step="1"
                value={brushSize}
                onChange={(event) => setBrushSize(Number(event.target.value))}
                className="w-full accent-fuchsia-400"
              />
              <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                <span>Thin</span>
                <span>{brushSize}px</span>
                <span>Bold</span>
              </div>
            </div>
          </label>

          <div className="flex items-end">
            <button
              type="button"
              onClick={() => setIsErasing((currentValue) => !currentValue)}
              className={`w-full rounded-2xl px-4 py-3 font-medium transition ${
                isErasing
                  ? "bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/30"
                  : "border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
              }`}
            >
              {isErasing ? "Eraser On" : "Use Eraser"}
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-white/10 bg-black p-3">
          <canvas
            ref={canvasRef}
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            className="h-[300px] w-full cursor-crosshair touch-none rounded-2xl bg-black"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          />
        </div>

        <div className="flex flex-wrap gap-3 sm:justify-end">
          <button
            type="button"
            onClick={undo}
            disabled={isLoading || history.length <= 1}
            className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 font-medium text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={isLoading || !redoHistory.length}
            className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 font-medium text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Redo
          </button>
          <button
            type="button"
            onClick={clearCanvas}
            disabled={isLoading}
            className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 font-medium text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-70"
          >
            Clear Canvas
          </button>
          <button
            type="button"
            onClick={handleSearch}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-3 rounded-2xl bg-fuchsia-500 px-5 py-3 font-medium text-white shadow-glow transition hover:bg-fuchsia-400 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                Searching...
              </>
            ) : (
              "Search Sketch"
            )}
          </button>
        </div>
      </div>
    </section>
  );
}

export default SketchCanvas;