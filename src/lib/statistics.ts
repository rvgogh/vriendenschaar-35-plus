// Pure rekenregels voor de statistiekenpagina; de hooks in src/hooks/statistics halen de gegevens op.

/** Kleuren per aanmeldstatus in de grafieken. */
export const STATUS_COLORS = {
  GUEST: 'hsl(var(--guest))',
  SUPPORTER: 'hsl(var(--primary))',
  IN: 'hsl(142 71% 45%)',
  YES: 'hsl(142 71% 45%)',
  OUT: 'hsl(0 84% 60%)',
  NO: 'hsl(0 84% 60%)',
  MAYBE: 'hsl(45 93% 47%)',
  UNKNOWN: 'hsl(215 20% 65%)',
};

export type StatusRow = { status: string; player_id: number };
export type StatusCount = { name: string; value: number };
export type PlayerAttendance = { name: string; percentage: number; attended: number; total: number };

/** Aantal per status, plus UNKNOWN: alle mogelijke reacties (activiteiten × spelers) min de gegeven reacties. */
export const calculateStatusCounts = (rows: StatusRow[], totalActivities: number, totalPlayers: number): StatusCount[] => {
  const counts: Record<string, number> = {};
  rows.forEach(row => { counts[row.status] = (counts[row.status] || 0) + 1; });
  const totalResponses = Object.values(counts).reduce((sum, count) => sum + count, 0);
  counts.UNKNOWN = totalActivities * totalPlayers - totalResponses;
  return Object.entries(counts).map(([name, value]) => ({ name, value }));
};

/** Per speler: hoe vaak een van de positieve statussen is gegeven, van het totaal aantal activiteiten. Hoog naar laag. */
export const calculatePlayerAttendance = (
  rows: StatusRow[],
  players: Array<{ id: number; name: string }>,
  totalActivities: number,
  positiveStatuses: string[],
): PlayerAttendance[] => {
  const byPlayer = new Map(players.map(p => [p.id, { name: p.name, total: totalActivities, attended: 0 }]));
  rows.forEach(row => {
    const entry = byPlayer.get(row.player_id);
    if (entry && positiveStatuses.includes(row.status)) entry.attended += 1;
  });
  return [...byPlayer.values()]
    .map(p => ({ ...p, percentage: p.total > 0 ? Math.round((p.attended / p.total) * 100) : 0 }))
    .sort((a, b) => b.percentage - a.percentage);
};

/** Eén rij per speler voor de gestapelde grafiek: wedstrijden, trainingen, evenementen, gastspeler en supporter. */
export const totalAttendanceRows = (
  players: Array<{ name: string }>,
  parts: { matches: PlayerAttendance[]; trainings: PlayerAttendance[]; events: PlayerAttendance[]; supporters: PlayerAttendance[]; guests: PlayerAttendance[] },
) => players.map(player => {
  const attended = (list: PlayerAttendance[]) => list.find(p => p.name === player.name)?.attended || 0;
  const row = {
    name: player.name,
    Wedstrijden: attended(parts.matches),
    Trainingen: attended(parts.trainings),
    Evenementen: attended(parts.events),
    Supporter: attended(parts.supporters),
    Gastspeler: attended(parts.guests),
  };
  return { ...row, total: row.Wedstrijden + row.Trainingen + row.Evenementen + row.Gastspeler + row.Supporter };
}).sort((a, b) => b.total - a.total);
