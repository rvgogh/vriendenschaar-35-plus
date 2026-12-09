-- Dubbele en te ruim geschreven toegangsregels opruimen. Wat iemand mag, verandert niet:
-- - per tabel een regel minder waar twee regels hetzelfde toestonden;
-- - regels die voor de rol `public` golden (ook zonder inloggen) gelden nu alleen voor `authenticated`.
--   Ze waren al veilig door has_role/auth.uid(), maar zo is in een oogopslag te zien wie wat mag.
-- Herhaalbaar.

-- players: twee bijna gelijke regels voor de eigen spelersrij -> één, met controle op de nieuwe rij.
DROP POLICY IF EXISTS "Allow users to update their own player profile" ON public.players;
DROP POLICY IF EXISTS "Users can update their own player profile" ON public.players;
CREATE POLICY "Users can update their own player profile" ON public.players
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Aanmeldingen: "beheerders mogen verwijderen" zit al in "beheerders mogen alles".
DROP POLICY IF EXISTS "Superusers can delete statuses" ON public.player_statuses;
DROP POLICY IF EXISTS "Superusers can delete event statuses" ON public.event_statuses;
DROP POLICY IF EXISTS "Superusers can delete training statuses" ON public.training_statuses;

-- events: drie losse beheerregels voor `public` -> één beheerregel voor ingelogde beheerders.
DROP POLICY IF EXISTS "Superusers can insert events" ON public.events;
DROP POLICY IF EXISTS "Superusers can update events" ON public.events;
DROP POLICY IF EXISTS "Superusers can delete events" ON public.events;
DROP POLICY IF EXISTS "Superusers manage events" ON public.events;
CREATE POLICY "Superusers manage events" ON public.events
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'superuser'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'superuser'::public.app_role));

-- training_location: idem.
DROP POLICY IF EXISTS "Superusers can insert training location" ON public.training_location;
DROP POLICY IF EXISTS "Superusers can update training location" ON public.training_location;
DROP POLICY IF EXISTS "Superusers manage training location" ON public.training_location;
CREATE POLICY "Superusers manage training location" ON public.training_location
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'superuser'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'superuser'::public.app_role));

-- push_subscriptions: eigen abonnementen, alleen voor ingelogde gebruikers.
DROP POLICY IF EXISTS "Users can view their own subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Users can insert their own subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Users can delete their own subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Users can update their own subscriptions" ON public.push_subscriptions;
CREATE POLICY "Users can view their own subscriptions" ON public.push_subscriptions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own subscriptions" ON public.push_subscriptions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own subscriptions" ON public.push_subscriptions
  FOR DELETE TO authenticated USING (auth.uid() = user_id);
-- Nieuw: de app slaat een abonnement op met upsert. Bestond het al (opnieuw inschakelen op hetzelfde
-- toestel), dan is een UPDATE nodig; zonder deze regel gaf dat een foutmelding.
CREATE POLICY "Users can update their own subscriptions" ON public.push_subscriptions
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- user_roles: lezen alleen voor ingelogde gebruikers.
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Superusers can view all roles" ON public.user_roles;
CREATE POLICY "Users can view their own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Superusers can view all roles" ON public.user_roles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'superuser'::public.app_role));
