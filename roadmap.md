# Supporters bij wedstrijden
- [x] Supporters apart opgenomen in seizoensstatistieken, totalengrafiek en overzicht per lid; vier regeltests geslaagd.
- [x] Aanmeldoptie en aparte telling toevoegen, ook voor trainingsleden.
- [x] Egbert, Tim, Isidoor, Robin en Max registreren voor 13 november 2026.
- [x] 38 tests geslaagd, vijf registraties teruggelezen, app opent zonder fouten op desktop en mobiel.
- [ ] Ingelogd aanmelden en teruglezen controleren — geblokkeerd: externe Supabase biedt hier geen testsessie.

# Bardiensten
- [x] Opslag, toegangsregels en eerlijke indeling toevoegen.
- [x] Vijf woensdagavonden aanmaken voor KNVB-spelers.
- [x] Overzicht, beheer en beurtentelling toevoegen.
- [x] Vier regeltests geslaagd; vijf opgeslagen indelingen en inlogbeveiliging gecontroleerd.
- [ ] Ingelogde pagina en beheerhandelingen controleren — geblokkeerd: externe Supabase biedt hier geen testsessie.

# Training-module
- [x] Niveau ‘Mag er ook zijn’ toegevoegd tussen Rookie en Eeuwig talent, inclusief opslagregels en teambalans; ingelogd opslaan blijft hier niet testbaar met externe Supabase.
- [x] Migraties: rol trainer, zes tabellen met toegangsregels, 34 oefeningen met schetsen.
- [x] Voorstel per trainingsavond op aantal aanmeldingen en thema; niets uit de laatste 3 weken; blokken wisselen; publiceren.
- [x] Teams maken zonder wissels: 2 teams t/m 15 spelers, 4 teams op 2 velden vanaf 16, extra speler bij oneven aantal.
- [x] Oefeningen, programma voor spelers, print op A4, zijmenu en knop op Home.
- [x] Posities op volgorde van voorkeur (1-2-3-1: keeper, verdediger, mid-mid, vleugel, spits); spelers stellen ze zelf in via Mijn voorkeur; teams tonen per speler de positie in de opstelling.
- [x] Niveau in vier groepen: Rookie, Mag er ook zijn, Eeuwig talent (standaard), GOAT; spelers kiezen hun eigen niveau, trainer kan het aanpassen.
- [x] 30 regeltests geslaagd; migraties en toegangsregels gedraaid op een lokale Postgres 16 met nagebouwde basistabellen.
- [x] Pull request 2 verwerkt: migraties 4 en 5 letterlijk in volgorde uitgevoerd op Supabase; gegevensdefinities bijgewerkt; 30 regeltests geslaagd.
- [ ] Ingelogde pagina's controleren met echte gegevens — geblokkeerd: externe Supabase biedt hier geen testsessie.
- [ ] Nog niet gebouwd: eigen oefening toevoegen in de app, aanmeldknoppen op de programmapagina, schetsen met twee velden.

# Wedstrijdstatus
- [x] Status Gepland / Gespeeld / Afgelast zichtbaar op homepage en in het wedstrijdenoverzicht; afgelaste wedstrijd toont melding en telt niet mee in de statistieken.
- [x] Zes regeltests geslaagd; typecheck en build zonder fouten.
- [ ] Ingelogd controleren op homepage en Mijn Wedstrijden — geblokkeerd: externe Supabase biedt hier geen testsessie.

# Twee wedstrijdteams vanaf februari 2027
- [ ] Per speler trainingslid / team 1 / team 2 instellen.
- [ ] Wedstrijdavonden met eigen team, locatie en tijden beheren.
- [ ] Eigen-teamaanmeldingen en gastspeleraanmeldingen beveiligen en tonen.
- [ ] Statistieken, homepage en kalender op teams afstemmen; regeltests uitvoeren.
- [ ] Ingelogde opslag en teruglezen controleren.
