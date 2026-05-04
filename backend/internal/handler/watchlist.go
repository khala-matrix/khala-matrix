package handler

import (
	"errors"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/khala-matrix/backend/internal/store"
)

type createWatchlistRequest struct {
	Name            string  `json:"name"`
	LastSeenAt      *string `json:"lastSeenAt"`
	LastSeenAtSnake *string `json:"last_seen_at"`
}

type updateWatchlistRequest struct {
	Name            *string `json:"name"`
	LastSeenAt      *string `json:"lastSeenAt"`
	LastSeenAtSnake *string `json:"last_seen_at"`
}

func RegisterWatchlistRoutes(router fiber.Router, st *store.Store) {
	router.Get("/", func(c *fiber.Ctx) error {
		userID := strings.TrimSpace(c.Get("X-User-ID"))
		if userID == "" {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "X-User-ID header is required"})
		}

		watchlists, err := st.ListWatchlistsByUser(c.Context(), userID)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "failed to list watchlists"})
		}
		return c.JSON(watchlists)
	})

	router.Post("/", func(c *fiber.Ctx) error {
		userID := strings.TrimSpace(c.Get("X-User-ID"))
		if userID == "" {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "X-User-ID header is required"})
		}

		var req createWatchlistRequest
		if err := c.BodyParser(&req); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid request body"})
		}

		name := strings.TrimSpace(req.Name)
		if name == "" {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "name is required"})
		}

		lastSeenRaw := req.LastSeenAt
		if req.LastSeenAtSnake != nil {
			lastSeenRaw = req.LastSeenAtSnake
		}

		var lastSeenAt time.Time
		if lastSeenRaw == nil || strings.TrimSpace(*lastSeenRaw) == "" {
			lastSeenAt = time.Now().UTC()
		} else {
			parsed, err := time.Parse(time.RFC3339, strings.TrimSpace(*lastSeenRaw))
			if err != nil {
				return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "last_seen_at must be RFC3339"})
			}
			lastSeenAt = parsed.UTC()
		}

		created, err := st.CreateWatchlist(c.Context(), userID, name, lastSeenAt)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "failed to create watchlist"})
		}
		return c.Status(fiber.StatusCreated).JSON(created)
	})

	router.Patch("/:id", func(c *fiber.Ctx) error {
		userID := strings.TrimSpace(c.Get("X-User-ID"))
		if userID == "" {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "X-User-ID header is required"})
		}

		id := c.Params("id")
		if _, err := uuid.Parse(id); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid watchlist id"})
		}

		var req updateWatchlistRequest
		if err := c.BodyParser(&req); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid request body"})
		}

		var name *string
		if req.Name != nil {
			trimmed := strings.TrimSpace(*req.Name)
			if trimmed == "" {
				return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "name must not be empty"})
			}
			name = &trimmed
		}

		lastSeenRaw := req.LastSeenAt
		if req.LastSeenAtSnake != nil {
			lastSeenRaw = req.LastSeenAtSnake
		}

		var lastSeenAt *time.Time
		if lastSeenRaw != nil {
			parsed, err := time.Parse(time.RFC3339, strings.TrimSpace(*lastSeenRaw))
			if err != nil {
				return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "last_seen_at must be RFC3339"})
			}
			utc := parsed.UTC()
			lastSeenAt = &utc
		}

		if name == nil && lastSeenAt == nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "at least one of name or last_seen_at is required"})
		}

		updated, err := st.UpdateWatchlist(c.Context(), id, userID, name, lastSeenAt)
		if err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "watchlist not found"})
			}
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "failed to update watchlist"})
		}

		return c.JSON(updated)
	})

	router.Delete("/:id", func(c *fiber.Ctx) error {
		userID := strings.TrimSpace(c.Get("X-User-ID"))
		if userID == "" {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "X-User-ID header is required"})
		}

		id := c.Params("id")
		if _, err := uuid.Parse(id); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid watchlist id"})
		}

		deleted, err := st.DeleteWatchlist(c.Context(), id, userID)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "failed to delete watchlist"})
		}
		if !deleted {
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "watchlist not found"})
		}
		return c.SendStatus(fiber.StatusNoContent)
	})
}
