import { supabase } from "@/integrations/supabase/client";
import type { EventAttendanceStatus, Match, PlayerStatus, TrainingAttendanceStatus } from "@/types";
import { countMatchStatuses, type MatchTeam } from "@/lib/matchHelpers";
import { fetchActivityPlayers, fetchTrainingAttendance } from "@/lib/activityDb";

// Aanmeldingen van de ingelogde speler en tellingen voor de kaarten op Home.

export const fetchMatchesWithPresence = async (playerId: number) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const { data: matches, error: matchesError } = await supabase
    .from('matches')
    .select('*')
    .gte('match_date', today.toISOString())
    .order('match_date', { ascending: true })
    .limit(5);

  if (matchesError) throw matchesError;
  
  if (!matches || matches.length === 0) return [];

  const matchIds = matches.map(m => m.id);
  
  const { data: statuses, error: statusesError } = await supabase
    .from('player_statuses')
    .select('match_id, status')
    .eq('player_id', playerId)
    .in('match_id', matchIds);

  if (statusesError) throw statusesError;

  return matches.map(match => ({
    ...match,
    // The match's own status (planned / played / cancelled); `status` below is the player's signup.
    match_status: match.status,
    status: statuses?.find(s => s.match_id === match.id)?.status || 'UNKNOWN'
  }));
};

export const updateMatchStatus = async (playerId: number, matchId: number, status: PlayerStatus) => {
  const { data: existingStatus } = await supabase
    .from('player_statuses')
    .select('*')
    .eq('player_id', playerId)
    .eq('match_id', matchId)
    .single();

  if (existingStatus) {
    const { error } = await supabase
      .from('player_statuses')
      .update({ status })
      .eq('player_id', playerId)
      .eq('match_id', matchId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('player_statuses')
      .insert({ player_id: playerId, match_id: matchId, status });
    if (error) throw error;
  }
};

export const updateTrainingStatus = async (playerId: number, trainingId: number, status: TrainingAttendanceStatus) => {
  const { data: existingStatus } = await supabase
    .from('training_statuses')
    .select('*')
    .eq('player_id', playerId)
    .eq('training_id', trainingId)
    .single();

  if (existingStatus) {
    const { error } = await supabase
      .from('training_statuses')
      .update({ status })
      .eq('player_id', playerId)
      .eq('training_id', trainingId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('training_statuses')
      .insert({ player_id: playerId, training_id: trainingId, status });
    if (error) throw error;
  }
};

export const fetchTrainingPresence = async (playerId: number, trainingId: number) => {
  const { data, error } = await supabase
    .from('training_statuses')
    .select('status')
    .eq('player_id', playerId)
    .eq('training_id', trainingId)
    .single();

  if (error && error.code !== 'PGRST116') return null;
  return data;
};

export const fetchEventPresence = async (playerId: number, eventId: number) => {
  const { data, error } = await supabase
    .from('event_statuses')
    .select('status')
    .eq('player_id', playerId)
    .eq('event_id', eventId)
    .single();

  if (error && error.code !== 'PGRST116') return null;
  return data;
};

export const updateEventStatus = async (playerId: number, eventId: number, status: EventAttendanceStatus) => {
  const { data: existingStatus } = await supabase
    .from('event_statuses')
    .select('*')
    .eq('player_id', playerId)
    .eq('event_id', eventId)
    .single();

  if (existingStatus) {
    const { error } = await supabase
      .from('event_statuses')
      .update({ status })
      .eq('player_id', playerId)
      .eq('event_id', eventId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('event_statuses')
      .insert({ player_id: playerId, event_id: eventId, status });
    if (error) throw error;
  }
};

export const fetchEventStatusCounts = async (eventId: number) => {
  const { data: statuses, error } = await supabase
    .from('event_statuses')
    .select('status')
    .eq('event_id', eventId);

  if (error) return { yesCount: 0 };
  const yesCount = (statuses || []).filter(s => s.status === 'YES').length;
  return { yesCount };
};

export const fetchTrainingStatusCounts = async (trainingId: number) => {
  return (await fetchTrainingAttendance(trainingId)).counts;
};

export const fetchMatchStatusCounts = async (match: Pick<Match, 'id' | 'opponent' | 'team' | 'match_date'>, teams?: MatchTeam[]) => {
  const [statuses, players] = await Promise.all([
    supabase.from('player_statuses').select('player_id, status').eq('match_id', match.id),
    fetchActivityPlayers(match.match_date),
  ]);
  if (statuses.error) throw statuses.error;
  return countMatchStatuses(players, statuses.data ?? [], match.opponent, match, teams);
};
