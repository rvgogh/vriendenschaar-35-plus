import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigate } from 'react-router-dom';
import { Plus, Pencil, Copy, Save, X, MapPin } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useUserRole } from '@/hooks/useUserRole';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/PageHeader';
import { PageLoading } from '@/components/PageLoading';
import MatchStatusBadge from '@/components/MatchStatusBadge';
import { toast } from '@/components/ui/sonner';
import { formatDateLong, formatTime } from '@/lib/datetime';
import { matchTeamLabel, usesMatchTeams } from '@/lib/matchHelpers';
import type { Match } from '@/types';

type Form = { id?: number; opponent: string; date: string; team: string; location: string; start: string; arrival: string; status: string };
const emptyForm = (): Form => ({ opponent: '', date: '', team: '1', location: '', start: '19:30', arrival: '18:30', status: 'planned' });
const formForMatch = (m: Match): Form => ({ id: m.id, opponent: m.opponent, date: m.match_date ? new Date(m.match_date).toLocaleDateString('en-CA', { timeZone: 'Europe/Amsterdam' }) : '', team: String(m.team), location: m.location ?? '', start: m.start_time?.slice(0, 5) ?? '', arrival: m.arrival_time?.slice(0, 5) ?? '', status: m.status });

export default function MatchManagementPage() {
  const { isSuperuser, loading } = useUserRole();
  const queryClient = useQueryClient();
  const [teamFilter, setTeamFilter] = useState('all');
  const [seasonFilter, setSeasonFilter] = useState('upcoming');
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const { data: seasons = [] } = useQuery({ queryKey: ['seasons'], enabled: isSuperuser, queryFn: async () => {
    const { data, error } = await supabase.from('seasons').select('*').order('start_date');
    if (error) throw error;
    return data ?? [];
  }});
  const { data: matches = [], isLoading, error } = useQuery({ queryKey: ['managedMatches', seasonFilter], enabled: isSuperuser, queryFn: async () => {
    let query = supabase.from('matches').select('*').order('match_date');
    if (seasonFilter === 'upcoming') query = query.gte('match_date', new Date().toISOString().split('T')[0]);
    else query = query.eq('season_id', Number(seasonFilter));
    const { data, error } = await query;
    if (error) throw error;
    return data ?? [];
  }});
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form || saving) return;
    setSaving(true);
    try {
      const season = seasons.find(s => s.start_date <= form.date && s.end_date >= form.date);
      if (!season) throw new Error('Voor deze datum is nog geen seizoen ingesteld.');
      const payload = { opponent: form.opponent.trim(), match_date: `${form.date}T00:00:00Z`, team: Number(form.team), location: form.location.trim() || null, start_time: form.start || null, arrival_time: form.arrival || null, status: form.status, season_id: season.id };
      const result = form.id ? await supabase.from('matches').update(payload).eq('id', form.id) : await supabase.from('matches').insert(payload);
      if (result.error) throw result.error;
      await queryClient.invalidateQueries();
      setForm(null);
      toast.success('Wedstrijdavond opgeslagen');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Kon wedstrijdavond niet opslaan'); }
    finally { setSaving(false); }
  };
  if (loading) return <PageLoading message="Laden…" />;
  if (!isSuperuser) return <Navigate to="/" replace />;
  const visible = matches.filter(m => teamFilter === 'all' || String(m.team) === teamFilter);
  return <div className="container mx-auto max-w-4xl px-4 py-8">
    <PageHeader title="Wedstrijdavonden beheren" showBackButton />
    <div className="mb-6 flex flex-wrap items-center gap-3">
      <Select value={seasonFilter} onValueChange={setSeasonFilter}><SelectTrigger className="w-full sm:w-64" aria-label="Seizoen"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="upcoming">Aankomende avonden</SelectItem>{seasons.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}</SelectContent></Select>
      <Select value={teamFilter} onValueChange={setTeamFilter}><SelectTrigger className="w-full sm:w-40" aria-label="Wedstrijdteam"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Beide teams</SelectItem><SelectItem value="1">Team 1</SelectItem><SelectItem value="2">Team 2</SelectItem></SelectContent></Select>
      <Button onClick={() => setForm(emptyForm())}><Plus className="mr-2 h-4 w-4" />Wedstrijdavond</Button>
    </div>
    {isLoading ? <PageLoading message="Wedstrijdavonden laden…" /> : error ? <p className="text-destructive">Wedstrijdavonden konden niet worden geladen.</p> : visible.length === 0 ? <p className="text-muted-foreground">Geen wedstrijdavonden gevonden.</p> : <div className="space-y-4">{visible.map(match => <Card key={match.id}>
      <CardHeader><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="mb-1 text-sm font-medium text-primary">{matchTeamLabel(match.team)}</p><CardTitle className="break-words">{match.opponent}</CardTitle></div><MatchStatusBadge status={match.status} /></div></CardHeader>
      <CardContent className="space-y-3"><p>{match.match_date ? formatDateLong(match.match_date) : 'Datum onbekend'}</p><p className="text-sm text-muted-foreground">Aanvang {formatTime(match.start_time ?? '')} · Aanwezig {formatTime(match.arrival_time ?? '')}</p><p className="flex items-center gap-2 text-sm"><MapPin className="h-4 w-4 shrink-0" />{match.location || 'Locatie nog onbekend'}</p><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setForm(formForMatch(match))}><Pencil className="mr-2 h-4 w-4" />Bewerken</Button>{usesMatchTeams(match) && <Button variant="outline" onClick={() => setForm({ ...formForMatch(match), id: undefined, team: match.team === 1 ? '2' : '1', location: '', status: 'planned' })}><Copy className="mr-2 h-4 w-4" />Avond voor team {match.team === 1 ? 2 : 1}</Button>}</div></CardContent>
    </Card>)}</div>}
    <Dialog open={!!form} onOpenChange={open => { if (!open && !saving) setForm(null); }}><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>{form?.id ? 'Wedstrijdavond bewerken' : 'Wedstrijdavond toevoegen'}</DialogTitle></DialogHeader>{form && <form onSubmit={save} className="space-y-4">
      <div className="space-y-2"><Label htmlFor="opponent">Tegenstander / avond</Label><Input id="opponent" required maxLength={200} value={form.opponent} onChange={e => setForm({ ...form, opponent: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-3"><div className="space-y-2"><Label htmlFor="match-date">Datum</Label><Input id="match-date" type="date" required min={form.team === '2' ? '2027-02-01' : undefined} value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div><div className="space-y-2"><Label htmlFor="match-team">Team</Label><Select value={form.team} onValueChange={team => setForm({ ...form, team })}><SelectTrigger id="match-team"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="1">Team 1</SelectItem><SelectItem value="2">Team 2</SelectItem></SelectContent></Select></div></div>
      <div className="space-y-2"><Label htmlFor="match-location">Locatie</Label><Input id="match-location" maxLength={300} value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-3"><div className="space-y-2"><Label htmlFor="match-start">Aanvang</Label><Input id="match-start" type="time" value={form.start} onChange={e => setForm({ ...form, start: e.target.value })} /></div><div className="space-y-2"><Label htmlFor="match-arrival">Aanwezig</Label><Input id="match-arrival" type="time" value={form.arrival} onChange={e => setForm({ ...form, arrival: e.target.value })} /></div></div>
      <div className="space-y-2"><Label htmlFor="match-status">Wedstrijdstatus</Label><Select value={form.status} onValueChange={status => setForm({ ...form, status })}><SelectTrigger id="match-status"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="planned">Gepland</SelectItem><SelectItem value="played">Gespeeld</SelectItem><SelectItem value="cancelled">Afgelast</SelectItem></SelectContent></Select></div>
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={saving} onClick={() => setForm(null)}><X className="mr-2 h-4 w-4" />Annuleren</Button><Button type="submit" disabled={saving}><Save className="mr-2 h-4 w-4" />{saving ? 'Opslaan…' : 'Opslaan'}</Button></div>
    </form>}</DialogContent></Dialog>
  </div>;
}