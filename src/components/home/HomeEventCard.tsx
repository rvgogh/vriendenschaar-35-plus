import { Link, useNavigate } from "react-router-dom";
import { CheckCircle, Users, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useHomeEvent } from "@/hooks/home/useHomeEvent";
import { cn } from "@/lib/utils";
import type { Player } from "@/types";

export const HomeEventCard = ({ player }: { player: Player }) => {
  const navigate = useNavigate();
  const { upcomingEvent, presence, counts, setStatus } = useHomeEvent(player);
  return (
    <Card 
      className="hover:shadow-lg transition-shadow cursor-pointer"
      onClick={() => navigate('/my-events')}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-6 w-6 text-primary" />
            <CardTitle className="text-xl">Mijn Evenementen</CardTitle>
          </div>
          {upcomingEvent && (
            presence && presence.status !== 'UNKNOWN' ? (
              <CheckCircle className="h-5 w-5 text-green-500" />
            ) : (
              <X className="h-5 w-5 text-red-500" />
            )
          )}
        </div>
      </CardHeader>
      <CardContent>
        {upcomingEvent ? (
          <div className="space-y-3">
            <div className="border rounded-lg p-3 bg-secondary/20">
              <div className="flex justify-between items-center mb-2">
                <div>
                  <p className="font-medium text-sm">{upcomingEvent.title}</p>
                  {upcomingEvent.subtitle && (
                    <p className="text-xs text-muted-foreground">{upcomingEvent.subtitle}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {upcomingEvent.event_date && new Date(upcomingEvent.event_date + 'T00:00:00').toLocaleDateString('nl-NL', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                    })}
                    {upcomingEvent.event_time && ` om ${upcomingEvent.event_time.slice(0, 5)}`}
                  </p>
                  {upcomingEvent.location && (
                    <p className="text-xs text-muted-foreground">📍 {upcomingEvent.location}</p>
                  )}
                </div>
                <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                  <Button 
                    variant='outline'
                    size="sm" 
                    onClick={() => setStatus(presence?.status === 'YES' ? 'UNKNOWN' : 'YES')}
                    className={cn("text-lg w-8 h-8 p-0", presence?.status === 'YES' && "ring-2 ring-primary")}
                  >
                    🍆
                  </Button>
                  <Button 
                    variant='outline'
                    size="sm" 
                    onClick={() => setStatus(presence?.status === 'MAYBE' ? 'UNKNOWN' : 'MAYBE')}
                    className={cn("text-lg w-8 h-8 p-0", presence?.status === 'MAYBE' && "ring-2 ring-yellow-400")}
                  >
                    ❓
                  </Button>
                  <Button 
                    variant='outline'
                    size="sm" 
                    onClick={() => setStatus(presence?.status === 'NO' ? 'UNKNOWN' : 'NO')}
                    className={cn("text-lg w-8 h-8 p-0", presence?.status === 'NO' && "ring-2 ring-destructive")}
                  >
                    ❌
                  </Button>
                </div>
              </div>
              <div className="mt-2 pt-2 border-t">
                <span className="text-sm text-muted-foreground">
                  {counts?.yesCount || 0} speler(s) aanwezig
                </span>
              </div>
            </div>
            <div onClick={(e) => e.stopPropagation()}>
              <Button asChild className="w-full">
                <Link to="/my-events">Alle Evenementen</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <CardDescription className="mb-4">Geen komende evenementen</CardDescription>
            <div onClick={(e) => e.stopPropagation()}>
              <Button asChild className="w-full">
                <Link to="/my-events">Bekijk Evenementen</Link>
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
