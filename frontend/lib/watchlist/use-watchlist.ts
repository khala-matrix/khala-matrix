import useSWR from "swr";

export const WATCHLIST_API_PATH = "/api/v1/watchlists";

export type WatchlistItem = {
  id: string;
  name: string;
  seen: boolean;
};

type WatchlistResponse = {
  watchlists: WatchlistItem[];
};

type CreateWatchlistPayload = {
  name: string;
};

type RenameWatchlistPayload = {
  name: string;
};

type SeenWatchlistPayload = {
  seen: boolean;
};

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    throw new Error(`Watchlist request failed with status ${response.status}`);
  }

  return (await response.json()) as T;
}

export function useWatchlist() {
  const { data, error, isLoading, mutate } = useSWR<WatchlistResponse>(
    WATCHLIST_API_PATH,
    (url: string) => fetchJson<WatchlistResponse>(url),
  );

  const watchlists = data?.watchlists ?? [];

  const createWatchlist = async (name: string) => {
    const created = await fetchJson<WatchlistItem>(WATCHLIST_API_PATH, {
      method: "POST",
      body: JSON.stringify({ name } satisfies CreateWatchlistPayload),
    });

    await mutate(
      (current) => ({ watchlists: [...(current?.watchlists ?? []), created] }),
      { revalidate: false },
    );

    return created;
  };

  const renameWatchlist = async (id: string, name: string) => {
    const updated = await fetchJson<WatchlistItem>(`${WATCHLIST_API_PATH}/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ name } satisfies RenameWatchlistPayload),
    });

    await mutate(
      (current) => ({
        watchlists: (current?.watchlists ?? []).map((item) =>
          item.id === id ? updated : item,
        ),
      }),
      { revalidate: false },
    );

    return updated;
  };

  const deleteWatchlist = async (id: string) => {
    await fetchJson<{ id: string }>(`${WATCHLIST_API_PATH}/${id}`, {
      method: "DELETE",
    });

    await mutate(
      (current) => ({
        watchlists: (current?.watchlists ?? []).filter((item) => item.id !== id),
      }),
      { revalidate: false },
    );
  };

  const markWatchlistSeen = async (id: string, seen: boolean = true) => {
    const updated = await fetchJson<WatchlistItem>(`${WATCHLIST_API_PATH}/${id}/seen`, {
      method: "POST",
      body: JSON.stringify({ seen } satisfies SeenWatchlistPayload),
    });

    await mutate(
      (current) => ({
        watchlists: (current?.watchlists ?? []).map((item) =>
          item.id === id ? updated : item,
        ),
      }),
      { revalidate: false },
    );

    return updated;
  };

  return {
    watchlists,
    error,
    isLoading,
    createWatchlist,
    renameWatchlist,
    deleteWatchlist,
    markWatchlistSeen,
  };
}
