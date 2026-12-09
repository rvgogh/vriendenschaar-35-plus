# Toegang: alleen leden met een rol

Alle gegevens in de app zijn alleen leesbaar voor ingelogde leden met een rol (`user`, `trainer` of
`superuser`), gecontroleerd met `public.has_active_membership(auth.uid())`. Zonder inloggen is niets leesbaar.

Een nieuw account krijgt **geen** rol bij het registreren. Pas als een beheerder het account in
Spelers beheren aan een speler koppelt, krijgt het de rol `user` (trigger `on_player_user_linked`).
Zo blijft er altijd een mens tussen registreren en toegang. Tot die tijd ziet de gebruiker bij het
inloggen de melding dat een beheerder zijn account nog moet koppelen (`get_my_access_status()`).

## Uit te voeren migraties (december 2026)

| # | Bestand in `supabase/migrations/` | Wat het doet |
|---|---|---|
| 1 | `20250616120000_basis-trainings-en-aanmeldingen.sql` | Legt `trainings`, `training_statuses` en het type `training_status` vast. Op de bestaande database doet het niets (alles `IF NOT EXISTS`); het is nodig om een lege database op te bouwen. |
| 2 | `20261209093523_*.sql` (Lovable's kopie van de oorspronkelijke `…110000_leestoegang-alleen-leden.sql`) | Wedstrijden, evenementen en seizoenen alleen voor leden; vaste toegangsregels voor `trainings`; drie regels krijgen een kloppende naam; functie `get_my_access_status()` |
| 3 | `20261209120000_rls-trainingsaanmeldingen.sql` | Zet RLS aan op `training_statuses` en geeft die tabel de regel voor gearchiveerde accounts. Op productie stond RLS al aan; dit legt het vast in de migraties. |
| 4 | `20261209130000_trainingen-beheren.sql` | Kolom `trainings.cancelled` (afgelast); het seizoen van een training wordt automatisch gezet; aanmelden voor een afgelaste training kan niet meer (behalve door een beheerder). Nodig voor de pagina Trainingen beheren. |
| 5 | `20261209131000_dubbele-regels-opruimen.sql` | Ruimt dubbele en overbodige toegangsregels op (spelers, evenementen, trainingslocatie, verwijderregels op aanmeldingen) en zet de regels van `push_subscriptions` en `user_roles` op `TO authenticated`. De rechten blijven gelijk. |
| 6 | `20261209140000_wedstrijdteams-met-periode.sql` | Nieuwe tabel `match_teams` met een start- en einddatum per team (Team 2 vanaf 1 februari 2027). De triggers voor wedstrijden en aanmeldingen gebruiken die periodes in plaats van een vaste datum. Nodig voor de app-code in deze PR. |

Alle migraties mogen veilig een tweede keer gedraaid worden. Nummer 2 is op 9 december 2026 uitgevoerd (als kopie `20261209093523`); de oorspronkelijke `…110000` is weggehaald zodat hij niet dubbel staat. Nummers 3 tot en met 6 moeten nog, in die volgorde.

Vier oudere migraties (`20250903071720`, `20250906114503`, `20250906114524` en `20261112135021`) zijn aangepast zodat de hele reeks ook op een lege database draait (`DROP POLICY IF EXISTS` vóór elke `CREATE POLICY`; de Luuk-migratie slaat zichzelf over als er geen gekoppeld account is). Die staan al op productie en hoeven **niet** opnieuw te draaien.

### Via Lovable

Plak dit in de Lovable-chat:

> Voer de Supabase-migraties 3 tot en met 6 uit `supabase/TOEGANG.md` uit, in die volgorde. Gebruik de SQL uit de
> bestanden letterlijk: pas niets aan en voeg niets toe. Werk daarna `src/integrations/supabase/types.ts`
> bij. Verander verder geen code.

### Zonder Lovable

Open in het Supabase-dashboard de SQL Editor en voer de inhoud van de bestanden 3 tot en met 6 uit, in bovenstaande volgorde.

## Controle achteraf

Deze twee queries mogen geen rij geven. De eerste toont tabellen zonder RLS (dan gelden de regels
helemaal niet), de tweede tabellen die zonder inloggen of voor iedereen leesbaar zijn:

```sql
SELECT c.relname AS tabel_zonder_rls
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity;


SELECT tablename, policyname, roles, qual
FROM pg_policies
WHERE schemaname = 'public' AND cmd IN ('SELECT', 'ALL') AND permissive = 'PERMISSIVE'
  AND (qual = 'true' OR 'public' = ANY (roles) OR 'anon' = ANY (roles));
```

(Vóór migratie 5 geeft de tweede query nog rijen voor `user_roles` en `push_subscriptions`. Die tonen
alleen iemands eigen rijen, dus dat is geen lek; na migratie 5 zijn ze weg.)

## Regel voor nieuwe tabellen

Maak elke tabel aan in een migratie, zet RLS aan, en geef leesrechten met
`TO authenticated USING (public.has_active_membership(auth.uid()))`, nooit met `USING (true)`.
