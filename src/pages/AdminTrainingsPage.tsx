import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigate } from 'react-router-dom';
import { Ban, CalendarPlus, Pencil, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useUserRole } from '@/hooks/useUserRole';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/PageHeader';
import { PageLoading } from '@/components/PageLoading';
import { toast } from '@/components/ui/sonner';
import { amsterdamDate, amsterdamTime, amsterdamToIso, formatDateLong, weeklyDates } from '@/lib/datetime';
import { fetchPresentCounts } from '@/lib/trainingDb';
import type { Training } from '@/types';

const DEFAULT_TIME = '19:30';

type Form =
  | { kind: 'single'; id?: number; date: string; time: string }
  | { kind: 'series'; start: string; end: string; time: string };

/** Volgende woensdag (of vandaag als het woensdag is), in Nederlandse tijd. */
const nextWednesday = () => {
  const today = amsterdamDate();
  const [y, m, d] = today.split('-').map(Number);
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const add = (3 - day + 7) % 7;
  return new Date(Date.UTC(y, m - 1, d + add)).toISOString().slice(0, 10);
};

export default function AdminTrainingsPage() {
  const { isSuperuser, loading } = useUserRole();
  const queryClient = useQueryClient();
  const [seasonFilter, setSeasonFilter] = useState('upcoming');
  const [form, setForm] = useState<Form | null>(null);
  const [toDelete, setToDelete] = useState<Training | null>(null);
  const [saving, setSaving] = useState(false);

  const { data: seasons = [] } = useQuery({ queryKey: ['seasons'], enabled: isSuperuser, queryFn: async () => {
    const { data, error } = await supabase.from('seasons').select('*').order('start_date');
    if (error) throw error;
    return data ?? [];
  }});

  const { data: trainings = [], isLoading, error } = useQuery({ queryKey: ['managedTrainings', seasonFilter], enabled: isSuperuser, queryFn: async () => {
    let query = supabase.from('trainings').select('*').order('training_at');
    if (seasonFilter === 'upcoming') query = query.gte('training_at', amsterdamToIso(amsterdamDate(), '00:00'));
    else query = query.eq('season_id', Number(seasonFilter));
    const { data, error } = await query;
    if (error) throw error;
    return data ?? [];
  }});

  const { data: counts } = useQuery({
    queryKey: ['managedTrainingCounts', trainings.map(t => t.id).join(',')],
    enabled: isSuperuser && trainings.length > 0,
    queryFn: () => fetchPresentCounts(trainings.map(t => t.id)),
  });

  const seasonFor = (date: string) => seasons.find(s => s.start_date <= date && s.end_date >= date);

  const run = async (action: () => Promise<void>, success: string) => {
    if (saving) return;
    setSaving(true);
    try {
      await action();
      await queryClient.invalidateQueries();
      toast.success(success);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Er ging iets mis');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    if (form.kind === 'single') {
      const ok = await run(async () => {
        if (!seasonFor(form.date)) throw new Error('Voor deze datum is nog geen seizoen ingesteld.');
        const training_at = amsterdamToIso(form.date, form.time);
        const result = form.id
          ? await supabase.from('trainings').update({ training_at }).eq('id', form.id)
          : await supabase.from('trainings').insert({ training_at });
        if (result.error) throw result.error;
      }, form.id ? 'Training verplaatst' : 'Training toegevoegd');
      if (ok) setForm(null);
      return;
    }
    const dates = weeklyDates(form.start, form.end);
    const ok = await run(async () => {
      if (!dates.length) throw new Error('De einddatum ligt voor de startdatum.');
      const missing = dates.find(date => !seasonFor(date));
      if (missing) throw new Error(`Voor ${formatDateLong(missing)} is nog geen seizoen ingesteld.`);
      // Sla avonden over waarop al een training staat.
      const { data: existing, error } = await supabase.from('trainings').select('training_at')
        .gte('training_at', amsterdamToIso(dates[0], '00:00'))
        .lte('training_at', amsterdamToIso(dates[dates.length - 1], '23:59'));
      if (error) throw error;
      const taken = new Set((existing ?? []).map(t => amsterdamDate(new Date(t.training_at))));
      const rows = dates.filter(date => !taken.has(date)).map(date => ({ training_at: amsterdamToIso(date, form.time) }));
      if (!rows.length) throw new Error('Op al deze avonden staat al een training.');
      const result = await supabase.from('trainings').insert(rows);
      if (result.error) throw result.error;
    }, `Trainingen toegevoegd`);
    if (ok) setForm(null);
  };

  const toggleCancelled = (training: Training) => run(async () => {
    const result = await supabase.from('trainings').update({ cancelled: !training.cancelled }).eq('id', training.id);
    if (result.error) throw result.error;
  }, training.cancelled ? 'Training gaat weer door' : 'Training afgelast');

  const remove = async () => {
    if (!toDelete) return;
    const ok = await run(async () => {
      const result = await supabase.from('trainings').delete().eq('id', toDelete.id);
      if (result.error) throw result.error;
    }, 'Training verwijderd');
    if (ok) setToDelete(null);
  };

  if (loading) return <PageLoading message="Laden…" />;
  if (!isSuperuser) return <Navigate to="/" replace />;

  const seriesCount = form?.kind === 'series' ? weeklyDates(form.start, form.end).length : 0;

  return <div className="container mx-auto max-w-4xl px-4 py-8">
    <PageHeader title="Trainingen beheren" showBackButton />
    <div className="mb-6 flex flex-wrap items-center gap-3">
      <Select value={seasonFilter} onValueChange={setSeasonFilter}>
        <SelectTrigger className="w-full sm:w-64" aria-label="Seizoen"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="upcoming">Aankomende trainingen</SelectItem>
          {seasons.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
        </SelectContent>
      </Select>
      <Button onClick={() => setForm({ kind: 'single', date: nextWednesday(), time: DEFAULT_TIME })}><Plus className="mr-2 h-4 w-4" />Training</Button>
      <Button variant="outline" onClick={() => setForm({ kind: 'series', start: nextWednesday(), end: '', time: DEFAULT_TIME })}><CalendarPlus className="mr-2 h-4 w-4" />Reeks</Button>
    </div>

    {isLoading ? <PageLoading message="Trainingen laden…" />
      : error ? <p className="text-destructive">Trainingen konden niet worden geladen.</p>
      : trainings.length === 0 ? <p className="text-muted-foreground">Geen trainingen gevonden.</p>
      : <div className="space-y-3">{trainings.map(training => {
        const date = amsterdamDate(new Date(training.training_at));
        const time = amsterdamTime(new Date(training.training_at));
        const present = counts?.get(training.id);
        return <Card key={training.id} className={training.cancelled ? 'opacity-75' : undefined}>
          <CardContent className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-medium">
                <span className="inline-block first-letter:uppercase">{formatDateLong(training.training_at)}</span>
                {training.cancelled && <Badge variant="destructive" className="whitespace-nowrap">Afgelast</Badge>}
              </p>
              <p className="text-sm text-muted-foreground">
                {time} uur{present !== undefined && !training.cancelled ? ` · ${present} aangemeld` : ''}
              </p>
            </div>
              <Button size="icon" variant="ghost" className="shrink-0 text-destructive hover:text-destructive" disabled={saving} onClick={() => setToDelete(training)} aria-label="Training verwijderen" title="Verwijderen"><Trash2 className="h-4 w-4" /></Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={saving} onClick={() => setForm({ kind: 'single', id: training.id, date, time })}><Pencil className="mr-2 h-4 w-4" />Verplaatsen</Button>
              <Button size="sm" variant="outline" disabled={saving} onClick={() => toggleCancelled(training)}>
                {training.cancelled ? <><RotateCcw className="mr-2 h-4 w-4" />Gaat toch door</> : <><Ban className="mr-2 h-4 w-4" />Afgelasten</>}
              </Button>
            </div>
          </CardContent>
        </Card>;
      })}</div>}

    <Dialog open={!!form} onOpenChange={open => { if (!open && !saving) setForm(null); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{form?.kind === 'series' ? 'Reeks trainingen toevoegen' : form?.id ? 'Training verplaatsen' : 'Training toevoegen'}</DialogTitle>
          {form?.kind === 'series' && <DialogDescription>Elke week op dezelfde dag, van de startdatum tot en met de einddatum. Avonden waarop al een training staat worden overgeslagen.</DialogDescription>}
        </DialogHeader>
        {form && <form onSubmit={save} className="space-y-4">
          {form.kind === 'single' ? <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label htmlFor="training-date">Datum</Label><Input id="training-date" type="date" required value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
            <div className="space-y-2"><Label htmlFor="training-time">Tijd</Label><Input id="training-time" type="time" required value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} /></div>
          </div> : <>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label htmlFor="series-start">Eerste training</Label><Input id="series-start" type="date" required value={form.start} onChange={e => setForm({ ...form, start: e.target.value })} /></div>
              <div className="space-y-2"><Label htmlFor="series-end">Laatste datum</Label><Input id="series-end" type="date" required min={form.start} value={form.end} onChange={e => setForm({ ...form, end: e.target.value })} /></div>
            </div>
            <div className="space-y-2"><Label htmlFor="series-time">Tijd</Label><Input id="series-time" type="time" required value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} /></div>
            {form.end && <p className="text-sm text-muted-foreground">{seriesCount === 60 ? 'Maximaal 60 trainingen per keer.' : `${seriesCount} ${seriesCount === 1 ? 'training' : 'trainingen'}`}</p>}
          </>}
          {form.kind === 'single' && form.id && <p className="text-sm text-muted-foreground">Aanmeldingen en het trainingsplan blijven staan. Laat spelers even weten dat de training verplaatst is.</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={saving} onClick={() => setForm(null)}><X className="mr-2 h-4 w-4" />Annuleren</Button>
            <Button type="submit" disabled={saving}><Save className="mr-2 h-4 w-4" />{saving ? 'Opslaan…' : 'Opslaan'}</Button>
          </div>
        </form>}
      </DialogContent>
    </Dialog>

    <Dialog open={!!toDelete} onOpenChange={open => { if (!open && !saving) setToDelete(null); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Training verwijderen?</DialogTitle>
          <DialogDescription>
            {toDelete && <>De training van {formatDateLong(toDelete.training_at)} verdwijnt, samen met alle aanmeldingen en het trainingsplan. Wil je dat spelers zien dat de training niet doorgaat? Kies dan liever <strong>Afgelasten</strong>.</>}
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={saving} onClick={() => setToDelete(null)}>Annuleren</Button>
          <Button variant="destructive" disabled={saving} onClick={remove}><Trash2 className="mr-2 h-4 w-4" />Verwijderen</Button>
        </div>
      </DialogContent>
    </Dialog>
  </div>;
}
