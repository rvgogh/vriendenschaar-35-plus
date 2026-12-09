import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/** Alle spelers, met wat de statistieken nodig hebben om te bepalen wie mee mocht doen. */
export const useStatisticsPlayers = (enabled: boolean) => useQuery({
  queryKey: ['allPlayers'],
  queryFn: async () => {
    const { data, error } = await supabase.from('players').select('id, name, knvb_member, match_team').order('name');
    if (error) throw error;
    return data;
  },
  enabled,
});
