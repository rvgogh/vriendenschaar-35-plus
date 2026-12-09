import { useNavigate } from "react-router-dom";
import { Beer } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useMyNextBarDuty } from "@/hooks/home/useMyNextBarDuty";
import type { Player } from "@/types";

/** Altijd zichtbaar: de eerstvolgende bardienst, of dat er geen gepland is. */
export const HomeBarDutyCard = ({ player }: { player: Player }) => {
  const navigate = useNavigate();
  const { data: duty } = useMyNextBarDuty(player);
  return (
    <Card
      className="mb-6 hover:shadow-lg transition-shadow cursor-pointer"
      onClick={() => navigate('/bardiensten')}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Beer className="h-6 w-6 text-primary" />
          <CardTitle className="text-xl">Bardienst</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        {duty ? (
          <>
            <p className="font-medium">
              {new Date(`${duty.duty_date}T12:00:00`).toLocaleDateString('nl-NL', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </p>
            <p className="text-sm text-muted-foreground">
              Na de training · samen met {duty.partnerName}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Je hebt geen aankomende bardienst. Bekijk de volledige indeling van dit seizoen.
          </p>
        )}
      </CardContent>
    </Card>
  );
};
