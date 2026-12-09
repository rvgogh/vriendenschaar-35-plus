import { test, expect } from 'bun:test';
import { countMatchStatuses, matchStatusOptions, matchSeasonStatusCounts, matchStatusLabel, isMatchCancelled, canPlayMatch, canGuestMatch, matchTeamFilterValue, usesMatchTeams, matchPlayerAttendance, trainingTeamLabel, groupPlayersByTeam } from './matchHelpers';

test('match statuses read Gepland, Gespeeld and Afgelast', () => {
  expect(matchStatusLabel('planned')).toBe('Gepland');
  expect(matchStatusLabel('played')).toBe('Gespeeld');
  expect(matchStatusLabel('cancelled')).toBe('Afgelast');
  expect(matchStatusLabel(null)).toBe('Gepland');
});

test('only a cancelled match counts as cancelled', () => {
  expect(isMatchCancelled('cancelled')).toBe(true);
  expect(isMatchCancelled('planned')).toBe(false);
  expect(isMatchCancelled(undefined)).toBe(false);
});

test('supporter is an extra match signup option', () => {
  expect(matchStatusOptions(true)).toEqual(['IN', 'MAYBE', 'OUT', 'SUPPORTER']);
});
test('training members can support a regular match without signing up to play', () => {
  expect(matchStatusOptions(false)).toEqual(['SUPPORTER']);
});
test('the five named supporters are separate from available players and unknown responses', () => {
  const players = [
    { id: 25, knvb_member: false }, { id: 26, knvb_member: false },
    { id: 2, knvb_member: true }, { id: 5, knvb_member: true }, { id: 18, knvb_member: true },
    { id: 8, knvb_member: true }, { id: 9, knvb_member: true },
  ];
  const statuses = [25, 26, 2, 5, 18].map(player_id => ({ player_id, status: 'SUPPORTER' }));
  statuses.push({ player_id: 8, status: 'IN' });
  expect(countMatchStatuses(players, statuses, 'Vriendenschaar')).toEqual({
    inCount: 1, guestCount: 0, supporterCount: 5, maybeCount: 0, outCount: 0, unknownCount: 1,
  });
});

test('season statistics include all five supporters without counting them as players or missing responses', () => {
  const players = [25, 26, 2, 5, 18, 8].map(id => ({ id, knvb_member: id !== 25 && id !== 26 }));
  const statuses = [25, 26, 2, 5, 18].map(player_id => ({ match_id: 29, player_id, status: 'SUPPORTER' }));
  // An attendance row outside the selected season must not affect its statistics.
  statuses.push({ match_id: 30, player_id: 8, status: 'SUPPORTER' });
  expect(matchSeasonStatusCounts(players, [{ id: 29, opponent: 'Vriendenschaar' }], statuses)).toEqual([
    { name: 'IN', value: 0 }, { name: 'MAYBE', value: 0 }, { name: 'OUT', value: 0 },
    { name: 'UNKNOWN', value: 1 }, { name: 'GUEST', value: 0 }, { name: 'SUPPORTER', value: 5 },
  ]);
});

