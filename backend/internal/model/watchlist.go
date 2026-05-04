package model

type Watchlist struct {
	ID         string `json:"id"`
	Name       string `json:"name"`
	LastSeenAt string `json:"lastSeenAt"`
	CreatedAt  string `json:"createdAt"`
	UpdatedAt  string `json:"updatedAt"`
}
