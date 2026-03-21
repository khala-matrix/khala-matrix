import { act, renderHook } from "@testing-library/react";
import useSWR from "swr";
import {
  type WatchlistItem,
  WATCHLIST_API_PATH,
  useWatchlist,
} from "./use-watchlist";

vi.mock("swr", () => ({
  default: vi.fn(),
}));

const useSWRMock = vi.mocked(useSWR);

function mockUseWatchlistSWR(watchlists: WatchlistItem[] = []) {
  const mutate = vi.fn().mockResolvedValue(undefined);

  useSWRMock.mockReturnValue({
    data: { watchlists },
    error: undefined,
    isLoading: false,
    mutate,
  } as never);

  return { mutate };
}

describe("useWatchlist", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns watchlist items from SWR", () => {
    mockUseWatchlistSWR([
      { id: "wl-1", name: "Agentic AI", seen: false },
      { id: "wl-2", name: "Inference Infra", seen: true },
    ]);

    const { result } = renderHook(() => useWatchlist());

    expect(result.current.watchlists).toEqual([
      { id: "wl-1", name: "Agentic AI", seen: false },
      { id: "wl-2", name: "Inference Infra", seen: true },
    ]);
    expect(useSWRMock).toHaveBeenCalledWith(WATCHLIST_API_PATH, expect.any(Function));
  });

  it("creates a watchlist and appends it via mutate", async () => {
    const seed: WatchlistItem[] = [{ id: "wl-1", name: "Agentic AI", seen: false }];
    const created: WatchlistItem = { id: "wl-2", name: "RAG Ops", seen: false };

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => created,
    } as Response);

    const { mutate } = mockUseWatchlistSWR(seed);
    const { result } = renderHook(() => useWatchlist());

    await act(async () => {
      await result.current.createWatchlist(created.name);
    });

    expect(fetchMock).toHaveBeenCalledWith(
      WATCHLIST_API_PATH,
      expect.objectContaining({ method: "POST" }),
    );
    expect(mutate).toHaveBeenCalledTimes(1);
    expect(mutate).toHaveBeenCalledWith(expect.any(Function), { revalidate: false });

    const [updater] = mutate.mock.calls[0] as [
      (data: { watchlists: WatchlistItem[] }) => { watchlists: WatchlistItem[] },
    ];
    expect(updater({ watchlists: seed }).watchlists).toEqual([...seed, created]);

    fetchMock.mockRestore();
  });

  it("renames a watchlist and updates it via mutate", async () => {
    const seed: WatchlistItem[] = [{ id: "wl-1", name: "Old Name", seen: false }];
    const renamed: WatchlistItem = { id: "wl-1", name: "New Name", seen: false };

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => renamed,
    } as Response);

    const { mutate } = mockUseWatchlistSWR(seed);
    const { result } = renderHook(() => useWatchlist());

    await act(async () => {
      await result.current.renameWatchlist("wl-1", "New Name");
    });

    expect(fetchMock).toHaveBeenCalledWith(
      `${WATCHLIST_API_PATH}/wl-1`,
      expect.objectContaining({ method: "PATCH" }),
    );
    expect(mutate).toHaveBeenCalledWith(expect.any(Function), { revalidate: false });

    const [updater] = mutate.mock.calls[0] as [
      (data: { watchlists: WatchlistItem[] }) => { watchlists: WatchlistItem[] },
    ];
    expect(updater({ watchlists: seed }).watchlists).toEqual([renamed]);

    fetchMock.mockRestore();
  });

  it("deletes a watchlist and removes it via mutate", async () => {
    const seed: WatchlistItem[] = [
      { id: "wl-1", name: "Agentic AI", seen: false },
      { id: "wl-2", name: "RAG Ops", seen: false },
    ];

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ id: "wl-1" }),
    } as Response);

    const { mutate } = mockUseWatchlistSWR(seed);
    const { result } = renderHook(() => useWatchlist());

    await act(async () => {
      await result.current.deleteWatchlist("wl-1");
    });

    expect(fetchMock).toHaveBeenCalledWith(
      `${WATCHLIST_API_PATH}/wl-1`,
      expect.objectContaining({ method: "DELETE" }),
    );
    expect(mutate).toHaveBeenCalledWith(expect.any(Function), { revalidate: false });

    const [updater] = mutate.mock.calls[0] as [
      (data: { watchlists: WatchlistItem[] }) => { watchlists: WatchlistItem[] },
    ];
    expect(updater({ watchlists: seed }).watchlists).toEqual([
      { id: "wl-2", name: "RAG Ops", seen: false },
    ]);

    fetchMock.mockRestore();
  });

  it("marks a watchlist as seen and updates it via mutate", async () => {
    const seed: WatchlistItem[] = [{ id: "wl-1", name: "Agentic AI", seen: false }];
    const seenItem: WatchlistItem = { id: "wl-1", name: "Agentic AI", seen: true };

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => seenItem,
    } as Response);

    const { mutate } = mockUseWatchlistSWR(seed);
    const { result } = renderHook(() => useWatchlist());

    await act(async () => {
      await result.current.markWatchlistSeen("wl-1", true);
    });

    expect(fetchMock).toHaveBeenCalledWith(
      `${WATCHLIST_API_PATH}/wl-1/seen`,
      expect.objectContaining({ method: "POST" }),
    );
    expect(mutate).toHaveBeenCalledWith(expect.any(Function), { revalidate: false });

    const [updater] = mutate.mock.calls[0] as [
      (data: { watchlists: WatchlistItem[] }) => { watchlists: WatchlistItem[] },
    ];
    expect(updater({ watchlists: seed }).watchlists).toEqual([seenItem]);

    fetchMock.mockRestore();
  });
});
