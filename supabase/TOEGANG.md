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
| 2 | `20261209110000_leestoegang-alleen-leden.sql` | Wedstrijden, evenementen en seizoenen alleen voor leden; vaste toegangsregels voor `trainings`; drie regels krijgen een kloppende naam; functie `get_my_access_status()` |
| 3 | `20261209120000_rls-trainingsaanmeldingen.sql` | Zet RLS aan op `training_statuses` en geeft die tabel de regel voor gearchiveerde accounts. Op productie stond RLS al aan; dit legt het vast in de migraties. |

Alle drie mogen veilig een tweede keer gedraaid worden. Nummer 2 is op 9 december 2026 uitgevoerd (als kopie `20261209093523`). Nummer 3 moet nog.

### Via Lovable

Plak dit in de Lovable-chat:

> Voer de Supabase-migraties uit `supabase/TOEGANG.md` uit die nog niet gedraaid zijn, in die volgorde. Gebruik de SQL uit de
> bestanden letterlijk: pas niets aan en voeg niets toe. Werk daarna `src/integrations/supabase/types.ts`
> bij. Verander verder geen code.

### Zonder Lovable

Open in het Supabase-dashboard de SQL Editor en voer de inhoud van beide bestanden uit, in bovenstaande volgorde.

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
  AND (qual = 'true' OR 'public' = ANY (roles) OR 'anon' = ANY (roles))
  AND tablename NOT IN ('user_roles', 'push_subscriptions');
```

(`user_roles` en `push_subscriptions` hebben regels zonder `TO authenticated`, maar die tonen alleen
iemands eigen rijen.)

## Regel voor nieuwe tabellen

Maak elke tabel aan in een migratie, zet RLS aan, en geef leesrechten met
`TO authenticated USING (public.has_active_membership(auth.uid()))`, nooit met `USING (true)`.
