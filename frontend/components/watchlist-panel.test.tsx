import { render, screen } from "@testing-library/react";
import { WatchlistPanel } from "./watchlist-panel";
import { useWatchlist } from "@/lib/watchlist/use-watchlist";

vi.mock("@/lib/watchlist/use-watchlist", () => ({
  useWatchlist: vi.fn(),
}));

const useWatchlistMock = vi.mocked(useWatchlist);

describe("WatchlistPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders loading state", () => {
    useWatchlistMock.mockReturnValue({
      watchlists: [],
      error: undefined,
      isLoading: true,
      createWatchlist: vi.fn(),
      renameWatchlist: vi.fn(),
      deleteWatchlist: vi.fn(),
      markWatchlistSeen: vi.fn(),
    });

    render(<WatchlistPanel />);

    expect(screen.getByText(/loading watchlists/i)).toBeInTheDocument();
  });

  it("renders empty state", () => {
    useWatchlistMock.mockReturnValue({
      watchlists: [],
      error: undefined,
      isLoading: false,
      createWatchlist: vi.fn(),
      renameWatchlist: vi.fn(),
      deleteWatchlist: vi.fn(),
      markWatchlistSeen: vi.fn(),
    });

    render(<WatchlistPanel />);

    expect(screen.getByText(/no watchlists yet/i)).toBeInTheDocument();
  });

  it("renders watchlist items and seen badge", () => {
    useWatchlistMock.mockReturnValue({
      watchlists: [
        { id: "wl-1", name: "Agentic AI", seen: false },
        { id: "wl-2", name: "Inference Infra", seen: true },
      ],
      error: undefined,
      isLoading: false,
      createWatchlist: vi.fn(),
      renameWatchlist: vi.fn(),
      deleteWatchlist: vi.fn(),
      markWatchlistSeen: vi.fn(),
    });

    render(<WatchlistPanel />);

    expect(screen.getByText("Agentic AI")).toBeInTheDocument();
    expect(screen.getByText("Inference Infra")).toBeInTheDocument();
    expect(screen.getByText(/seen/i)).toBeInTheDocument();
  });
});
