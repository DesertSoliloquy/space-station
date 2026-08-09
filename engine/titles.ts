// space-station-screens.md section 1: if the Station Director name is left
// blank, the player is referred to as "Station Director" alone (no
// interpolated stray space) rather than "Station Director " throughout the game.
export function formatStationDirectorTitle(stationDirectorName: string): string {
  const trimmed = stationDirectorName.trim();
  return trimmed ? `Station Director ${trimmed}` : 'Station Director';
}
