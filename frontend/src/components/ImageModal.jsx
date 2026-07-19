import { useEffect } from "react";

function ImageModal({ selectedImage, onClose, getImageUrl }) {
  useEffect(() => {
    if (!selectedImage) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, selectedImage]);

  if (!selectedImage) {
    return null;
  }

  const fileName = String(selectedImage.image_path).replaceAll('\\', '/').split('/').pop();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="glass-panel grid max-h-[90vh] w-full max-w-6xl overflow-hidden rounded-[2rem] lg:grid-cols-[1.6fr_0.8fr]"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="bg-black/40">
          <img
            src={getImageUrl(selectedImage.image_path)}
            alt={fileName}
            className="h-full max-h-[70vh] w-full object-contain"
          />
        </div>

        <div className="flex flex-col justify-between p-6 md:p-8">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-indigo-300/80">Preview</p>
                <h3 className="mt-3 text-2xl font-semibold text-white">{fileName}</h3>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-200 transition hover:bg-white/10"
              >
                Close
              </button>
            </div>

            <p className="mt-3 text-sm text-slate-400">Press Esc to close this preview.</p>

            <div className="mt-8 space-y-4">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-sm text-slate-400">Similarity Score</p>
                <p className="mt-2 text-3xl font-semibold text-white">
                  {Number(selectedImage.score).toFixed(2)}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-sm text-slate-400">Filename</p>
                <p className="mt-2 break-all text-sm text-slate-200">{fileName}</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-sm text-slate-400">Full Path</p>
                <p className="mt-2 break-all text-sm text-slate-300">{selectedImage.image_path}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ImageModal;