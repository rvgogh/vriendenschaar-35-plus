import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Season } from '@/types/database';

/** Alle seizoenen en het gekozen seizoen; standaard het lopende seizoen, anders het laatste. */
export const useSeasonFilter = (enabled: boolean) => {
  const [selectedSeasonId, setSelectedSeasonId] = useState('');
  const { data: seasons, isLoading } = useQuery({
    queryKey: ['seasons'],
    queryFn: async () => {
      const { data, error } = await supabase.from('seasons').select('*').order('start_date', { ascending: true });
      if (error) throw error;
      return data as Season[];
    },
    enabled,
  });

  useEffect(() => {
    if (!seasons?.length || selectedSeasonId) return;
    const today = new Date();
    const current = seasons.find(s => today >= new Date(s.start_date) && today <= new Date(s.end_date));
    setSelectedSeasonId((current ?? seasons[seasons.length - 1]).id.toString());
  }, [seasons, selectedSeasonId]);

  return { seasons, isLoading, selectedSeasonId, setSelectedSeasonId };
};
