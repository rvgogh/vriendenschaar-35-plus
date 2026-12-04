ALTER TYPE public.player_status ADD VALUE IF NOT EXISTS 'GUEST';
ALTER TABLE public.players ADD COLUMN match_team smallint;
UPDATE public.players SET match_team = CASE WHEN knvb_member THEN 1 ELSE NULL END;
GRANT SELECT (id, name, knvb_member, match_team) ON public.players TO authenticated;
GRANT UPDATE (match_team) ON public.players TO authenticated;

CREATE OR REPLACE FUNCTION public.validate_player_match_team()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  IF NEW.match_team IS NOT NULL AND NEW.match_team NOT IN (1, 2) THEN
    RAISE EXCEPTION 'Kies alleen trainen, team 1 of team 2';
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.match_team IS DISTINCT FROM OLD.match_team AND auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'superuser') THEN
    RAISE EXCEPTION 'Alleen de beheerder mag het wedstrijdteam aanpassen';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.validate_player_match_team() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.validate_player_match_team() TO authenticated, service_role;
CREATE TRIGGER validate_player_match_team BEFORE INSERT OR UPDATE ON public.players FOR EACH ROW EXECUTE FUNCTION public.validate_player_match_team();

ALTER TABLE public.matches ADD COLUMN team smallint NOT NULL DEFAULT 1, ADD COLUMN location text;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.matches TO authenticated;
GRANT ALL ON public.matches TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.matches_id_seq TO authenticated, service_role;
CREATE POLICY "Superusers manage match evenings" ON public.matches FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'superuser')) WITH CHECK (public.has_role(auth.uid(), 'superuser'));

CREATE OR REPLACE FUNCTION public.validate_match_team()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  IF NEW.team NOT IN (1, 2) THEN RAISE EXCEPTION 'Kies team 1 of team 2'; END IF;
  IF NEW.team = 2 AND (NEW.match_date IS NULL OR (NEW.match_date AT TIME ZONE 'Europe/Amsterdam')::date < DATE '2027-02-01') THEN
    RAISE EXCEPTION 'Team 2 speelt vanaf februari 2027';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.validate_match_team() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.validate_match_team() TO authenticated, service_role;
CREATE TRIGGER validate_match_team BEFORE INSERT OR UPDATE ON public.matches FOR EACH ROW EXECUTE FUNCTION public.validate_match_team();

CREATE OR REPLACE FUNCTION public.validate_match_signup()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  match_row public.matches%ROWTYPE;
  player_row RECORD;
  own_team boolean;
BEGIN
  SELECT * INTO match_row FROM public.matches WHERE id = NEW.match_id;
  SELECT knvb_member, match_team INTO player_row FROM public.players WHERE id = NEW.player_id;
  IF match_row.id IS NULL OR NOT FOUND THEN RAISE EXCEPTION 'Wedstrijd of speler ontbreekt'; END IF;
  IF (match_row.match_date AT TIME ZONE 'Europe/Amsterdam')::date >= DATE '2027-02-01' THEN
    own_team := COALESCE(player_row.match_team = match_row.team, false);
    IF NEW.status::text IN ('IN','MAYBE','OUT') AND NOT own_team THEN
      RAISE EXCEPTION 'Je kunt alleen voor je eigen team aanmelden; kies Gastspeler voor het andere team';
    END IF;
    IF NEW.status::text = 'GUEST' AND own_team THEN
      RAISE EXCEPTION 'Meld je voor je eigen team aan als aanwezig';
    END IF;
  ELSIF NEW.status::text = 'GUEST' THEN
    RAISE EXCEPTION 'Gastspeleraanmeldingen zijn beschikbaar vanaf februari 2027';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.validate_match_signup() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.validate_match_signup() TO authenticated, service_role;
CREATE TRIGGER validate_match_signup BEFORE INSERT OR UPDATE ON public.player_statuses FOR EACH ROW EXECUTE FUNCTION public.validate_match_signup();