import { expect, test } from 'bun:test';
import { calculatePlayerAttendance, calculateStatusCounts, totalAttendanceRows } from './statistics';

const players = [{ id: 1, name: 'Max' }, { id: 2, name: 'Geert' }];

test('status counts add the missing responses as UNKNOWN', () => {
  const rows = [{ status: 'YES', player_id: 1 }, { status: 'NO', player_id: 2 }, { status: 'YES', player_id: 2 }];
  expect(calculateStatusCounts(rows, 2, 2)).toEqual([{ name: 'YES', value: 2 }, { name: 'NO', value: 1 }, { name: 'UNKNOWN', value: 1 }]);
});

test('player attendance counts only the positive statuses and sorts high to low', () => {
  const rows = [{ status: 'YES', player_id: 2 }, { status: 'YES', player_id: 2 }, { status: 'NO', player_id: 1 }, { status: 'YES', player_id: 9 }];
  expect(calculatePlayerAttendance(rows, players, 2, ['YES'])).toEqual([
    { name: 'Geert', total: 2, attended: 2, percentage: 100 },
    { name: 'Max', total: 2, attended: 0, percentage: 0 },
  ]);
  expect(calculatePlayerAttendance([], players, 0, ['YES'])[0].percentage).toBe(0);
});

test('total attendance adds all parts per player', () => {
  const one = (name, attended) => [{ name, attended, total: 5, percentage: 0 }];
  const rows = totalAttendanceRows(players, { matches: one('Max', 2), trainings: one('Max', 3), events: [], supporters: one('Geert', 1), guests: one('Max', 1) });
  expect(rows[0]).toEqual({ name: 'Max', Wedstrijden: 2, Trainingen: 3, Evenementen: 0, Supporter: 0, Gastspeler: 1, total: 6 });
  expect(rows[1].total).toBe(1);
});
