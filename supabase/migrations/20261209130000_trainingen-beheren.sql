-- Trainingen beheren in de app: afgelasten en automatisch seizoen.
-- Herhaalbaar. Op productie verandert alleen dit: er komt een kolom en twee triggers bij.

-- 1. Een training kan worden afgelast. Aanmeldingen blijven bewaard.
ALTER TABLE public.trainings ADD COLUMN IF NOT EXISTS cancelled boolean NOT NULL DEFAULT false;

-- 2. Seizoen volgt uit de datum (Nederlandse tijd), net als bij evenementen.
CREATE OR REPLACE FUNCTION public.set_training_season()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  SELECT s.id INTO NEW.season_id
  FROM public.seasons s
  WHERE (NEW.training_at AT TIME ZONE 'Europe/Amsterdam')::date BETWEEN s.start_date AND s.end_date
  ORDER BY s.start_date DESC
  LIMIT 1;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.set_training_season() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trainings_set_season ON public.trainings;
CREATE TRIGGER trainings_set_season
  BEFORE INSERT OR UPDATE OF training_at ON public.trainings
  FOR EACH ROW EXECUTE FUNCTION public.set_training_season();

-- 3. Op een afgelaste training kan een speler zich niet meer aan- of afmelden; een beheerder wel.
CREATE OR REPLACE FUNCTION public.validate_training_not_cancelled()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.trainings WHERE id = NEW.training_id AND cancelled)
     AND auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'superuser'::public.app_role) THEN
    RAISE EXCEPTION 'Deze training is afgelast';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.validate_training_not_cancelled() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS validate_training_not_cancelled ON public.training_statuses;
CREATE TRIGGER validate_training_not_cancelled
  BEFORE INSERT OR UPDATE ON public.training_statuses
  FOR EACH ROW EXECUTE FUNCTION public.validate_training_not_cancelled();
