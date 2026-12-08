
import React, { useState } from 'react';
import { useUserRole } from '@/hooks/useUserRole';
import { Navigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Shield, Users, Settings, Home, Trophy, Calendar, Dumbbell, BarChart3, Bell, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageLoading } from '@/components/PageLoading';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useQuery } from '@tanstack/react-query';

const AdminPage = () => {
  const { role, loading } = useUserRole();
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [isUpdatingLocation, setIsUpdatingLocation] = useState(false);

  const { data: trainingLocation, refetch: refetchLocation } = useQuery({
    queryKey: ['trainingLocation'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('training_location')
        .select('*')
        .eq('id', 1)
        .maybeSingle();
      if (error) throw error;
      return data;
    }
  });

  const handleUpdateLocation = async () => {
    setIsUpdatingLocation(true);
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        });
      });

      const { latitude, longitude } = position.coords;
      
      const { error } = await supabase
        .from('training_location')
        .update({ 
          latitude, 
          longitude,
          updated_at: new Date().toISOString()
        })
        .eq('id', 1);

      if (error) throw error;

      await refetchLocation();
      toast({
        title: 'Locatie bijgewerkt',
        description: `Nieuwe coördinaten: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
      });
    } catch (error: any) {
      if (import.meta.env.DEV) console.error('Error updating location:', error);
      toast({
        title: 'Fout',
        description: error.message || 'Kon locatie niet bijwerken',
        variant: 'destructive',
      });
    } finally {
      setIsUpdatingLocation(false);
    }
  };

  const handleTestNotification = async () => {
    setIsSendingTest(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        toast({
          title: 'Niet ingelogd',
          description: 'Je moet ingelogd zijn om test notificaties te versturen',
          variant: 'destructive',
        });
        return;
      }

      const { data, error } = await supabase.functions.invoke('send-training-reminders', {
        headers: {
          Authorization: `Bearer ${session.access_token}`
        },
        body: {
          test: true
        }
      });

      if (error) throw error;

      toast({
        title: 'Test notificaties verstuurd',
        description: data.message || 'Notificaties zijn succesvol verstuurd naar alle geabonneerde gebruikers',
      });
    } catch (error) {
      if (import.meta.env.DEV) console.error('Error sending test notification:', error);
      toast({
        title: 'Fout',
        description: 'Er ging iets mis bij het versturen van de test notificaties',
        variant: 'destructive',
      });
    } finally {
      setIsSendingTest(false);
    }
  };

  if (loading) {
    return <PageLoading message="Laden..." />;
  }

  if (role !== 'superuser') {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="h-6 w-6 text-primary" />
            <h1 className="text-4xl font-bold text-primary">Admin Dashboard</h1>
          </div>
          <p className="text-muted-foreground">Superuser beheer paneel</p>
        </div>

        {/* Test Notifications Section */}
        <div className="mb-8">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-primary" />
                <CardTitle>Test Notificaties</CardTitle>
              </div>
              <CardDescription>
                Verstuur een test notificatie naar alle geabonneerde gebruikers
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={handleTestNotification} 
                disabled={isSendingTest}
                className="w-full sm:w-auto"
              >
                {isSendingTest ? 'Versturen...' : 'Test Notificatie Versturen'}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Training Location Section */}
        <div className="mb-8">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-primary" />
                <CardTitle>Training Locatie</CardTitle>
              </div>
              <CardDescription>
                Huidige locatie: {trainingLocation ? `${trainingLocation.name} (${trainingLocation.latitude.toFixed(6)}, ${trainingLocation.longitude.toFixed(6)})` : 'Laden...'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={handleUpdateLocation} 
                disabled={isUpdatingLocation}
                className="w-full sm:w-auto"
              >
                {isUpdatingLocation ? 'Locatie ophalen...' : 'Update naar mijn huidige locatie'}
              </Button>
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
};

export default AdminPage;
