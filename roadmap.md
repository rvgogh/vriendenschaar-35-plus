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
- [x] Per speler trainingslid / team 1 / team 2 instellen; bestaande KNVB-leden team 1, overige leden alleen trainen.
- [x] Wedstrijdavonden met eigen team, locatie en tijden beheren; aparte avond voor ander team overnemen.
- [x] Eigen-teamaanmeldingen en gastspeleraanmeldingen vanaf februari 2027 beveiligen en tonen; bestaande wedstrijden behouden.
- [x] Statistieken, homepage en kalender op teams afgestemd; gastspelers apart, percentages op eigen avonden; 52 tests geslaagd.
- [ ] Echte ingelogde opslag en teruglezen controleren — geblokkeerd: externe Supabase biedt geen testsessie; schermen met testgegevens op desktop en mobiel gecontroleerd.

# Archivering Hayk en Gert-Jan
- [x] Beide spelers gearchiveerd; 3 wedstrijdregistraties en 16 trainingsregistraties behouden, toekomstige aanmeldingen beschermd.
- [x] Toekomstige lijsten, tellingen en trainingsindelingen filteren; historische lijsten behouden.
- [x] Ledenrechten en app-toegang voor gearchiveerde accounts geblokkeerd; accountblokkeerknop toegevoegd aan Speler Beheer.
- [ ] Definitieve Supabase-inlogblokkering voor beide accounts uitvoeren — geblokkeerd: externe Supabase geeft hier geen beheerderssessie; ingelogde beheerder moet bij beide spelers ‘Inlog blokkeren’ aanklikken.
- [x] 51 regeltests geslaagd; app zonder fouten, beheer vraagt om inloggen; bestaande statistieken teruggelezen.
- [ ] Ingelogde lijsten en opslag controleren — geblokkeerd: externe Supabase geeft hier geen testsessie.

# Teamfilter meesturen vanaf homepage
- [x] Klik op een wedstrijd op de homepage zet het teamfilter op de wedstrijdenpagina; team 2 en team 1 gecontroleerd met een ingelogde testsessie.

# Admin-kopje in het menu
- [x] Kopje Admin in het zijmenu met Admin, Wedstrijdavond beheer, Bardiensten en Spelerbeheer (alleen voor superusers).
- [x] Nieuwe pagina /admin/players met alleen het onderdeel Spelerbeheer van de adminpagina.
- [x] Bestaande adminpagina staat onder het kopje Admin; de oude links staan niet meer bij Persoonlijk.
- [ ] Ingelogde weergave van het nieuwe kopje controleren.

# Bardienst-kopje lager op de homepage
- [x] Bardienst-card onderaan de homepage plaatsen.

# Teamlabel bij aanwezigen op de training
- [x] Aanwezige spelers tonen naast hun naam hun wedstrijdteam (Team 1 / Team 2) of 'Trainingslid'; afgemelden en niet-gereageerden zonder label.
- [x] Zes regeltests voor de labehulp geslaagd; desktop- en mobiele weergave nagekeken met nagebouwde backend.

# Groeperen per team op de trainingspagina
- [x] Aanwezigen per team groeperen met een kopje; desktop en mobiel gecontroleerd met testgegevens.
- [ ] Team 1 links, Team 2 rechts naast elkaar zetten.
- [ ] Ook bij "Afwezig" en "Niet gereageerd" per team groeperen.
