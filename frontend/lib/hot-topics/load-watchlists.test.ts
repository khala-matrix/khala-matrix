import { deleteWatchlistItem, patchWatchlistItem } from "./load-watchlists";

describe("watchlist loader", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("sends PATCH request for rename", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
    } as Response);

    await patchWatchlistItem({
      currentName: "Model context protocol standardization progress",
      nextName: "MCP standardization roadmap",
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/v1/watchlists/Model%20context%20protocol%20standardization%20progress",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({
          name: "MCP standardization roadmap",
        }),
      }),
    );
  });

  it("sends DELETE request for remove action", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
    } as Response);

    await deleteWatchlistItem("Enterprise adoption of model routing gateways");

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/v1/watchlists/Enterprise%20adoption%20of%20model%20routing%20gateways",
      expect.objectContaining({
        method: "DELETE",
      }),
    );
  });
});
