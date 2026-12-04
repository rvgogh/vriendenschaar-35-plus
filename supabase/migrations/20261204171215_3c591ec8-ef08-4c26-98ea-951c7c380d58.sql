DROP POLICY "Superusers manage match evenings" ON public.matches;
CREATE POLICY "Superusers create match evenings" ON public.matches FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'superuser'));
CREATE POLICY "Superusers update match evenings" ON public.matches FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'superuser')) WITH CHECK (public.has_role(auth.uid(), 'superuser'));
CREATE POLICY "Superusers delete match evenings" ON public.matches FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'superuser'));