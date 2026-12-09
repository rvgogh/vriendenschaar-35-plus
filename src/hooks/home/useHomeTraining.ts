import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/sonner";
import { useUpcomingTrainings } from "@/hooks/useData";
import { fetchPlan } from "@/lib/trainingDb";
import { fetchTrainingPresence, fetchTrainingStatusCounts, updateTrainingStatus } from "@/lib/homeDb";
import type { Player, TrainingAttendanceStatus } from "@/types";

/** De eerstvolgende training: mijn aanmelding, het aantal aanwezigen en het gepubliceerde programma. */
export const useHomeTraining = (player: Player | undefined) => {
  const queryClient = useQueryClient();
  const { data: upcomingTrainings = [] } = useUpcomingTrainings();
  const upcomingTraining = upcomingTrainings[0];

  const { data: presence } = useQuery({
    queryKey: ['trainingPresence', player?.id, upcomingTraining?.id],
    queryFn: () => fetchTrainingPresence(player!.id, upcomingTraining!.id),
    enabled: !!player && !!upcomingTraining,
  });

  const { data: counts } = useQuery({
    queryKey: ['trainingStatusCounts', upcomingTraining?.id],
    queryFn: () => fetchTrainingStatusCounts(upcomingTraining!.id),
    enabled: !!upcomingTraining,
  });

  // Programma van de komende training: alleen zichtbaar als de trainer het gepubliceerd heeft.
  // Fouten (bijvoorbeeld als de tabellen nog niet bestaan) verbergen de knop zonder melding.
  const { data: publishedPlan } = useQuery({
    queryKey: ['publishedPlan', upcomingTraining?.id],
    queryFn: async () => {
      const plan = await fetchPlan(upcomingTraining!.id);
      return plan?.status === 'published' ? plan : null;
    },
    enabled: !!upcomingTraining,
    retry: false,
  });

  const mutation = useMutation({
    mutationFn: ({ status }: { status: TrainingAttendanceStatus }) =>
      updateTrainingStatus(player!.id, upcomingTraining!.id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trainingPresence'] });
      toast.success("Je aanwezigheid voor de training is bijgewerkt.");
    },
    onError: () => {
      toast.error("Er is een fout opgetreden bij het bijwerken van je status.");
    },
  });

  return {
    upcomingTraining,
    presence,
    counts,
    publishedPlan,
    setStatus: (status: TrainingAttendanceStatus) => mutation.mutate({ status }),
  };
};
