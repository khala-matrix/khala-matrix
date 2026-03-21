"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { MOCK_HOT_TOPICS_PAGE_DATA } from "@/lib/hot-topics/mock-data";
import { HotTopicsPageData, Topic } from "@/lib/hot-topics/types";

const FILTERS_STORAGE_KEY = "hot-topics-filters";
const PAGE_DATA_ENDPOINT = "/api/v1/hot-topics/page-data";

type TopicFilters = {
  category: string;
  search: string;
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

function formatGrowth(value: number) {
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function maturityLabel(topic: Topic) {
  if (topic.maturity === "mainstream") {
    return "Mainstream";
  }

  if (topic.maturity === "scaling") {
    return "Scaling";
  }

  return "Emerging";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isHotTopicsPageData(value: unknown): value is HotTopicsPageData {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.generatedAt === "string" &&
    typeof value.headline === "string" &&
    typeof value.subheadline === "string" &&
    Array.isArray(value.stats) &&
    Array.isArray(value.topics) &&
    Array.isArray(value.briefing) &&
    isStringArray(value.watchlist) &&
    Array.isArray(value.sources)
  );
}

type FilterBarProps = {
  categories: string[];
  filters: TopicFilters;
  onFiltersChange: (nextFilters: TopicFilters) => void;
  onClear: () => void;
};

function FilterBar({
  categories,
  filters,
  onFiltersChange,
  onClear,
}: FilterBarProps) {
  const hasActiveFilters = Boolean(filters.category || filters.search.trim());

  return (
    <div className="panel rounded-2xl p-4">
      <div className="grid gap-3 md:grid-cols-[220px_1fr_auto] md:items-center">
        <label className="flex flex-col gap-2 text-sm text-[var(--muted)]">
          Category
          <select
            value={filters.category}
            onChange={(event) =>
              onFiltersChange({
                ...filters,
                category: event.target.value,
              })
            }
            className="rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm text-[var(--ink)] outline-none transition focus:border-[var(--primary)]"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-2 text-sm text-[var(--muted)]">
          Search
          <input
            value={filters.search}
            onChange={(event) =>
              onFiltersChange({
                ...filters,
                search: event.target.value,
              })
            }
            placeholder="Search title or summary"
            className="rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm text-[var(--ink)] outline-none transition focus:border-[var(--primary)]"
          />
        </label>

        <button
          type="button"
          onClick={onClear}
          disabled={!hasActiveFilters}
          className="rounded-full border border-[var(--line)] bg-white px-4 py-2 text-sm font-semibold transition enabled:hover:border-[var(--primary)] enabled:hover:text-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Clear filters
        </button>
      </div>
    </div>
  );
}

type EmptyTopicsStateProps = {
  onClear: () => void;
};

function EmptyTopicsState({ onClear }: EmptyTopicsStateProps) {
  return (
    <article className="panel rounded-3xl p-6 lg:col-span-2">
      <div className="mx-auto flex max-w-md flex-col items-center text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--line)] bg-white/85 text-[var(--muted)]">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-7 w-7"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4.5 4.5" />
            <path d="M8 11h6" />
          </svg>
        </div>
        <p className="text-base font-semibold text-[var(--ink)]">No topics match your filters</p>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Try broadening category or search terms, then refresh the list.
        </p>
        <button
          type="button"
          onClick={onClear}
          className="mt-5 rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--primary-ink)] transition hover:brightness-105"
        >
          Clear all filters
        </button>
      </div>
    </article>
  );
}

export default function Home() {
  const [data, setData] = useState<HotTopicsPageData>(MOCK_HOT_TOPICS_PAGE_DATA);
  const [mode, setMode] = useState<"mock" | "backend">("mock");
  const [filters, setFilters] = useState<TopicFilters>({
    category: "",
    search: "",
  });
  const [isFiltersHydrated, setIsFiltersHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      try {
        const response = await fetch(PAGE_DATA_ENDPOINT, {
          headers: {
            Accept: "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(`page-data request failed with status ${response.status}`);
        }

        const payload = (await response.json()) as unknown;

        if (!cancelled && isHotTopicsPageData(payload)) {
          setData(payload);
          setMode("mock");
        }
      } catch (error) {
        console.warn("Unable to refresh hot topics payload from API route.", error);
      }
    };

    void fetchData();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      const rawFilters = window.localStorage.getItem(FILTERS_STORAGE_KEY);

      if (!rawFilters) {
        return;
      }

      const parsed = JSON.parse(rawFilters) as Partial<TopicFilters>;

      setFilters({
        category: typeof parsed.category === "string" ? parsed.category : "",
        search: typeof parsed.search === "string" ? parsed.search : "",
      });
    } catch (error) {
      console.warn("Unable to restore topic filters from localStorage.", error);
    } finally {
      setIsFiltersHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isFiltersHydrated) {
      return;
    }

    try {
      window.localStorage.setItem(FILTERS_STORAGE_KEY, JSON.stringify(filters));
    } catch (error) {
      console.warn("Unable to persist topic filters to localStorage.", error);
    }
  }, [filters, isFiltersHydrated]);

  const categories = useMemo(
    () => Array.from(new Set(data.topics.map((topic) => topic.category))),
    [data.topics],
  );

  const filteredTopics = data.topics.filter((topic) => {
    const matchCategory = !filters.category || topic.category === filters.category;
    const matchSearch =
      !filters.search ||
      topic.title.toLowerCase().includes(filters.search.toLowerCase()) ||
      topic.summary.toLowerCase().includes(filters.search.toLowerCase());

    return matchCategory && matchSearch;
  });

  const clearFilters = () => {
    setFilters({
      category: "",
      search: "",
    });
  };

  return (
    <div className="app-shell">
      <div className="glow-orb glow-orb--one" />
      <div className="glow-orb glow-orb--two" />

      <main className="relative mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 pb-16 pt-7 md:px-10 md:pt-10 lg:px-12">
        <nav className="stagger flex items-center justify-between" style={{ animationDelay: "0.04s" }}>
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[var(--muted)]">
              Signal Atlas
            </p>
            <p className="text-lg font-semibold">AI Topic Radar</p>
          </div>
          <div className="flex items-center gap-3 text-sm font-semibold">
            <Link
              href="/office"
              className="rounded-full border border-[var(--line)] bg-white/80 px-4 py-2 transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
            >
              Office
            </Link>
            <Link
              href="/dashboard"
              className="rounded-full border border-[var(--line)] bg-white/80 px-4 py-2 transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
            >
              Dashboard
            </Link>
            <Link
              href="/login"
              className="rounded-full bg-[var(--primary)] px-4 py-2 text-[var(--primary-ink)] transition hover:brightness-105"
            >
              Analyst Access
            </Link>
          </div>
        </nav>

        <section className="grid gap-7 md:grid-cols-[1.2fr_0.8fr] md:items-end">
          <div className="space-y-5">
            <p
              className="stagger badge inline-flex rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em]"
              style={{ animationDelay: "0.08s" }}
            >
              Live Intelligence Feed
            </p>
            <h1
              className="stagger text-4xl font-semibold leading-tight tracking-tight text-[var(--ink)] md:text-6xl"
              style={{ animationDelay: "0.13s" }}
            >
              {data.headline}
            </h1>
            <p
              className="stagger max-w-2xl text-base leading-relaxed text-[var(--muted)] md:text-lg"
              style={{ animationDelay: "0.2s" }}
            >
              {data.subheadline}
            </p>
            <p
              className="stagger font-mono text-xs text-[var(--muted)]"
              style={{ animationDelay: "0.25s" }}
            >
              Data source: <span className="font-semibold uppercase">{mode}</span> mode | Snapshot {dateFormatter.format(new Date(data.generatedAt))}
            </p>
          </div>

          <aside className="stagger panel rounded-3xl p-6" style={{ animationDelay: "0.24s" }}>
            <h2 className="text-lg font-semibold">Today’s briefing</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
              {data.briefing[0]?.headline}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
              {data.briefing[0]?.impact}
            </p>
          </aside>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {data.stats.map((stat, index) => (
            <article
              key={stat.id}
              className="stagger panel rounded-2xl p-4"
              style={{ animationDelay: `${0.1 + index * 0.05}s` }}
            >
              <p className="text-xs uppercase tracking-[0.12em] text-[var(--muted)]">{stat.label}</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight">{stat.value}</p>
              <p className="mt-2 text-sm font-medium text-[var(--accent)]">{stat.delta}</p>
            </article>
          ))}
        </section>

        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">Top AI domains right now</h2>
            <p className="text-sm text-[var(--muted)]">Sorted by internal heat score and weekly movement.</p>
          </div>

          <FilterBar
            categories={categories}
            filters={filters}
            onFiltersChange={setFilters}
            onClear={clearFilters}
          />

          <div className="grid gap-4 lg:grid-cols-2">
            {filteredTopics.map((topic, index) => (
              <article
                key={topic.id}
                className="stagger panel-strong rounded-3xl p-5"
                style={{ animationDelay: `${0.16 + index * 0.05}s` }}
              >
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                      {topic.domain}
                    </p>
                    <h3 className="mt-1 text-xl font-semibold">{topic.title}</h3>
                  </div>
                  <div className="badge rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em]">
                    {maturityLabel(topic)}
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[var(--muted)]">{topic.summary}</p>

                <div className="mt-4 grid gap-2 rounded-2xl border border-[var(--line)] bg-white/80 p-3 text-sm sm:grid-cols-2">
                  <p>
                    <span className="font-semibold text-[var(--ink)]">Heat score:</span> {topic.heatScore}
                  </p>
                  <p>
                    <span className="font-semibold text-[var(--ink)]">Weekly growth:</span> {formatGrowth(topic.weeklyGrowthPercent)}
                  </p>
                </div>

                <ul className="mt-4 space-y-2">
                  {topic.notableSignals.slice(0, 2).map((signal) => (
                    <li key={signal} className="rounded-xl border border-[var(--line)] bg-white/80 px-3 py-2 text-sm text-[var(--muted)]">
                      {signal}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
            {filteredTopics.length === 0 ? <EmptyTopicsState onClear={clearFilters} /> : null}
          </div>
        </section>

        <section className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
          <article className="panel rounded-3xl p-6">
            <h2 className="text-2xl font-semibold">Latest timeline</h2>
            <ul className="mt-5 space-y-3">
              {data.briefing.map((item) => (
                <li key={item.id} className="rounded-2xl border border-[var(--line)] bg-white/85 p-4">
                  <p className="font-mono text-xs text-[var(--muted)]">{item.date}</p>
                  <p className="mt-2 text-base font-semibold">{item.headline}</p>
                  <p className="mt-2 text-sm text-[var(--muted)]">{item.impact}</p>
                </li>
              ))}
            </ul>
          </article>

          <article className="panel rounded-3xl p-6">
            <h2 className="text-2xl font-semibold">Watchlist and feeds</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Key events and source feeds used to fill the topic model payload.
            </p>

            <ul className="mt-5 space-y-2">
              {data.watchlist.map((item) => (
                <li key={item} className="rounded-xl border border-[var(--line)] bg-white/85 px-3 py-2 text-sm text-[var(--muted)]">
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-5 grid gap-3">
              {data.sources.map((source) => (
                <a
                  key={source.id}
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl border border-[var(--line)] bg-white/85 px-3 py-2 text-sm transition hover:border-[var(--primary)]"
                >
                  <p className="font-semibold">{source.name}</p>
                  <p className="mt-1 font-mono text-xs uppercase tracking-[0.08em] text-[var(--muted)]">
                    {source.type} | checked {dateFormatter.format(new Date(source.lastCheckedAt))}
                  </p>
                </a>
              ))}
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}
