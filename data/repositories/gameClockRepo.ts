import type { SqlDatabase } from '../sqlite/types';
import type { GameClock } from '../../types';

interface GameClockRow {
  id: string;
  real_minutes_per_game_week: number;
  game_start_date: string;
  game_current_date: string;
  game_end_date: string;
}

function fromRow(row: GameClockRow): GameClock {
  return {
    id: row.id,
    realMinutesPerGameWeek: row.real_minutes_per_game_week,
    gameStartDate: row.game_start_date,
    gameCurrentDate: row.game_current_date,
    gameEndDate: row.game_end_date,
  };
}

export async function getGameClock(db: SqlDatabase): Promise<GameClock | null> {
  const row = await db.getFirstAsync<GameClockRow>('SELECT * FROM game_clock LIMIT 1');
  return row ? fromRow(row) : null;
}

export async function saveGameClock(db: SqlDatabase, clock: GameClock): Promise<void> {
  await db.runAsync(
    `INSERT INTO game_clock (id, real_minutes_per_game_week, game_start_date, game_current_date, game_end_date)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       real_minutes_per_game_week = excluded.real_minutes_per_game_week,
       game_start_date = excluded.game_start_date,
       game_current_date = excluded.game_current_date,
       game_end_date = excluded.game_end_date`,
    [clock.id, clock.realMinutesPerGameWeek, clock.gameStartDate, clock.gameCurrentDate, clock.gameEndDate]
  );
}
