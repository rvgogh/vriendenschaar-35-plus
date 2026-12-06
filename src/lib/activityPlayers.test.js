import { describe, expect, test } from 'bun:test';
import { playersForActivity, trainingAttendanceCounts } from './activityPlayers';

const players = [
  { id: 27, name: 'Hayk', archived_at: '2026-12-06T12:44:00Z' },
  { id: 24, name: 'Gert-Jan', archived_at: '2026-12-06T12:44:00Z' },
  { id: 8, name: 'Luuk', archived_at: null },
];

describe('Archived members', () => {
  test('Hayk and Gert-Jan are absent from future match and training lists', () => {
    expect(playersForActivity(players, '2026-12-09T18:30:00Z').map(p => p.id)).toEqual([8]);
    expect(playersForActivity(players, '2027-02-05T18:30:00Z').map(p => p.id)).toEqual([8]);
  });
  test('Historical attendance preserves both archived players', () => {
    expect(playersForActivity(players, '2026-12-02T18:30:00Z').map(p => p.id)).toEqual([27, 24, 8]);
  });
  test('Future counts exclude archived members even with existing signups', () => {
    const statuses = [{ player_id: 27, status: 'YES' }, { player_id: 24, status: 'NO' }];
    expect(trainingAttendanceCounts(playersForActivity(players, '2026-12-09T18:30:00Z'), statuses))
      .toEqual({ yesCount: 0, noCount: 0, unknownCount: 1 });
    expect(trainingAttendanceCounts(playersForActivity(players, '2026-12-02T18:30:00Z'), statuses))
      .toEqual({ yesCount: 1, noCount: 1, unknownCount: 1 });
  });
  test('Unscheduled activities and the exact archive boundary exclude archived players', () => {
    expect(playersForActivity(players, null).map(p => p.id)).toEqual([8]);
    expect(playersForActivity(players, '2026-12-06T12:44:00Z').map(p => p.id)).toEqual([8]);
  });
});