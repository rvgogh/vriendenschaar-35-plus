import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigate } from 'react-router-dom';
import { MapPin, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useUserRole } from '@/hooks/useUserRole';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/PageHeader';
import { PageLoading } from '@/components/PageLoading';
import { toast } from '@/components/ui/sonner';
import { amsterdamDate, formatDateLong, formatTime } from '@/lib/datetime';
import type { Event } from '@/types';

type Form = { id?: number; title: string; subtitle: string; date: string; time: string; location: string; description: string };
const emptyForm = (): Form => ({ title: '', subtitle: '', date: '', time: '', location: '', description: '' });
const formForEvent = (e: Event): Form => ({ id: e.id, title: e.title, subtitle: e.subtitle ?? '', date: e.event_date ?? '', time: e.event_time?.slice(0, 5) ?? '', location: e.location ?? '', description: e.description ?? '' });

export default function AdminEventsPage() {
  const { isSuperuser, loading } = useUserRole();
  const queryClient = useQueryClient();
  const [seasonFilter, setSeasonFilter] = useState('upcoming');
  const [form, setForm] = useState<Form | null>(null);
  const [toDelete, setToDelete] = useState<Event | null>(null);
  const [saving, setSaving] = useState(false);

  const { data: seasons = [] } = useQuery({ queryKey: ['seasons'], enabled: isSuperuser, queryFn: async () => {
    const { data, error } = await supabase.from('seasons').select('*').order('start_date');
    if (error) throw error;
    return data ?? [];
  }});

  const { data: events = [], isLoading, error } = useQuery({ queryKey: ['managedEvents', seasonFilter], enabled: isSuperuser, queryFn: async () => {
    let query = supabase.from('events').select('*').order('event_date');
    if (seasonFilter === 'upcoming') query = query.gte('event_date', amsterdamDate());
    else query = query.eq('season_id', Number(seasonFilter));
    const { data, error } = await query;
    if (error) throw error;
    return data ?? [];
  }});

  const run = async (action: () => Promise<void>, success: string) => {
    if (saving) return false;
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
    const ok = await run(async () => {
      if (!seasons.some(s => s.start_date <= form.date && s.end_date >= form.date)) throw new Error('Voor deze datum is nog geen seizoen ingesteld.');
      const payload = {
        title: form.title.trim(), subtitle: form.subtitle.trim() || null, event_date: form.date,
        event_time: form.time || null, location: form.location.trim() || null, description: form.description.trim() || null,
      };
      const result = form.id ? await supabase.from('events').update(payload).eq('id', form.id) : await supabase.from('events').insert(payload);
      if (result.error) throw result.error;
    }, 'Evenement opgeslagen');
    if (ok) setForm(null);
  };

  const remove = async () => {
    if (!toDelete) return;
    const ok = await run(async () => {
      const result = await supabase.from('events').delete().eq('id', toDelete.id);
      if (result.error) throw result.error;
    }, 'Evenement verwijderd');
    if (ok) setToDelete(null);
  };

  if (loading) return <PageLoading message="Laden…" />;
  if (!isSuperuser) return <Navigate to="/" replace />;

  return <div className="container mx-auto max-w-4xl px-4 py-8">
    <PageHeader title="Evenementen beheren" showBackButton />
    <div className="mb-6 flex flex-wrap items-center gap-3">
      <Select value={seasonFilter} onValueChange={setSeasonFilter}>
        <SelectTrigger className="w-full sm:w-64" aria-label="Seizoen"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="upcoming">Aankomende evenementen</SelectItem>
          {seasons.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
        </SelectContent>
      </Select>
      <Button onClick={() => setForm(emptyForm())}><Plus className="mr-2 h-4 w-4" />Evenement</Button>
    </div>

    {isLoading ? <PageLoading message="Evenementen laden…" />
      : error ? <p className="text-destructive">Evenementen konden niet worden geladen.</p>
      : events.length === 0 ? <p className="text-muted-foreground">Geen evenementen gevonden.</p>
      : <div className="space-y-4">{events.map(ev => <Card key={ev.id}>
        <CardHeader className="pb-3">
          <CardTitle className="break-words">{ev.title}</CardTitle>
          {ev.subtitle && <p className="text-sm text-muted-foreground">{ev.subtitle}</p>}
        </CardHeader>
        <CardContent className="space-y-3">
          <p>{ev.event_date ? <span className="inline-block first-letter:uppercase">{formatDateLong(ev.event_date)}</span> : 'Datum onbekend'}{ev.event_time ? ` · ${formatTime(ev.event_time)} uur` : ''}</p>
          <p className="flex items-center gap-2 text-sm"><MapPin className="h-4 w-4 shrink-0" />{ev.location || 'Locatie nog onbekend'}</p>
          {ev.description && <p className="whitespace-pre-line text-sm text-muted-foreground">{ev.description}</p>}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={saving} onClick={() => setForm(formForEvent(ev))}><Pencil className="mr-2 h-4 w-4" />Bewerken</Button>
            <Button variant="ghost" className="text-destructive hover:text-destructive" disabled={saving} onClick={() => setToDelete(ev)}><Trash2 className="mr-2 h-4 w-4" />Verwijderen</Button>
          </div>
        </CardContent>
      </Card>)}</div>}

    <Dialog open={!!form} onOpenChange={open => { if (!open && !saving) setForm(null); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>{form?.id ? 'Evenement bewerken' : 'Evenement toevoegen'}</DialogTitle></DialogHeader>
        {form && <form onSubmit={save} className="space-y-4">
          <div className="space-y-2"><Label htmlFor="event-title">Titel</Label><Input id="event-title" required maxLength={200} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
          <div className="space-y-2"><Label htmlFor="event-subtitle">Ondertitel (optioneel)</Label><Input id="event-subtitle" maxLength={200} value={form.subtitle} onChange={e => setForm({ ...form, subtitle: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label htmlFor="event-date">Datum</Label><Input id="event-date" type="date" required value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
            <div className="space-y-2"><Label htmlFor="event-time">Tijd</Label><Input id="event-time" type="time" value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} /></div>
          </div>
          <div className="space-y-2"><Label htmlFor="event-location">Locatie</Label><Input id="event-location" maxLength={300} value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} /></div>
          <div className="space-y-2">
            <Label htmlFor="event-description">Omschrijving</Label>
            <Textarea id="event-description" rows={4} maxLength={2000} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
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
          <DialogTitle>Evenement verwijderen?</DialogTitle>
          <DialogDescription>{toDelete && <>{toDelete.title} verdwijnt, samen met alle aanmeldingen.</>}</DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={saving} onClick={() => setToDelete(null)}>Annuleren</Button>
          <Button variant="destructive" disabled={saving} onClick={remove}><Trash2 className="mr-2 h-4 w-4" />Verwijderen</Button>
        </div>
      </DialogContent>
    </Dialog>
  </div>;
}
