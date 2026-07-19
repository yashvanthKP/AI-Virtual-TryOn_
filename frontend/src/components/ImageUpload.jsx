import { useRef, useState } from "react";

function ImageUpload({
  isLoading,
  previewUrl,
  selectedFileName,
  onFileSelect,
  onSearchImage,
  onClearSelection,
}) {
  const inputRef = useRef(null);
  const [isDragActive, setIsDragActive] = useState(false);

  const selectFile = (file) => {
    if (!file) {
      return;
    }
    onFileSelect(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragActive(false);
    selectFile(event.dataTransfer.files?.[0]);
  };

  return (
    <section className="glass-panel rounded-3xl p-6 md:p-8">
      <div className="mb-5">
        <p className="text-sm uppercase tracking-[0.3em] text-cyan-300/80">Image Search</p>
        <h2 className="mt-2 text-2xl font-semibold text-white">Upload an image to find similar results</h2>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragActive(true);
        }}
        onDragLeave={() => setIsDragActive(false)}
        onDrop={handleDrop}
        className={`rounded-3xl border border-dashed p-6 transition ${
          isDragActive
            ? "border-indigo-400 bg-indigo-500/10 shadow-glow"
            : "border-white/10 bg-slate-950/30"
        }`}
      >
        <div className="flex flex-col items-center justify-center gap-4 text-center">
          <div className="rounded-full border border-white/10 bg-white/5 p-4">
            <div className="h-10 w-10 animate-pulse-soft rounded-full bg-gradient-to-br from-indigo-400 to-cyan-300" />
          </div>

          <div>
            <p className="text-lg font-medium text-white">Drag and drop an image here</p>
            <p className="mt-1 text-sm text-slate-400">PNG, JPG, WEBP, BMP, or PPM files work well</p>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="image/*,.ppm"
            className="hidden"
            onChange={(event) => selectFile(event.target.files?.[0])}
          />

          <button
            type="button"
            disabled={isLoading}
            onClick={() => inputRef.current?.click()}
            className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 font-medium text-white transition hover:border-indigo-400 hover:bg-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-70"
          >
            Choose Image
          </button>
        </div>

        {previewUrl ? (
          <div className="mt-6 space-y-4 overflow-hidden rounded-3xl border border-white/10 bg-slate-950/30 p-4">
            <img src={previewUrl} alt="Uploaded preview" className="h-64 w-full rounded-2xl object-cover" />

            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm text-slate-400">Selected image</p>
                <p className="mt-1 text-sm font-medium text-white">{selectedFileName}</p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={onClearSelection}
                  disabled={isLoading}
                  className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={onSearchImage}
                  disabled={isLoading}
                  className="inline-flex items-center justify-center gap-3 rounded-2xl bg-indigo-500 px-5 py-3 text-sm font-medium text-white shadow-glow transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isLoading ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Searching...
                    </>
                  ) : (
                    "Search Using Image"
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export default ImageUpload;