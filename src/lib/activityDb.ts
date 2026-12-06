import { supabase } from '@/integrations/supabase/client';
import { playersForActivity, trainingAttendanceCounts } from './activityPlayers';

export async function fetchActivityPlayers(activityAt: string | null) {
  const { data, error } = await supabase.from('players')
    .select('id, name, knvb_member, match_team, archived_at').order('name');
  if (error) throw error;
  return playersForActivity(data ?? [], activityAt);
}

export async function fetchTrainingAttendance(trainingId: number) {
  const { data: training, error: trainingError } = await supabase.from('trainings')
    .select('training_at').eq('id', trainingId).single();
  if (trainingError) throw trainingError;
  const [players, result] = await Promise.all([
    fetchActivityPlayers(training.training_at),
    supabase.from('training_statuses').select('*').eq('training_id', trainingId),
  ]);
  if (result.error) throw result.error;
  const statuses = result.data ?? [];
  const statusById = new Map(statuses.map(status => [status.player_id, status]));
  return {
    players: players.map(player => ({ ...player, status: statusById.get(player.id)?.status ?? 'UNKNOWN' as const,
      verified_at: statusById.get(player.id)?.verified_at ?? null })),
    counts: trainingAttendanceCounts(players, statuses),
  };
}