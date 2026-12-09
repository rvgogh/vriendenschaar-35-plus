
import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/sonner';
import { User, Settings } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { fetchTrainerRoles, setTrainer } from '@/lib/trainingDb';
import { matchTeamLabel } from '@/lib/matchHelpers';

interface Player {
  id: number;
  name: string;
  user_id: string | null;
  user_email?: string;
  knvb_member: boolean;
  match_team: number | null;
  archived_at: string | null;
}

interface UserProfile {
  id: string;
  email: string;
  display_name: string;
}

const PlayerManagement = () => {
  const queryClient = useQueryClient();
  const [savingTeam, setSavingTeam] = useState<number | null>(null);
  const [blockingPlayer, setBlockingPlayer] = useState<number | null>(null);
  const [blockedPlayers, setBlockedPlayers] = useState<number[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [availableUsers, setAvailableUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const { data: roles } = useQuery({ queryKey: ['trainerRoles'], queryFn: fetchTrainerRoles });
  const trainerMutation = useMutation({
    mutationFn: ({ playerId, enabled }: { playerId: number; enabled: boolean }) => setTrainer(playerId, enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trainerRoles'] });
      toast.success('Trainersrol opgeslagen');
    },
    onError: (e: Error) => toast.error(e.message || 'Trainersrol opslaan is niet gelukt'),
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch all players including their linked account (superuser only)
      const { data: playersData, error: playersError } = await supabase
        .rpc('admin_list_players');

      if (playersError) throw playersError;
      const { data: teams, error: teamsError } = await supabase.from('players').select('id, match_team, archived_at');
      if (teamsError) throw teamsError;

      // Fetch all available users from profiles
      const { data: usersData, error: usersError } = await supabase
        .from('profiles')
        .select('id, email, display_name')
        .order('display_name');

      if (usersError) throw usersError;

      // Get linked user emails for players
      const playersWithEmails = await Promise.all(
        (playersData || []).map(async (player) => {
          if (player.user_id) {
            const linkedUser = usersData?.find(user => user.id === player.user_id);
            return {
              ...player,
              user_email: linkedUser?.email || 'Email niet beschikbaar'
            };
          }
          return player;
        })
      );
      
      setPlayers(playersWithEmails.map(p => ({ ...p, match_team: teams?.find(t => t.id === p.id)?.match_team ?? null,
        archived_at: teams?.find(t => t.id === p.id)?.archived_at ?? null })));
      setAvailableUsers(usersData || []);
    } catch (error) {
      if (import.meta.env.DEV) console.error('Error fetching data:', error);
      toast.error('Kon data niet laden');
    } finally {
      setLoading(false);
    }
  };

  const updatePlayerUserLink = async (playerId: number, userId: string | null) => {
    try {
      const { error } = await supabase
        .from('players')
        .update({ user_id: userId })
        .eq('id', playerId);

      if (error) throw error;

      toast.success('Speler koppeling succesvol bijgewerkt');
      fetchData(); // Refresh data
    } catch (error) {
      if (import.meta.env.DEV) console.error('Error updating player link:', error);
      toast.error('Kon speler koppeling niet bijwerken');
    }
  };

  const unlinkPlayer = async (playerId: number) => {
    await updatePlayerUserLink(playerId, null);
  };

  const updateTeam = async (playerId: number, value: string) => {
    setSavingTeam(playerId);
    try {
      const match_team = value === 'training' ? null : Number(value);
      const { error } = await supabase.from('players').update({ match_team }).eq('id', playerId);
      if (error) throw error;
      setPlayers(previous => previous.map(p => p.id === playerId ? { ...p, match_team } : p));
      await queryClient.invalidateQueries();
      toast.success('Wedstrijdteam bijgewerkt');
    } catch {
      toast.error('Kon wedstrijdteam niet bijwerken');
    } finally { setSavingTeam(null); }
  };

  const linkPlayerToUser = async (playerId: number, userId: string) => {
    await updatePlayerUserLink(playerId, userId);
  };

  const blockLogin = async (playerId: number) => {
    setBlockingPlayer(playerId);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Log opnieuw in');
      const { data, error } = await supabase.functions.invoke('block-archived-player', {
        body: { player_id: playerId, access_token: session.access_token },
      });
      if (error || data?.blocked !== true) throw new Error(data?.error || 'Inlog blokkeren is niet gelukt');
      setBlockedPlayers(previous => [...previous, playerId]);
      toast.success('Inlog geblokkeerd');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Inlog blokkeren is niet gelukt');
    } finally { setBlockingPlayer(null); }
  };

  const getAvailableUsersForPlayer = (playerId: number) => {
    // Show only users that are not already linked to other players
    const linkedUserIds = players
      .filter(p => p.id !== playerId && p.user_id)
      .map(p => p.user_id);
    
    return availableUsers.filter(user => !linkedUserIds.includes(user.id));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Laden...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Settings className="h-6 w-6" />
        <h2 className="text-2xl font-bold">Speler Beheer</h2>
      </div>

      <Input type="search" placeholder="Zoek een speler" aria-label="Zoek een speler" value={search} onChange={e => setSearch(e.target.value)} />

      <div className="grid gap-4">
        {players.filter((player) => player.name.toLowerCase().includes(search.trim().toLowerCase())).map((player) => (
          <Card key={player.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  <CardTitle className="text-lg">{player.name}</CardTitle>
                  {player.archived_at && <Badge variant="secondary">Gearchiveerd</Badge>}
                </div>
                <div className="flex items-center gap-2">
                  {player.knvb_member ? (
                    <Badge variant="default" className="bg-green-600 hover:bg-green-700">KNVB Lid</Badge>
                  ) : (
                    <Badge variant="outline">Geen KNVB Lid</Badge>
                  )}
                  {player.user_id ? (
                    <Badge variant="default">Gekoppeld</Badge>
                  ) : (
                    <Badge variant="secondary">Niet gekoppeld</Badge>
                  )}
                </div>
              </div>
              <CardDescription>
                <div className="space-y-1">
                  <div>
                    {player.user_id 
                      ? `Account gekoppeld: ${player.user_email || 'Email niet beschikbaar'}`
                      : 'Geen account gekoppeld'
                    }
                  </div>
                  <div className="text-sm">
                    <span className="font-medium">Wedstrijdteam vanaf februari 2027:</span> {matchTeamLabel(player.match_team)}
                  </div>
                </div>
              </CardDescription>
            </CardHeader>
            <CardContent>
              {player.archived_at ? (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">Historische statistieken blijven bewaard. Deze speler staat niet meer bij toekomstige wedstrijden en trainingen.</p>
                  {player.user_id && <Button variant="outline" disabled={blockingPlayer === player.id || blockedPlayers.includes(player.id)} onClick={() => blockLogin(player.id)}>
                    {blockedPlayers.includes(player.id) ? 'Inlog geblokkeerd' : blockingPlayer === player.id ? 'Blokkeren…' : 'Inlog blokkeren'}
                  </Button>}
                </div>
              ) : (
              <div className="space-y-3">
                <div className="space-y-2">
                  <label htmlFor={`match-team-${player.id}`} className="text-sm font-medium">Wedstrijdteam</label>
                  <Select value={player.match_team?.toString() ?? 'training'} disabled={savingTeam === player.id} onValueChange={value => updateTeam(player.id, value)}>
                    <SelectTrigger id={`match-team-${player.id}`}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="training">Alleen trainen</SelectItem>
                      <SelectItem value="1">Team 1</SelectItem>
                      <SelectItem value="2">Team 2</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {!player.user_id && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Koppel aan gebruiker:</label>
                    <Select onValueChange={(userId) => linkPlayerToUser(player.id, userId)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecteer een gebruiker..." />
                      </SelectTrigger>
                      <SelectContent>
                        {getAvailableUsersForPlayer(player.id).map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.display_name} ({user.email})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                
                {player.user_id && (
                  roles?.get(player.id) === 'superuser'
                    ? <p className="text-sm text-muted-foreground">Beheerder (mag ook trainingen plannen)</p>
                    : (
                      <div className="flex items-center gap-2">
                        <Switch id={`trainer-${player.id}`} checked={roles?.get(player.id) === 'trainer'} disabled={trainerMutation.isPending}
                          onCheckedChange={(enabled) => trainerMutation.mutate({ playerId: player.id, enabled })} />
                        <Label htmlFor={`trainer-${player.id}`}>Trainer: mag trainingen plannen en teams maken</Label>
                      </div>
                    )
                )}

                <div className="flex gap-2">
                  {player.user_id && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => unlinkPlayer(player.id)}
                    >
                      Ontkoppel Account
                    </Button>
                  )}
                </div>
              </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default PlayerManagement;
