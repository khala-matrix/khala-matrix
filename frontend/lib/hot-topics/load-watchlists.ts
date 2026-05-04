const WATCHLIST_ENDPOINT = "/api/v1/watchlists";
const FETCH_TIMEOUT_MS = 5000;

export type PatchWatchlistItemInput = {
  currentName: string;
  nextName: string;
};

function normalizeWatchlistName(value: string): string {
  return value.trim();
}

async function request(
  path: string,
  init: RequestInit & { method: "PATCH" | "DELETE" },
) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(`${WATCHLIST_ENDPOINT}/${encodeURIComponent(path)}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.headers ?? {}),
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`watchlist request failed with status ${response.status}`);
    }
  } finally {
    clearTimeout(timeout);
  }
}

export async function patchWatchlistItem({
  currentName,
  nextName,
}: PatchWatchlistItemInput): Promise<void> {
  const normalizedCurrentName = normalizeWatchlistName(currentName);
  const normalizedNextName = normalizeWatchlistName(nextName);

  if (!normalizedCurrentName || !normalizedNextName) {
    throw new Error("watchlist item name cannot be empty");
  }

  await request(normalizedCurrentName, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: normalizedNextName,
    }),
  });
}

export async function deleteWatchlistItem(name: string): Promise<void> {
  const normalizedName = normalizeWatchlistName(name);

  if (!normalizedName) {
    throw new Error("watchlist item name cannot be empty");
  }

  await request(normalizedName, {
    method: "DELETE",
  });
}
