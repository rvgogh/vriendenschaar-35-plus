-- Wedstrijdteams als eigen tabel, met een start- en einddatum per team.
-- Vervangt de vaste datum 2027-02-01 in de triggers: een team kan wedstrijden spelen
-- binnen zijn periode, en de teamregels bij aanmelden (eigen team / gastspeler) gelden
-- op dagen waarop meer dan één team actief is.
-- Herhaalbaar: veilig om nog een keer te draaien.

CREATE TABLE IF NOT EXISTS public.match_teams (
  id smallint PRIMARY KEY CHECK (id > 0),
  name text NOT NULL,
  starts_on date,
  ends_on date,
  CONSTRAINT match_teams_period CHECK (starts_on IS NULL OR ends_on IS NULL OR ends_on >= starts_on)
);
COMMENT ON TABLE public.match_teams IS 'Wedstrijdteams. starts_on/ends_on leeg = geen begin/einde.';

INSERT INTO public.match_teams (id, name, starts_on) VALUES
  (1, 'Team 1', NULL),
  (2, 'Team 2', DATE '2027-02-01')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.match_teams ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.match_teams TO authenticated;
GRANT ALL ON public.match_teams TO service_role;

DROP POLICY IF EXISTS "Members can read match teams" ON public.match_teams;
CREATE POLICY "Members can read match teams" ON public.match_teams FOR SELECT TO authenticated
  USING (public.has_active_membership(auth.uid()));
DROP POLICY IF EXISTS "Superusers manage match teams" ON public.match_teams;
CREATE POLICY "Superusers manage match teams" ON public.match_teams FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'superuser')) WITH CHECK (public.has_role(auth.uid(), 'superuser'));
DROP POLICY IF EXISTS "Archived accounts have no member access" ON public.match_teams;
CREATE POLICY "Archived accounts have no member access" ON public.match_teams AS RESTRICTIVE TO authenticated
  USING (public.has_active_membership(auth.uid())) WITH CHECK (public.has_active_membership(auth.uid()));

-- Wedstrijden en spelers verwijzen naar een bestaand team.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'matches_team_fkey') THEN
    ALTER TABLE public.matches ADD CONSTRAINT matches_team_fkey FOREIGN KEY (team) REFERENCES public.match_teams(id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'players_match_team_fkey') THEN
    ALTER TABLE public.players ADD CONSTRAINT players_match_team_fkey FOREIGN KEY (match_team) REFERENCES public.match_teams(id);
  END IF;
END $$;

-- Speelt dit team op deze dag?
CREATE OR REPLACE FUNCTION public.match_team_active(_team smallint, _day date)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.match_teams t
    WHERE t.id = _team
      AND (t.starts_on IS NULL OR _day >= t.starts_on)
      AND (t.ends_on IS NULL OR _day <= t.ends_on)
  );
$$;

-- Zijn er op deze dag meerdere teams actief? Dan gelden de teamregels bij aanmelden.
CREATE OR REPLACE FUNCTION public.uses_match_teams(_day date)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT count(*) > 1 FROM public.match_teams t
  WHERE (t.starts_on IS NULL OR _day >= t.starts_on)
    AND (t.ends_on IS NULL OR _day <= t.ends_on);
$$;

REVOKE ALL ON FUNCTION public.match_team_active(smallint, date) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.uses_match_teams(date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.match_team_active(smallint, date) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.uses_match_teams(date) TO authenticated, service_role;

-- Nederlandse datum voor foutmeldingen, bijvoorbeeld "1 februari 2027".
CREATE OR REPLACE FUNCTION public.dutch_date(_day date)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT extract(day FROM _day)::int || ' ' ||
    (ARRAY['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'])[extract(month FROM _day)::int]
    || ' ' || extract(year FROM _day)::int;
$$;

CREATE OR REPLACE FUNCTION public.validate_match_team()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  team_row public.match_teams%ROWTYPE;
  match_day date := COALESCE((NEW.match_date AT TIME ZONE 'Europe/Amsterdam')::date, CURRENT_DATE);
BEGIN
  SELECT * INTO team_row FROM public.match_teams WHERE id = NEW.team;
  IF NOT FOUND THEN RAISE EXCEPTION 'Dit wedstrijdteam bestaat niet'; END IF;
  IF team_row.starts_on IS NOT NULL AND match_day < team_row.starts_on THEN
    RAISE EXCEPTION '% speelt vanaf %', team_row.name, public.dutch_date(team_row.starts_on);
  END IF;
  IF team_row.ends_on IS NOT NULL AND match_day > team_row.ends_on THEN
    RAISE EXCEPTION '% speelt tot en met %', team_row.name, public.dutch_date(team_row.ends_on);
  END IF;
  RETURN NEW;
END;
$$;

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
  IF public.uses_match_teams((match_row.match_date AT TIME ZONE 'Europe/Amsterdam')::date) THEN
    own_team := COALESCE(player_row.match_team = match_row.team, false);
    IF NEW.status::text IN ('IN','MAYBE','OUT') AND NOT own_team THEN
      RAISE EXCEPTION 'Je kunt alleen voor je eigen team aanmelden; kies Gastspeler voor het andere team';
    END IF;
    IF NEW.status::text = 'GUEST' AND own_team THEN
      RAISE EXCEPTION 'Meld je voor je eigen team aan als aanwezig';
    END IF;
  ELSIF NEW.status::text = 'GUEST' THEN
    RAISE EXCEPTION 'Gastspelers zijn er alleen als er meerdere teams spelen';
  END IF;
  RETURN NEW;
END;
$$;

-- Het wedstrijdteam van een speler moet bestaan (de foreign key regelt dat nu); alleen de beheerder wijzigt het.
CREATE OR REPLACE FUNCTION public.validate_player_match_team()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.match_team IS DISTINCT FROM OLD.match_team AND auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'superuser') THEN
    RAISE EXCEPTION 'Alleen de beheerder mag het wedstrijdteam aanpassen';
  END IF;
  RETURN NEW;
END;
$$;
