const PAGE_SIZE = 12;

function ResultGrid({
  isLoading,
  results,
  error,
  hasSearched,
  getImageUrl,
  visibleCount,
  onLoadMore,
  onOpenImage,
}) {
  if (isLoading) {
    return (
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-indigo-300/80">Results</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">Top matching images</h2>
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-400">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-400/20 border-t-indigo-400" />
            Loading
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {Array.from({ length: PAGE_SIZE }).map((_, index) => (
            <div key={index} className="glass-panel overflow-hidden rounded-3xl p-0">
              <div className="h-60 animate-pulse bg-white/5" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-24 animate-pulse rounded bg-white/5" />
                <div className="h-4 w-16 animate-pulse rounded bg-white/5" />
                <div className="h-4 w-full animate-pulse rounded bg-white/5" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="glass-panel rounded-3xl border border-rose-400/20 p-8">
        <p className="text-lg font-semibold text-rose-300">Something went wrong</p>
        <p className="mt-2 text-sm text-rose-100/80">{error}</p>
      </section>
    );
  }

  if (!hasSearched) {
    return (
      <section className="glass-panel rounded-3xl p-8">
        <div className="flex min-h-52 flex-col items-center justify-center text-center">
          <p className="text-lg font-semibold text-white">Start with a text query or image upload</p>
          <p className="mt-2 max-w-xl text-sm text-slate-400">
            Results will appear here as animated cards with similarity scores and live previews.
          </p>
        </div>
      </section>
    );
  }

  if (!results.length) {
    return (
      <section className="glass-panel rounded-3xl p-8">
        <div className="flex min-h-52 flex-col items-center justify-center text-center">
          <p className="text-lg font-semibold text-white">No results found</p>
          <p className="mt-2 text-sm text-slate-400">
            Try a different description or upload another image.
          </p>
        </div>
      </section>
    );
  }

  const visibleResults = results.slice(0, visibleCount);
  const hasMoreResults = visibleCount < results.length;

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-indigo-300/80">Results</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">Top matching images</h2>
        </div>
        <p className="text-sm text-slate-400">
          Showing {visibleResults.length} of {results.length}
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {visibleResults.map((result, index) => (
          <article
            key={`${result.image_path}-${index}`}
            className="glass-panel grid-fade-in group overflow-hidden rounded-3xl transition duration-300 hover:-translate-y-1 hover:scale-[1.01] hover:shadow-glow"
            style={{ animationDelay: `${index * 90}ms` }}
          >
            <button
              type="button"
              onClick={() => onOpenImage(result)}
              className="block w-full overflow-hidden text-left"
            >
              <img
                src={getImageUrl(result.image_path)}
                alt={result.image_path}
                className="h-60 w-full object-cover transition duration-500 group-hover:scale-105"
              />
            </button>

            <div className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm font-medium text-slate-300">Similarity Score</p>
                <span className="rounded-full bg-indigo-500/15 px-3 py-1 text-sm font-semibold text-indigo-200">
                  {Number(result.score).toFixed(2)}
                </span>
              </div>

              <p className="truncate text-sm text-slate-400" title={result.image_path}>
                {result.image_path}
              </p>
            </div>
          </article>
        ))}
      </div>

      {hasMoreResults ? (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={onLoadMore}
            className="rounded-2xl border border-white/10 bg-white/5 px-6 py-3 font-medium text-white transition hover:border-indigo-400 hover:bg-indigo-500/10"
          >
            Load More
          </button>
        </div>
      ) : null}
    </section>
  );
}

export default ResultGrid;