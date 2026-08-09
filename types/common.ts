// Shared primitive aliases used across every entity type.

/** In-game date, stored as an ISO-8601 date string (e.g. "2101-03-17"). */
export type GameDate = string;

/** Currency amount, in whole dollars. Can be negative (debt is allowed). */
export type Currency = number;
