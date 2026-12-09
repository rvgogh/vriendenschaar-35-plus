import { Link, useNavigate } from "react-router-dom";
import { Trophy } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AttendanceButtons } from "@/components/AttendanceButtons";
import MatchStatusBadge from "@/components/MatchStatusBadge";
import { useHomeMatches } from "@/hooks/home/useHomeMatches";
import { formatDate } from "@/lib/datetime";
import { canGuestMatch, canPlayMatch, isMatchCancelled, matchTeamFilterValue, matchTeamLabel, usesMatchTeams } from "@/lib/matchHelpers";
import type { Player, PlayerStatus } from "@/types";

export const HomeMatchesCard = ({ player: myPlayer }: { player: Player }) => {
  const navigate = useNavigate();
  const { matches, countsMap, teams, setStatus } = useHomeMatches(myPlayer);
  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="h-6 w-6 text-primary" />
            <CardTitle className="text-xl">Mijn Wedstrijden</CardTitle>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {matches.length > 0 ? (
          <div className="space-y-3">
            {matches.map((match) => {
              const matchCounts = countsMap?.get(match.id) || { inCount: 0, guestCount: 0, supporterCount: 0 };
              const inCount = matchCounts.inCount + matchCounts.guestCount;
              const needed = 7;
              const hasEnough = inCount >= needed;
              
              return (
                <div 
                  key={match.id} 
                  className="border rounded-lg p-3 bg-secondary/20 cursor-pointer hover:bg-secondary/30 transition-colors"
                  onClick={() => navigate(`/my-matches?team=${matchTeamFilterValue(match, teams)}`)}
                >
                  <div className="flex flex-wrap gap-2 items-center mb-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{match.opponent}</p>
                      <p className="text-xs font-medium text-primary">{matchTeamLabel(match.team)}{usesMatchTeams(match, teams) && myPlayer.match_team !== match.team ? ' · Gastaanmelding' : ''}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(match.match_date)}</p>
                      <p className="text-xs text-muted-foreground">{match.start_time?.slice(0, 5)} · 📍 {match.location || 'Locatie onbekend'}</p>
                      <MatchStatusBadge status={match.match_status} className="mt-1" />
                    </div>
                    <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                      <AttendanceButtons variant="match" currentStatus={match.status}
                        canPlay={canPlayMatch(myPlayer, match.opponent, match, teams)}
                        canGuest={canGuestMatch(myPlayer, match, teams)}
                        onStatusChange={status => setStatus(match.id, status as PlayerStatus)} />
                    </div>
                  </div>
                  <div className="mt-2 pt-2 border-t">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        {inCount} speler(s) beschikbaar
                        {matchCounts.guestCount > 0 && <span className="block text-primary">🙋 waarvan {matchCounts.guestCount} gastspeler(s)</span>}
                        {matchCounts.supporterCount > 0 && <span className="block text-primary">📣 {matchCounts.supporterCount} supporter(s)</span>}
                      </span>
                      {isMatchCancelled(match.match_status) ? (
                        <div className="text-xs font-medium text-destructive">
                          Wedstrijd afgelast
                        </div>
                      ) : hasEnough ? (
                        <div className="text-xs font-medium text-green-600 dark:text-green-400">
                          Wedstrijd gaat door!
                        </div>
                      ) : (
                        <div className="text-xs font-medium text-red-600 dark:text-red-400">
                          Nog {needed - inCount} speler(s) nodig
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            <div onClick={(e) => e.stopPropagation()}>
              <Button asChild className="w-full mt-3">
                <Link to="/my-matches">Alle Wedstrijden</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <CardDescription className="mb-4">Geen komende wedstrijden</CardDescription>
            <div onClick={(e) => e.stopPropagation()}>
              <Button asChild className="w-full">
                <Link to="/my-matches">Bekijk Wedstrijden</Link>
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
