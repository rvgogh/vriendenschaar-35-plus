import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Player, Match, Training, Event } from "@/types/database";
import { amsterdamDate } from "@/lib/datetime";

export const useMyPlayer = (userId: string | undefined) => {
  return useQuery({
    queryKey: ["myPlayer", userId],
    queryFn: async () => {
      if (!userId) throw new Error("No user ID provided");
      const { data, error } = await supabase.rpc("get_my_player");
      if (error) throw error;
      const player = (data || [])[0];
      if (!player) throw new Error("No player linked to this account");
      const { data: team, error: teamError } = await supabase.from('players').select('match_team').eq('id', player.id).single();
      if (teamError) throw teamError;
      return { ...player, match_team: team.match_team } as Player;
    },
    enabled: !!userId,
  });
};

export const useUpcomingMatches = () => {
  return useQuery({
    queryKey: ["upcomingMatches"],
    queryFn: async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const { data, error } = await supabase
        .from("matches")
        .select("*")
        .gte("match_date", today.toISOString())
        .order("match_date", { ascending: true });
      if (error) throw error;
      return data as Match[];
    },
  });
};

export const useUpcomingTrainings = () => {
  return useQuery({
    queryKey: ["upcomingTrainings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("trainings")
        .select("*")
        .gte("training_at", new Date().toISOString())
        .order("training_at", { ascending: true });
      if (error) throw error;
      return data as Training[];
    },
  });
};

export const useTodaysTrainings = () => {
  return useQuery({
    queryKey: ["todaysTrainings"],
    queryFn: async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      const { data, error } = await supabase
        .from("trainings")
        .select("*")
        .gte("training_at", today.toISOString())
        .lt("training_at", tomorrow.toISOString())
        .order("training_at", { ascending: true });
      if (error) throw error;
      return data as Training[];
    },
  });
};

export const useUpcomingEvents = () => {
  return useQuery({
    queryKey: ["upcomingEvents"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .gte("event_date", amsterdamDate())
        .order("event_date", { ascending: true });
      if (error) throw error;
      return data as Event[];
    },
  });
};
