package store

import (
	"context"
	"encoding/json"
	"time"
)

type DateRange struct {
	From *time.Time `json:"from,omitempty"`
	To   *time.Time `json:"to,omitempty"`
}

type WatchlistFilter struct {
	Category  []string   `json:"category,omitempty"`
	DateRange *DateRange `json:"dateRange,omitempty"`
	Keyword   string     `json:"keyword,omitempty"`
}

type Watchlist struct {
	ID         string          `json:"id"`
	UserID     string          `json:"userId"`
	Name       string          `json:"name"`
	FilterJSON json.RawMessage `json:"filterJson"`
	LastSeenAt *time.Time      `json:"lastSeenAt,omitempty"`
	CreatedAt  time.Time       `json:"createdAt"`
	UpdatedAt  time.Time       `json:"updatedAt"`
}

type WatchlistWithCount struct {
	Watchlist
	NewItemCount int `json:"newItemCount"`
}

func normalizeWatchlistFilterJSON(filterJSON json.RawMessage) (json.RawMessage, error) {
	if len(filterJSON) == 0 {
		return json.RawMessage(`{}`), nil
	}

	var parsed WatchlistFilter
	if err := json.Unmarshal(filterJSON, &parsed); err != nil {
		return nil, err
	}

	normalized, err := json.Marshal(parsed)
	if err != nil {
		return nil, err
	}
	return normalized, nil
}

func (s *Store) CreateWatchlist(ctx context.Context, userID, name string, filterJSON json.RawMessage) (*Watchlist, error) {
	normalizedFilter, err := normalizeWatchlistFilterJSON(filterJSON)
	if err != nil {
		return nil, err
	}

	var wl Watchlist
	err = s.pool.QueryRow(ctx,
		`INSERT INTO watchlists (user_id, name, filter_json)
		 VALUES ($1, $2, $3)
		 RETURNING id, user_id, name, filter_json, last_seen_at, created_at, updated_at`,
		userID, name, normalizedFilter,
	).Scan(
		&wl.ID,
		&wl.UserID,
		&wl.Name,
		&wl.FilterJSON,
		&wl.LastSeenAt,
		&wl.CreatedAt,
		&wl.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}

	return &wl, nil
}

func (s *Store) GetWatchlistsByUser(ctx context.Context, userID string) ([]WatchlistWithCount, error) {
	rows, err := s.pool.Query(ctx,
		`SELECT w.id, w.user_id, w.name, w.filter_json, w.last_seen_at, w.created_at, w.updated_at,
		        COUNT(t.id)::int AS new_item_count
		 FROM watchlists w
		 LEFT JOIN topics t
		   ON (w.last_seen_at IS NULL OR t.created_at > w.last_seen_at)
		  AND (
		    COALESCE(NULLIF(w.filter_json->>'keyword', ''), '') = ''
		    OR t.title ILIKE '%' || (w.filter_json->>'keyword') || '%'
		    OR t.summary ILIKE '%' || (w.filter_json->>'keyword') || '%'
		    OR t.domain ILIKE '%' || (w.filter_json->>'keyword') || '%'
		  )
		  AND (
		    COALESCE(jsonb_array_length(w.filter_json->'category'), 0) = 0
		    OR t.category IN (
		      SELECT jsonb_array_elements_text(w.filter_json->'category')
		    )
		  )
		  AND (
		    COALESCE(w.filter_json->'dateRange'->>'from', '') = ''
		    OR t.created_at >= (w.filter_json->'dateRange'->>'from')::timestamptz
		  )
		  AND (
		    COALESCE(w.filter_json->'dateRange'->>'to', '') = ''
		    OR t.created_at <= (w.filter_json->'dateRange'->>'to')::timestamptz
		  )
		 WHERE w.user_id = $1
		 GROUP BY w.id, w.user_id, w.name, w.filter_json, w.last_seen_at, w.created_at, w.updated_at
		 ORDER BY w.created_at DESC`,
		userID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var watchlists []WatchlistWithCount
	for rows.Next() {
		var item WatchlistWithCount
		if err := rows.Scan(
			&item.ID,
			&item.UserID,
			&item.Name,
			&item.FilterJSON,
			&item.LastSeenAt,
			&item.CreatedAt,
			&item.UpdatedAt,
			&item.NewItemCount,
		); err != nil {
			return nil, err
		}
		watchlists = append(watchlists, item)
	}

	return watchlists, rows.Err()
}

func (s *Store) UpdateWatchlist(ctx context.Context, id, name string, lastSeenAt *time.Time) (*Watchlist, error) {
	var wl Watchlist
	err := s.pool.QueryRow(ctx,
		`UPDATE watchlists
		 SET name = $2,
		     last_seen_at = COALESCE($3, last_seen_at),
		     updated_at = now()
		 WHERE id = $1
		 RETURNING id, user_id, name, filter_json, last_seen_at, created_at, updated_at`,
		id, name, lastSeenAt,
	).Scan(
		&wl.ID,
		&wl.UserID,
		&wl.Name,
		&wl.FilterJSON,
		&wl.LastSeenAt,
		&wl.CreatedAt,
		&wl.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}

	return &wl, nil
}

func (s *Store) DeleteWatchlist(ctx context.Context, id string) error {
	_, err := s.pool.Exec(ctx, `DELETE FROM watchlists WHERE id = $1`, id)
	return err
}
