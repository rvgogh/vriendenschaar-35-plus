import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { amsterdamDate } from '@/lib/datetime';
import { calculatePlayerAttendance, calculateStatusCounts } from '@/lib/statistics';

type StatsPlayer = { id: number; name: string };

const summarize = (statuses: Array<{ status: string; player_id: number }>, total: number, players: StatsPlayer[]) => ({
  statusCounts: calculateStatusCounts(statuses, total, players.length),
  attendance: calculatePlayerAttendance(statuses, players, total, ['YES']),
});

/** Gehouden, niet afgelaste trainingen van het seizoen met de aanmeldingen. */
export const useTrainingStatistics = (seasonId: string, players: StatsPlayer[], enabled: boolean) => {
  const { data, isLoading } = useQuery({
    queryKey: ['trainingStatsAll', seasonId],
    queryFn: async () => {
      let query = supabase.from('trainings').select('id').eq('cancelled', false)
        .lt('training_at', new Date().toISOString()).order('training_at', { ascending: false });
      if (seasonId) query = query.eq('season_id', Number(seasonId));
      const { data: trainings, error } = await query;
      if (error) throw error;
      if (!trainings?.length) return { trainings: [], statuses: [] };
      const { data: statuses, error: statusError } = await supabase.from('training_statuses')
        .select('status, player_id, training_id, players!inner(name)').in('training_id', trainings.map(t => t.id));
      if (statusError) throw statusError;
      return { trainings, statuses: statuses || [] };
    },
    enabled: enabled && !!seasonId,
  });
  return { isLoading, ...summarize(data?.statuses || [], data?.trainings.length || 0, players) };
};

/** Gehouden evenementen van het seizoen met de aanmeldingen. */
export const useEventStatistics = (seasonId: string, players: StatsPlayer[], enabled: boolean) => {
  const { data, isLoading } = useQuery({
    queryKey: ['eventStatsAll', seasonId],
    queryFn: async () => {
      let query = supabase.from('events').select('id')
        .lt('event_date', amsterdamDate()).order('event_date', { ascending: false });
      if (seasonId) query = query.eq('season_id', Number(seasonId));
      const { data: events, error } = await query;
      if (error) throw error;
      if (!events?.length) return { events: [], statuses: [] };
      const { data: statuses, error: statusError } = await supabase.from('event_statuses')
        .select('status, player_id, event_id, players!inner(name)').in('event_id', events.map(e => e.id));
      if (statusError) throw statusError;
      return { events, statuses: statuses || [] };
    },
    enabled: enabled && !!seasonId,
  });
  return { isLoading, ...summarize(data?.statuses || [], data?.events.length || 0, players) };
};
