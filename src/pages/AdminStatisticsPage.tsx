import { useState } from 'react';
import { useUserRole } from '@/hooks/useUserRole';
import { useAuth } from '@/hooks/useAuth';
import { Navigate } from 'react-router-dom';
import { PageLoading } from '@/components/PageLoading';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AttendanceTableCard } from '@/components/statistics/AttendanceTableCard';
import { StatusPieCard } from '@/components/statistics/StatusPieCard';
import { useSeasonFilter } from '@/hooks/statistics/useSeasonFilter';
import { useStatisticsPlayers } from '@/hooks/statistics/useStatisticsPlayers';
import { useMatchStatistics } from '@/hooks/statistics/useMatchStatistics';
import { useEventStatistics, useTrainingStatistics } from '@/hooks/statistics/useActivityStatistics';
import { useMatchTeams } from '@/hooks/useMatchTeams';
import { STATUS_COLORS, totalAttendanceRows } from '@/lib/statistics';

// Statistieken: per onderwerp een hook (src/hooks/statistics) en pure rekenregels in src/lib/statistics.ts.
const AdminStatisticsPage = () => {
  const { loading: roleLoading } = useUserRole();
  const { user } = useAuth();
  const [showAllSupporters, setShowAllSupporters] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState('all');
  const teams = useMatchTeams();

  const { seasons, isLoading: seasonsLoading, selectedSeasonId, setSelectedSeasonId } = useSeasonFilter(!!user);
  const { data: allPlayers = [], isLoading: playersLoading } = useStatisticsPlayers(!!user);
  const matchStats = useMatchStatistics(selectedSeasonId, selectedTeam, allPlayers, !!user);
  const trainingStats = useTrainingStatistics(selectedSeasonId, allPlayers, !!user);
  const eventStats = useEventStatistics(selectedSeasonId, allPlayers, !!user);

  if (roleLoading) {
    return <PageLoading message="Laden..." />;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (matchStats.isLoading || trainingStats.isLoading || eventStats.isLoading || playersLoading || seasonsLoading) {
    return <PageLoading message="Statistieken laden..." />;
  }

  // Regular attendance uses each player's eligible match evenings; guests are separate.
  const totalRows = totalAttendanceRows(allPlayers, {
    matches: matchStats.attendance,
    trainings: trainingStats.attendance,
    events: eventStats.attendance,
    supporters: matchStats.supporters,
    guests: matchStats.guests,
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 className="h-6 w-6 text-primary" />
            <h1 className="text-4xl font-bold text-primary">Aanwezigheid Statistieken</h1>
          </div>
          <p className="text-muted-foreground">Overzicht van speler aanwezigheid voor wedstrijden, trainingen en evenementen</p>
        </div>

        {/* Season Selector */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Filter op Seizoen</CardTitle>
            <CardDescription>Selecteer een seizoen om de statistieken te filteren</CardDescription>
          </CardHeader>
          <CardContent>
            <Select value={selectedSeasonId} onValueChange={setSelectedSeasonId}>
              <SelectTrigger className="w-full md:w-[300px] bg-background">
                <SelectValue placeholder="Selecteer een seizoen" />
              </SelectTrigger>
              <SelectContent className="bg-popover z-50">
                {seasons?.map((season) => (
                  <SelectItem key={season.id} value={season.id.toString()}>
                    {season.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="mt-4 space-y-2">
              <p className="text-sm font-medium">Wedstrijdteam</p>
              <Select value={selectedTeam} onValueChange={setSelectedTeam}>
                <SelectTrigger className="w-full md:w-[300px]" aria-label="Wedstrijdteam"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="all">Alle teams</SelectItem>{teams.map(t => <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>


        {/* Stacked Bar Chart - Total Attendance */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Totale Aanwezigheid per Speler</CardTitle>
            <CardDescription>Gecombineerde aanwezigheid voor wedstrijden, trainingen en evenementen (gesorteerd van hoog naar laag)</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={600}>
              <BarChart
                data={totalRows}
                layout="vertical"
                margin={{ left: 5, right: 20, top: 5, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" label={{ value: 'Aantal Aanwezigheden', position: 'insideBottom', offset: -5 }} />
                <YAxis type="category" dataKey="name" width={90} interval={0} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Wedstrijden" stackId="a" fill="hsl(221 83% 53%)" />
                <Bar dataKey="Trainingen" stackId="a" fill="hsl(142 71% 45%)" />
                <Bar dataKey="Evenementen" stackId="a" fill="hsl(280 65% 60%)" />
                <Bar dataKey="Gastspeler" stackId="a" fill={STATUS_COLORS.GUEST} />
                <Bar dataKey="Supporter" stackId="a" fill={STATUS_COLORS.SUPPORTER} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Player Attendance Tables */}
        <div className="grid gap-6 md:grid-cols-3 mb-8">
          <AttendanceTableCard title="Wedstrijd Aanwezigheid per Speler" rows={matchStats.attendance} />
          <AttendanceTableCard title="Training Aanwezigheid per Speler" rows={trainingStats.attendance} />
          <AttendanceTableCard title="Evenement Aanwezigheid per Speler" rows={eventStats.attendance} />
        </div>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Gastspelers en supporters bij wedstrijden</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lid</TableHead>
                  <TableHead className="text-right">Gastspeler</TableHead>
                  <TableHead className="text-right">Supporter %</TableHead>
                  <TableHead className="text-right">Supporter aantal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(showAllSupporters ? matchStats.supporters : matchStats.supporters.slice(0, 10)).map(player => (
                  <TableRow key={player.name}>
                    <TableCell className="font-medium">{player.name}</TableCell>
                    <TableCell className="text-right">{matchStats.guests.find(p => p.name === player.name)?.attended ?? 0}</TableCell>
                    <TableCell className="text-right">{player.percentage}%</TableCell>
                    <TableCell className="text-right">{player.attended}/{player.total}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {matchStats.supporters.length > 10 && (
              <div className="mt-4 text-center">
                <Button variant="outline" onClick={() => setShowAllSupporters(!showAllSupporters)}>
                  {showAllSupporters ? 'Toon minder' : 'Toon alle leden'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Status Distribution Charts */}
        <div className="grid gap-6 md:grid-cols-3 mb-8">
          <StatusPieCard title="Wedstrijd Status" data={matchStats.statusCounts} />
          <StatusPieCard title="Training Status" data={trainingStats.statusCounts} />
          <StatusPieCard title="Evenement Status" data={eventStats.statusCounts} />
        </div>
      </div>
    </div>
  );
};

export default AdminStatisticsPage;
