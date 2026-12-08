import { trainingTeamLabel } from '@/lib/matchHelpers';
import { cn } from '@/lib/utils';

/** Compact label next to a player's name: Team 1, Team 2 or Trainingslid. */
export const PlayerTeamLabel = ({ matchTeam, className }: { matchTeam?: number | null; className?: string }) => (
  <span
    className={cn(
      'shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground',
      className,
    )}
  >
    {trainingTeamLabel(matchTeam)}
  </span>
);
