package store

import (
	"context"
	"time"

	"github.com/khala-matrix/backend/internal/model"
)

func (s *Store) ListWatchlistsByUser(ctx context.Context, userID string) ([]model.Watchlist, error) {
	rows, err := s.pool.Query(ctx,
		`SELECT id, name, last_seen_at, created_at, updated_at
		 FROM watchlists
		 WHERE user_id = $1
		 ORDER BY updated_at DESC`,
		userID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var watchlists []model.Watchlist
	for rows.Next() {
		var w model.Watchlist
		var lastSeenAt, createdAt, updatedAt time.Time
		if err := rows.Scan(&w.ID, &w.Name, &lastSeenAt, &createdAt, &updatedAt); err != nil {
			return nil, err
		}
		w.LastSeenAt = lastSeenAt.Format(time.RFC3339)
		w.CreatedAt = createdAt.Format(time.RFC3339)
		w.UpdatedAt = updatedAt.Format(time.RFC3339)
		watchlists = append(watchlists, w)
	}

	return watchlists, rows.Err()
}

func (s *Store) CreateWatchlist(ctx context.Context, userID, name string, lastSeenAt time.Time) (*model.Watchlist, error) {
	var w model.Watchlist
	var ls, createdAt, updatedAt time.Time
	err := s.pool.QueryRow(ctx,
		`INSERT INTO watchlists (user_id, name, last_seen_at)
		 VALUES ($1, $2, $3)
		 RETURNING id, name, last_seen_at, created_at, updated_at`,
		userID, name, lastSeenAt,
	).Scan(&w.ID, &w.Name, &ls, &createdAt, &updatedAt)
	if err != nil {
		return nil, err
	}
	w.LastSeenAt = ls.Format(time.RFC3339)
	w.CreatedAt = createdAt.Format(time.RFC3339)
	w.UpdatedAt = updatedAt.Format(time.RFC3339)
	return &w, nil
}

func (s *Store) UpdateWatchlist(ctx context.Context, id, userID string, name *string, lastSeenAt *time.Time) (*model.Watchlist, error) {
	var w model.Watchlist
	var ls, createdAt, updatedAt time.Time
	err := s.pool.QueryRow(ctx,
		`UPDATE watchlists
		 SET name = COALESCE($3, name),
		     last_seen_at = COALESCE($4, last_seen_at),
		     updated_at = now()
		 WHERE id = $1 AND user_id = $2
		 RETURNING id, name, last_seen_at, created_at, updated_at`,
		id, userID, name, lastSeenAt,
	).Scan(&w.ID, &w.Name, &ls, &createdAt, &updatedAt)
	if err != nil {
		return nil, err
	}
	w.LastSeenAt = ls.Format(time.RFC3339)
	w.CreatedAt = createdAt.Format(time.RFC3339)
	w.UpdatedAt = updatedAt.Format(time.RFC3339)
	return &w, nil
}

func (s *Store) DeleteWatchlist(ctx context.Context, id, userID string) (bool, error) {
	result, err := s.pool.Exec(ctx,
		`DELETE FROM watchlists WHERE id = $1 AND user_id = $2`,
		id, userID,
	)
	if err != nil {
		return false, err
	}
	return result.RowsAffected() > 0, nil
}