const februaryMatch = { id: 100, opponent: 'Voetbalavond', team: 1, match_date: '2027-02-05T18:30:00Z' };
test('team 1 members can sign up normally only for team 1 from February', () => {
  const player = { knvb_member: true, match_team: 1 };
  expect(canPlayMatch(player, februaryMatch.opponent, februaryMatch)).toBe(true);
  expect(canPlayMatch(player, februaryMatch.opponent, { ...februaryMatch, team: 2 })).toBe(false);
});
test('team 2 members can sign up normally only for team 2', () => {
  const player = { knvb_member: false, match_team: 2 };
  expect(canPlayMatch(player, februaryMatch.opponent, { ...februaryMatch, team: 2 })).toBe(true);
  expect(canPlayMatch(player, februaryMatch.opponent, februaryMatch)).toBe(false);
});
test('training-only members cannot use normal match signup', () => {
  expect(canPlayMatch({ knvb_member: true, match_team: null }, 'Gecu cup', februaryMatch)).toBe(false);
});
test('other-team players can play as guests but not as guests for their own team', () => {
  const player = { knvb_member: true, match_team: 2 };
  expect(canGuestMatch(player, februaryMatch)).toBe(true);
  expect(canGuestMatch(player, { ...februaryMatch, team: 2 })).toBe(false);
  expect(matchStatusOptions(false, true)).toEqual(['GUEST', 'SUPPORTER']);
});
test('training-only members can play as guests for both teams', () => {
  const player = { knvb_member: false, match_team: null };
  expect(canGuestMatch(player, februaryMatch)).toBe(true);
  expect(canGuestMatch(player, { ...februaryMatch, team: 2 })).toBe(true);
});
test('the new rules start at February 1 Dutch time, not in January', () => {
  expect(usesMatchTeams({ match_date: '2027-01-31T22:59:59Z' })).toBe(false);
  expect(usesMatchTeams({ match_date: '2027-01-31T23:00:00Z' })).toBe(true);
  expect(canPlayMatch({ knvb_member: true, match_team: 2 }, 'Voetbal', { ...februaryMatch, match_date: '2027-01-29T18:30:00Z' })).toBe(true);
  expect(canGuestMatch({ knvb_member: false, match_team: null }, { match_date: '2027-01-29T18:30:00Z' })).toBe(false);
});
test('old Gecu cup eligibility is preserved for training members', () => {
  expect(canPlayMatch({ knvb_member: false, match_team: null }, 'Gecu Cup', { match_date: '2026-06-20T13:30:00Z' })).toBe(true);
});
test('guests count separately and other-team players do not count as missing responses', () => {
  const players = [{ id: 1, knvb_member: true, match_team: 1 }, { id: 2, knvb_member: true, match_team: 2 }, { id: 3, knvb_member: false, match_team: null }, { id: 4, knvb_member: true, match_team: 1 }];
  expect(countMatchStatuses(players, [{ player_id: 1, status: 'IN' }, { player_id: 2, status: 'GUEST' }, { player_id: 3, status: 'SUPPORTER' }], februaryMatch.opponent, februaryMatch)).toEqual({ inCount: 1, guestCount: 1, maybeCount: 0, outCount: 0, unknownCount: 1, supporterCount: 1 });
});
test('match percentages use only a players own team evenings', () => {
  expect(matchPlayerAttendance([{ id: 1, name: 'Speler', knvb_member: true, match_team: 1 }], [februaryMatch, { ...februaryMatch, id: 101, team: 2 }], [{ match_id: 100, player_id: 1, status: 'IN' }, { match_id: 101, player_id: 1, status: 'GUEST' }])).toEqual([{ name: 'Speler', attended: 1, total: 1, percentage: 100 }]);
});
test('cancelled matches exclude both normal signups and guests from totals', () => {
  const counts = matchSeasonStatusCounts([{ id: 1, knvb_member: true, match_team: 1 }, { id: 2, knvb_member: false, match_team: null }], [{ ...februaryMatch, status: 'cancelled' }], [{ player_id: 1, match_id: 100, status: 'IN' }, { player_id: 2, match_id: 100, status: 'GUEST' }]);
  expect(counts.find(c => c.name === 'IN')?.value).toBe(0);
  expect(counts.find(c => c.name === 'GUEST')?.value).toBe(0);
});
test('clicking a match opens the filter for that match team', () => {
  expect(matchTeamFilterValue({ ...februaryMatch, team: 2 })).toBe('2');
  expect(matchTeamFilterValue(februaryMatch)).toBe('1');
  expect(matchTeamFilterValue({ ...februaryMatch, match_date: '2026-11-27T18:30:00Z' })).toBe('own');
});
test('a player at a training shows their match team or that they only train', () => {
  expect(trainingTeamLabel(1)).toBe('Team 1');
  expect(trainingTeamLabel(2)).toBe('Team 2');
  expect(trainingTeamLabel(null)).toBe('Trainingslid');
  expect(trainingTeamLabel(undefined)).toBe('Trainingslid');
});
test('team periods come from the teams table: an end date switches the team rules off', () => {
  const teams = [
    { id: 1, name: 'Team 1', starts_on: null, ends_on: null },
    { id: 2, name: 'Team 2', starts_on: '2027-02-01', ends_on: '2027-05-31' },
  ];
  expect(usesMatchTeams({ match_date: '2027-05-31T18:30:00Z' }, teams)).toBe(true);
  expect(usesMatchTeams({ match_date: '2027-06-01T18:30:00Z' }, teams)).toBe(false);
  const team2Player = { knvb_member: true, match_team: 2 };
  expect(canGuestMatch(team2Player, { team: 1, match_date: '2027-06-02T18:30:00Z' }, teams)).toBe(false);
  expect(canPlayMatch(team2Player, 'Voetbal', { team: 1, match_date: '2027-06-02T18:30:00Z' }, teams)).toBe(true);
});
test('a later start date moves the switch to the team rules', () => {
  const teams = [
    { id: 1, name: 'Team 1', starts_on: null, ends_on: null },
    { id: 2, name: 'Team 2', starts_on: '2027-03-01', ends_on: null },
  ];
  expect(usesMatchTeams({ match_date: '2027-02-10T18:30:00Z' }, teams)).toBe(false);
  expect(usesMatchTeams({ match_date: '2027-03-03T18:30:00Z' }, teams)).toBe(true);
});
