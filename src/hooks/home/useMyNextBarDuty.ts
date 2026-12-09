import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { amsterdamDate } from "@/lib/datetime";
import type { Player } from "@/types";

/** Mijn eerstvolgende bardienst en met wie ik die draai. */
export const useMyNextBarDuty = (player: Player | undefined) => useQuery({
  queryKey: ['myNextBarDuty', player?.id],
  queryFn: async () => {
    const { data, error } = await supabase
      .from('bar_duties')
      .select('*')
      .gte('duty_date', amsterdamDate())
      .or(`player_one_id.eq.${player!.id},player_two_id.eq.${player!.id}`)
      .order('duty_date', { ascending: true })
      .limit(1);
    if (error) throw error;
    const duty = data?.[0];
    if (!duty) return null;
    const partnerId = duty.player_one_id === player!.id ? duty.player_two_id : duty.player_one_id;
    const { data: partner } = await supabase.from('players').select('name').eq('id', partnerId).single();
    return { ...duty, partnerName: partner?.name ?? 'Onbekende speler' };
  },
  enabled: !!player,
});
