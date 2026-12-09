import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DEFAULT_MATCH_TEAMS, type MatchTeam } from '@/lib/matchHelpers';

/** The match teams with their periods. Until they are loaded, the seeded defaults apply. */
export const useMatchTeams = (): MatchTeam[] => {
  const { data } = useQuery({
    queryKey: ['matchTeams'],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.from('match_teams').select('id, name, starts_on, ends_on').order('id');
      if (error) throw error;
      return data as MatchTeam[];
    },
  });
  return data && data.length > 0 ? data : DEFAULT_MATCH_TEAMS;
};
