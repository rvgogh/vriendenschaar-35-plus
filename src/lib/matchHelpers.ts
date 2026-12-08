/**
 * Determines if a match is open to all players (KNVB members and non-members).
 * Currently this applies to the Gecu cup matches.
 */
export type MatchStatus = 'planned' | 'played' | 'cancelled';

export const MATCH_STATUS_LABEL: Record<MatchStatus, string> = {
  planned: 'Gepland',
  played: 'Gespeeld',
  cancelled: 'Afgelast',
};

/** Dutch label for a match status; unknown or missing values read as Gepland. */
export const matchStatusLabel = (status: string | null | undefined): string =>
  MATCH_STATUS_LABEL[status as MatchStatus] ?? MATCH_STATUS_LABEL.planned;

export const isMatchCancelled = (status: string | null | undefined): boolean =>
  status === 'cancelled';

export const isOpenToAllPlayers = (opponent: string | null | undefined): boolean => {
  if (!opponent) return false;
  return opponent.toLowerCase().includes("gecu");
};

export type MatchPlayer = { knvb_member: boolean; match_team?: number | null };
export type MatchContext = { team?: number; match_date?: string | null };
export const TEAM_MATCHES_FROM = '2027-02-01';
export const usesMatchTeams = (match: MatchContext): boolean =>
  !!match.match_date && new Date(match.match_date).toLocaleDateString('en-CA', { timeZone: 'Europe/Amsterdam' }) >= TEAM_MATCHES_FROM;

export const canPlayMatch = (player: MatchPlayer, opponent: string | null | undefined, match: MatchContext = {}) =>
  usesMatchTeams(match) ? player.match_team === (match.team ?? 1) : player.knvb_member || isOpenToAllPlayers(opponent);

export const canGuestMatch = (player: MatchPlayer, match: MatchContext) =>
  usesMatchTeams(match) && player.match_team !== (match.team ?? 1);

export const matchTeamLabel = (team: number | null | undefined) => team ? `Team ${team}` : 'Alleen trainen';

/** Label next to a player at a training: their match team, or that they only train. */
export const trainingTeamLabel = (matchTeam: number | null | undefined): string =>
  matchTeam ? `Team ${matchTeam}` : 'Trainingslid';

export type TeamGroup<T> = { key: string; label: string; players: T[] };

/**
 * Group players into blocks: Team 1, Team 2 (ascending), then the players who only
 * train. Empty blocks are left out and the given order inside each block is kept.
 */
export const groupPlayersByTeam = <T extends { match_team?: number | null }>(
  players: T[],
): TeamGroup<T>[] => {
  const teams = Array.from(new Set(players.map(p => p.match_team ?? null)))
    .filter((team): team is number => team !== null)
    .sort((a, b) => a - b);
  const groups: TeamGroup<T>[] = teams.map(team => ({
    key: `team-${team}`,
    label: `Team ${team}`,
    players: players.filter(p => (p.match_team ?? null) === team),
  }));
  const trainingOnly = players.filter(p => (p.match_team ?? null) === null);
  if (trainingOnly.length > 0) {
    groups.push({ key: 'training-only', label: 'Trainingsleden', players: trainingOnly });
  }
  return groups;
};

/** Which team filter the matches page should show for this match. */
export const matchTeamFilterValue = (match: MatchContext): string =>
  usesMatchTeams(match) ? String(match.team ?? 1) : 'own';

export const matchStatusOptions = (canPlay: boolean, canGuest = false) =>
  canPlay ? ["IN", "MAYBE", "OUT", "SUPPORTER"] as const : canGuest ? ["GUEST", "SUPPORTER"] as const : ["SUPPORTER"] as const;

export const countMatchStatuses = (
  players: Array<MatchPlayer & { id: number }>,
  statuses: Array<{ player_id: number; status: string }>,
  opponent: string | null | undefined,
  match: MatchContext = {},
) => {
  const eligible = players.filter(p => canPlayMatch(p, opponent, match));
  const eligibleIds = new Set(eligible.map(p => p.id));
  const playerIds = new Set(players.map(p => p.id));
  const inCount = statuses.filter(s => eligibleIds.has(s.player_id) && s.status === 'IN').length;
  const maybeCount = statuses.filter(s => eligibleIds.has(s.player_id) && s.status === 'MAYBE').length;
  const outCount = statuses.filter(s => eligibleIds.has(s.player_id) && s.status === 'OUT').length;
  const supporterCount = statuses.filter(s => playerIds.has(s.player_id) && s.status === 'SUPPORTER').length;
  const eligibleSupporters = statuses.filter(s => eligibleIds.has(s.player_id) && s.status === 'SUPPORTER').length;
  const guestCount = statuses.filter(s => playerIds.has(s.player_id) && s.status === 'GUEST').length;
  const eligibleGuests = statuses.filter(s => eligibleIds.has(s.player_id) && s.status === 'GUEST').length;
  return { inCount, maybeCount, outCount, supporterCount, guestCount,
    unknownCount: Math.max(0, eligible.length - inCount - maybeCount - outCount - eligibleSupporters - eligibleGuests) };
};

export const matchSeasonStatusCounts = (
  players: Array<MatchPlayer & { id: number }>,
  matches: Array<MatchContext & { id: number; opponent: string | null; status?: string }>,
  statuses: Array<{ match_id: number; player_id: number; status: string }>,
) => {
  const totals = { IN: 0, MAYBE: 0, OUT: 0, UNKNOWN: 0, GUEST: 0, SUPPORTER: 0 };
  for (const match of matches) {
    if (isMatchCancelled(match.status)) continue;
    const counts = countMatchStatuses(players, statuses.filter(s => s.match_id === match.id), match.opponent, match);
    totals.IN += counts.inCount;
    totals.MAYBE += counts.maybeCount;
    totals.OUT += counts.outCount;
    totals.UNKNOWN += counts.unknownCount;
    totals.GUEST += counts.guestCount;
    totals.SUPPORTER += counts.supporterCount;
  }
  return Object.entries(totals).map(([name, value]) => ({ name, value }));
};

export const matchPlayerAttendance = (
  players: Array<MatchPlayer & { id: number; name: string }>,
  matches: Array<MatchContext & { id: number; opponent: string | null; status?: string }>,
  statuses: Array<{ match_id: number; player_id: number; status: string }>,
) => players.map(player => {
  const eligibleMatches = matches.filter(m => !isMatchCancelled(m.status) && canPlayMatch(player, m.opponent, m));
  const ids = new Set(eligibleMatches.map(m => m.id));
  const attended = statuses.filter(s => s.player_id === player.id && ids.has(s.match_id) && s.status === 'IN').length;
  return { name: player.name, attended, total: ids.size, percentage: ids.size ? Math.round(attended / ids.size * 100) : 0 };
}).filter(p => p.total > 0).sort((a, b) => b.percentage - a.percentage);
