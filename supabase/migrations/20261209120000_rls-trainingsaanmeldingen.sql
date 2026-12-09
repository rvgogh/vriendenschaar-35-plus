-- RLS op trainingsaanmeldingen vastleggen in de migraties.
--
-- `training_statuses` is in juni 2025 buiten de migraties om aangemaakt en RLS is toen in het dashboard
-- aangezet. Geen enkele migratie deed dat, dus een database die uit deze migraties wordt opgebouwd had
-- de vijf regels op deze tabel wel, maar ze werkten niet: iedereen kon aanmeldingen lezen en wissen.
--
-- Op productie staat RLS al aan (gecontroleerd op 9 december 2026); daar verandert dit bestand niets.
-- Herhaalbaar.
ALTER TABLE public.training_statuses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Archived accounts have no member access" ON public.training_statuses;
CREATE POLICY "Archived accounts have no member access" ON public.training_statuses
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.has_active_membership(auth.uid()))
  WITH CHECK (public.has_active_membership(auth.uid()));
