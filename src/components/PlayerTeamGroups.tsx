import type { ReactNode } from 'react';
import { groupPlayersByTeam, type TeamGroup } from '@/lib/matchHelpers';
import { cn } from '@/lib/utils';

type GroupedPlayer = { id: number; match_team?: number | null };

const Group = <T extends GroupedPlayer>({
  group,
  headerClassName,
  itemClassName,
  renderItem,
}: {
  group: TeamGroup<T>;
  headerClassName?: string;
  itemClassName?: string;
  renderItem: (player: T) => ReactNode;
}) => (
  <div className="min-w-0 space-y-1">
    <div
      className={cn(
        'text-[10px] font-semibold uppercase tracking-wide text-muted-foreground',
        headerClassName,
      )}
    >
      {group.label}
    </div>
    <div className="space-y-1">
      {group.players.map((player) => (
        <div key={player.id} className={itemClassName}>
          {renderItem(player)}
        </div>
      ))}
    </div>
  </div>
);

/**
 * Renders players in blocks per team. The match teams sit next to each other,
 * Team 1 on the left and Team 2 on the right, and the players who only train
 * get a block of their own underneath.
 */
export const PlayerTeamGroups = <T extends GroupedPlayer>({
  players,
  className,
  headerClassName,
  itemClassName,
  renderItem,
}: {
  players: T[];
  className?: string;
  headerClassName?: string;
  itemClassName?: string;
  renderItem: (player: T) => ReactNode;
}) => {
  const groups = groupPlayersByTeam(players);
  if (groups.length === 0) return null;

  const teams = groups.filter((group) => group.key !== 'training-only');
  const trainingOnly = groups.find((group) => group.key === 'training-only');

  return (
    <div className={cn('space-y-3', className)}>
      <div className="grid grid-cols-1 gap-x-3 gap-y-3 sm:grid-cols-2">
        {teams.map((group) => (
          <Group
            key={group.key}
            group={group}
            headerClassName={headerClassName}
            itemClassName={itemClassName}
            renderItem={renderItem}
          />
        ))}
      </div>
      {trainingOnly && (
        <Group
          group={trainingOnly}
          headerClassName={headerClassName}
          itemClassName={itemClassName}
          renderItem={renderItem}
        />
      )}
    </div>
  );
};
