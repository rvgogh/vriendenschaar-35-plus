-- Leestoegang alleen voor leden met een rol (vervolg op 20261209085632).
-- Herhaalbaar: dit bestand mag veilig een tweede keer gedraaid worden.

-- 1. Wedstrijden, evenementen en seizoenen waren zonder inloggen leesbaar (USING (true), ook voor anon).
DROP POLICY IF EXISTS "Allow public read access to matches" ON public.matches;
DROP POLICY IF EXISTS "Members can read matches" ON public.matches;
CREATE POLICY "Members can read matches" ON public.matches
  FOR SELECT TO authenticated USING (public.has_active_membership(auth.uid()));

DROP POLICY IF EXISTS "Allow public read access to events" ON public.events;
DROP POLICY IF EXISTS "Members can read events" ON public.events;
CREATE POLICY "Members can read events" ON public.events
  FOR SELECT TO authenticated USING (public.has_active_membership(auth.uid()));

DROP POLICY IF EXISTS "Allow public read access to seasons" ON public.seasons;
DROP POLICY IF EXISTS "Members can read seasons" ON public.seasons;
CREATE POLICY "Members can read seasons" ON public.seasons
  FOR SELECT TO authenticated USING (public.has_active_membership(auth.uid()));

-- 2. Trainingen: de toegangsregels stonden nooit in de migraties. De app leest `trainings` alleen;
--    trainingen worden via SQL/migraties aangemaakt. Onbekende bestaande regels gaan weg, daarna staan
--    hier de enige regels: leden lezen, beheerders beheren, gearchiveerde accounts nergens bij.
ALTER TABLE public.trainings ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'trainings' LOOP
    EXECUTE format('DROP POLICY %I ON public.trainings', p.policyname);
  END LOOP;
END $$;

CREATE POLICY "Members can read trainings" ON public.trainings
  FOR SELECT TO authenticated USING (public.has_active_membership(auth.uid()));
CREATE POLICY "Superusers manage trainings" ON public.trainings
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'superuser'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'superuser'::public.app_role));
CREATE POLICY "Archived accounts have no member access" ON public.trainings
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.has_active_membership(auth.uid()))
  WITH CHECK (public.has_active_membership(auth.uid()));

-- 3. Namen die niet meer kloppen: deze regels laten sinds 20261209085632 alleen leden toe.
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('player_statuses',   'Authenticated users can view player statuses',   'Members can view player statuses'),
    ('training_statuses', 'Authenticated users can view training statuses', 'Members can view training statuses'),
    ('event_statuses',    'Authenticated users can view event statuses',    'Members can view event statuses')
  ) AS v(tbl, old_name, new_name) LOOP
    IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = r.tbl AND policyname = r.old_name)
       AND NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = r.tbl AND policyname = r.new_name) THEN
      EXECUTE format('ALTER POLICY %I ON public.%I RENAME TO %I', r.old_name, r.tbl, r.new_name);
    END IF;
  END LOOP;
END $$;

-- 4. Toegangsstatus van het eigen account, voor een duidelijke melding bij het inloggen:
--    'active'   = lid met een rol
--    'archived' = gekoppelde speler is gearchiveerd
--    'pending'  = nog niet door een beheerder aan een speler gekoppeld
CREATE OR REPLACE FUNCTION public.get_my_access_status()
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT CASE
    WHEN auth.uid() IS NULL THEN 'none'
    WHEN EXISTS (SELECT 1 FROM public.players WHERE user_id = auth.uid() AND archived_at IS NOT NULL) THEN 'archived'
    WHEN public.has_active_membership(auth.uid()) THEN 'active'
    ELSE 'pending'
  END
$$;
REVOKE ALL ON FUNCTION public.get_my_access_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_access_status() TO authenticated, service_role;
