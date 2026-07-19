function SearchBar({ isLoading, query, onQueryChange, onSearch, history, onHistorySelect }) {
  const handleSubmit = (event) => {
    event.preventDefault();
    onSearch(query);
  };

  return (
    <section className="glass-panel rounded-3xl p-6 md:p-8">
      <div className="mb-5">
        <p className="text-sm uppercase tracking-[0.3em] text-indigo-300/80">Text Search</p>
        <h2 className="mt-2 text-2xl font-semibold text-white">Describe the image you want</h2>
      </div>

      <form className="flex flex-col gap-4 md:flex-row" onSubmit={handleSubmit}>
        <input
          type="text"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Describe what you are looking for..."
          className="flex-1 rounded-2xl border border-white/10 bg-slate-950/40 px-5 py-4 text-base text-slate-100 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/30"
        />

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex min-w-40 items-center justify-center gap-3 rounded-2xl bg-indigo-500 px-6 py-4 font-medium text-white shadow-glow transition hover:scale-[1.01] hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isLoading ? (
            <>
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Searching...
            </>
          ) : (
            "Search"
          )}
        </button>
      </form>

      {history.length ? (
        <div className="mt-5">
          <p className="mb-3 text-xs uppercase tracking-[0.28em] text-slate-400">Recent Searches</p>
          <div className="flex flex-wrap gap-2">
            {history.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onHistorySelect(item)}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 transition hover:border-indigo-400 hover:bg-indigo-500/10 hover:text-white"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default SearchBar;