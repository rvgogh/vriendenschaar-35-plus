import { useNavigate } from "react-router-dom";
import { BarChart3 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const HomeStatisticsCard = () => {
  const navigate = useNavigate();
  return (
    <Card 
      className="hover:shadow-lg transition-shadow cursor-pointer"
      onClick={() => navigate('/admin/statistics')}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-primary" />
          <CardTitle className="text-xl">Seizoensstatistieken</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <CardDescription className="mb-4">
          Bekijk de statistieken van Najaars competitie '25
        </CardDescription>
        <Button className="w-full">
          Bekijk Statistieken
        </Button>
      </CardContent>
    </Card>
  );
};
