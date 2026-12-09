import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useMatchTeams } from '@/hooks/useMatchTeams';
import { matchPlayerAttendance, matchSeasonStatusCounts, type MatchPlayer } from '@/lib/matchHelpers';
import { calculatePlayerAttendance } from '@/lib/statistics';

type StatsPlayer = MatchPlayer & { id: number; name: string };

/** Gespeelde, niet afgelaste wedstrijden van het seizoen (en eventueel één team) met de aanmeldingen. */
export const useMatchStatistics = (seasonId: string, team: string, players: StatsPlayer[], enabled: boolean) => {
  const teams = useMatchTeams();
  const { data, isLoading } = useQuery({
    queryKey: ['matchStatsAll', seasonId, team],
    queryFn: async () => {
      let query = supabase.from('matches').select('id, opponent, team, match_date, status')
        .lt('match_date', new Date().toISOString()).neq('status', 'cancelled').order('match_date', { ascending: false });
      if (seasonId) query = query.eq('season_id', Number(seasonId));
      if (team !== 'all') query = query.eq('team', Number(team));
      const { data: matches, error } = await query;
      if (error) throw error;
      if (!matches?.length) return { matches: [], statuses: [] };
      const { data: statuses, error: statusError } = await supabase.from('player_statuses')
        .select('status, player_id, match_id, players!inner(name)').in('match_id', matches.map(m => m.id));
      if (statusError) throw statusError;
      return { matches, statuses: statuses || [] };
    },
    enabled: enabled && !!seasonId,
  });

  const matches = data?.matches || [];
  const statuses = data?.statuses || [];
  return {
    isLoading,
    statusCounts: matchSeasonStatusCounts(players, matches, statuses, teams),
    attendance: matchPlayerAttendance(players, matches, statuses, teams),
    supporters: calculatePlayerAttendance(statuses, players, matches.length, ['SUPPORTER']),
    guests: calculatePlayerAttendance(statuses, players, matches.length, ['GUEST']),
  };
};
