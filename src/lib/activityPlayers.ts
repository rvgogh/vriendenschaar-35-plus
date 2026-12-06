export interface ArchivablePlayer {
  id: number;
  archived_at?: string | null;
}

/** An archive only removes a player from activities at or after their archive date. */
export function playersForActivity<T extends ArchivablePlayer>(players: T[], activityAt: string | null): T[] {
  return players.filter(player => !player.archived_at || (
    activityAt !== null && new Date(activityAt).getTime() < new Date(player.archived_at).getTime()
  ));
}

export function trainingAttendanceCounts(players: ArchivablePlayer[], statuses: { player_id: number; status: string }[]) {
  const ids = new Set(players.map(player => player.id));
  const relevant = statuses.filter(status => ids.has(status.player_id));
  const yesCount = relevant.filter(status => status.status === 'YES').length;
  const noCount = relevant.filter(status => status.status === 'NO').length;
  return { yesCount, noCount, unknownCount: Math.max(0, players.length - yesCount - noCount) };
}