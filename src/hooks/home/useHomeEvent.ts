import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/sonner";
import { useUpcomingEvents } from "@/hooks/useData";
import { fetchEventPresence, fetchEventStatusCounts, updateEventStatus } from "@/lib/homeDb";
import type { EventAttendanceStatus, Player } from "@/types";

/** Het eerstvolgende evenement: mijn aanmelding en het aantal aanwezigen. */
export const useHomeEvent = (player: Player | undefined) => {
  const queryClient = useQueryClient();
  const { data: upcomingEvents = [] } = useUpcomingEvents();
  const upcomingEvent = upcomingEvents[0];

  const { data: presence } = useQuery({
    queryKey: ['eventPresence', player?.id, upcomingEvent?.id],
    queryFn: () => fetchEventPresence(player!.id, upcomingEvent!.id),
    enabled: !!player && !!upcomingEvent,
  });

  const { data: counts } = useQuery({
    queryKey: ['eventStatusCounts', upcomingEvent?.id],
    queryFn: () => fetchEventStatusCounts(upcomingEvent!.id),
    enabled: !!upcomingEvent,
  });

  const mutation = useMutation({
    mutationFn: ({ status }: { status: EventAttendanceStatus }) =>
      updateEventStatus(player!.id, upcomingEvent!.id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['eventPresence'] });
      queryClient.invalidateQueries({ queryKey: ['eventStatusCounts'] });
      toast.success("Je aanwezigheid voor het evenement is bijgewerkt.");
    },
    onError: () => {
      toast.error("Er is een fout opgetreden bij het bijwerken van je status.");
    },
  });

  return {
    upcomingEvent,
    presence,
    counts,
    setStatus: (status: EventAttendanceStatus) => mutation.mutate({ status }),
  };
};
