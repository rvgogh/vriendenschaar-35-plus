import { useAuth } from "@/hooks/useAuth";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/sonner";
import { useMyPlayer, useTodaysTrainings } from "@/hooks/useData";
import { useGpsVerificationForMultipleTrainings } from "@/hooks/useGpsVerification";
import GpsVerificationButton from "@/components/GpsVerificationButton";
import { NotificationPrompt } from "@/components/NotificationPrompt";
import { useUserRole } from "@/hooks/useUserRole";
import { HomeTrainingCard } from "@/components/home/HomeTrainingCard";
import { HomeMatchesCard } from "@/components/home/HomeMatchesCard";
import { HomeEventCard } from "@/components/home/HomeEventCard";
import { HomeStatisticsCard } from "@/components/home/HomeStatisticsCard";
import { HomeBarDutyCard } from "@/components/home/HomeBarDutyCard";

// Home: per onderwerp een kaart met een eigen hook (src/hooks/home), zodat ophalen, rekenen en tonen gescheiden blijven.
const Index = () => {
  const { user } = useAuth();
  const { isSuperuser } = useUserRole();
  const { data: myPlayer } = useMyPlayer(user?.id);
  const { data: todaysTrainings = [] } = useTodaysTrainings();

  // GPS verification for today's trainings - use todaysTrainings which includes trainings after their start time
  const todaysTraining = todaysTrainings.find((t) => !t.cancelled);
  const trainingIdsToVerify = todaysTraining ? [todaysTraining.id] : [];
  
  // Check if GPS button should be visible (training day between 19:00 and 23:00, or always for superusers)
  const now = new Date();
  const currentHour = now.getHours();
  const isWithinTimeWindow = currentHour >= 19 && currentHour < 23;
  const showGpsButton = todaysTraining && (isWithinTimeWindow || isSuperuser);
  
  useGpsVerificationForMultipleTrainings(
    trainingIdsToVerify,
    myPlayer?.id ?? null,
    !!myPlayer,
    () => toast.success("Aanwezigheid automatisch geregistreerd via GPS! 📍")
  );

  if (!user) {
    return null; // This will be handled by ProtectedRoute
  }

  if (!myPlayer) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5 flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardHeader>
            <CardTitle>Account niet gekoppeld</CardTitle>
            <CardDescription>
              Je account is nog niet gekoppeld aan een speler. Neem contact op met de beheerder.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-primary mb-2">Welkom {myPlayer.name}</h1>
          <p className="text-muted-foreground">Bekijk je aanwezigheid voor komende activiteiten</p>
        </div>

        <NotificationPrompt />

        {/* GPS Verification Button - visible on training days 19:00-23:00 */}
        {showGpsButton && myPlayer && todaysTraining && (
          <div className="mb-6">
            <GpsVerificationButton 
              trainingId={todaysTraining.id} 
              playerId={myPlayer.id} 
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <HomeTrainingCard player={myPlayer} />
          <HomeMatchesCard player={myPlayer} />
          <HomeEventCard player={myPlayer} />
          <HomeStatisticsCard />
          <HomeBarDutyCard player={myPlayer} />
        </div>
      </div>
    </div>
  );
};

export default Index;
