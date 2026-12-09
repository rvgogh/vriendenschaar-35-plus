import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/sonner";
import { useMatchTeams } from "@/hooks/useMatchTeams";
import { fetchMatchStatusCounts, fetchMatchesWithPresence, updateMatchStatus } from "@/lib/homeDb";
import type { Player, PlayerStatus } from "@/types";

type MatchCounts = Awaited<ReturnType<typeof fetchMatchStatusCounts>>;

/** De komende vijf wedstrijden met mijn aanmelding en de tellingen per wedstrijd. */
export const useHomeMatches = (player: Player | undefined) => {
  const queryClient = useQueryClient();
  const teams = useMatchTeams();

  const { data: matches = [] } = useQuery({
    queryKey: ['matchesWithPresence', player?.id],
    queryFn: () => fetchMatchesWithPresence(player!.id),
    enabled: !!player,
  });

  const { data: countsMap } = useQuery({
    queryKey: ['matchStatusCountsMap', matches, teams],
    queryFn: async () => {
      const map = new Map<number, MatchCounts>();
      for (const match of matches) map.set(match.id, await fetchMatchStatusCounts(match, teams));
      return map;
    },
    enabled: matches.length > 0,
  });

  const mutation = useMutation({
    mutationFn: ({ matchId, status }: { matchId: number, status: PlayerStatus }) =>
      updateMatchStatus(player!.id, matchId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matchesWithPresence'] });
      queryClient.invalidateQueries({ queryKey: ['matchPlayers'] });
      queryClient.invalidateQueries({ queryKey: ['matchStatsAll'] });
      toast.success("Je aanwezigheid voor de wedstrijd is bijgewerkt.");
    },
    onError: () => {
      toast.error("Er is een fout opgetreden bij het bijwerken van je status.");
    },
  });

  return {
    matches,
    countsMap,
    teams,
    setStatus: (matchId: number, status: PlayerStatus) => mutation.mutate({ matchId, status }),
  };
};
