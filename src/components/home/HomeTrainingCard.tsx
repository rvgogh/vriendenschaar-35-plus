import { Link, useNavigate } from "react-router-dom";
import { Calendar, CheckCircle, ClipboardList, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import TrainingStatusIndicator from "@/components/TrainingStatusIndicator";
import { useHomeTraining } from "@/hooks/home/useHomeTraining";
import { cn } from "@/lib/utils";
import type { Player } from "@/types";

export const HomeTrainingCard = ({ player }: { player: Player }) => {
  const navigate = useNavigate();
  const { upcomingTraining, presence, counts, publishedPlan, setStatus } = useHomeTraining(player);
  return (
    <Card
      className="hover:shadow-lg transition-shadow cursor-pointer"
      onClick={() => navigate('/my-training')}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-6 w-6 text-primary" />
            <CardTitle className="text-xl">Mijn Trainingen</CardTitle>
          </div>
          {upcomingTraining && (
            presence && presence.status !== 'UNKNOWN' ? (
              <CheckCircle className="h-5 w-5 text-green-500" />
            ) : (
              <X className="h-5 w-5 text-red-500" />
            )
          )}
        </div>
      </CardHeader>
      <CardContent>
        {upcomingTraining ? (
          <div className="space-y-3">
            <div className="border rounded-lg p-3 bg-secondary/20">
              <div className="flex justify-between items-center mb-2">
                <div>
                  <p className="font-medium text-sm">Volgende Training</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(upcomingTraining.training_at).toLocaleDateString('nl-NL', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
                {upcomingTraining.cancelled ? (
                  <span className="rounded-full bg-destructive px-3 py-1 text-sm font-medium text-destructive-foreground">Afgelast</span>
                ) : (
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
                    onClick={() => setStatus(presence?.status === 'NO' ? 'UNKNOWN' : 'NO')}
                    className={cn("text-lg w-8 h-8 p-0", presence?.status === 'NO' && "ring-2 ring-destructive")}
                  >
                    ❌
                  </Button>
                </div>
                )}
              </div>
              <div className="mt-2 pt-2 border-t">
                {upcomingTraining.cancelled ? (
                  <p className="text-sm text-muted-foreground">Deze training gaat niet door.</p>
                ) : (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    {counts?.yesCount || 0} speler(s) aanwezig
                  </span>
                  <TrainingStatusIndicator yesCount={counts?.yesCount || 0} />
                </div>
                )}
              </div>
            </div>
            {publishedPlan && !upcomingTraining.cancelled && (
              <div onClick={(e) => e.stopPropagation()}>
                <Button asChild variant="outline" className="w-full">
                  <Link to={`/training/${upcomingTraining.id}`}>
                    <ClipboardList className="mr-2 h-4 w-4" />
                    Programma bekijken
                  </Link>
                </Button>
              </div>
            )}
            <div onClick={(e) => e.stopPropagation()}>
              <Button asChild className="w-full">
                <Link to="/my-training">Alle Trainingen</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <CardDescription className="mb-4">Geen komende trainingen</CardDescription>
            <div onClick={(e) => e.stopPropagation()}>
              <Button asChild className="w-full">
                <Link to="/my-training">Bekijk Trainingen</Link>
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
