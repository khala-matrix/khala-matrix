"use client";

import { useWatchlist } from "@/lib/watchlist/use-watchlist";

export function WatchlistPanel() {
  const { watchlists, isLoading, error } = useWatchlist();

  return (
    <section className="panel rounded-3xl p-5 md:p-6" aria-label="watchlist-panel">
      <h2 className="text-xl font-semibold">Signal watchlist</h2>

      {isLoading ? (
        <p className="mt-4 text-sm text-[var(--muted)]">Loading watchlists...</p>
      ) : null}

      {!isLoading && error ? (
        <p className="mt-4 text-sm text-[var(--warning)]">Failed to load watchlists.</p>
      ) : null}

      {!isLoading && !error && watchlists.length === 0 ? (
        <p className="mt-4 text-sm text-[var(--muted)]">No watchlists yet.</p>
      ) : null}

      {!isLoading && !error && watchlists.length > 0 ? (
        <ul className="mt-4 space-y-2" aria-label="watchlist-items">
          {watchlists.map((item) => (
            <li
              key={item.id}
              className="rounded-xl border border-[var(--line)] bg-white/85 px-3 py-2 text-sm text-[var(--muted)]"
            >
              <span>{item.name}</span>
              {item.seen ? (
                <span className="ml-2 rounded-full bg-[var(--line)] px-2 py-0.5 text-xs uppercase">
                  seen
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
