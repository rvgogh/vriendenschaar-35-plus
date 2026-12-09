import { test, expect } from 'bun:test';
import { amsterdamDate, amsterdamTime, amsterdamToIso, weeklyDates } from './datetime';

test('Dutch winter and summer time convert to the right instant', () => {
  expect(amsterdamToIso('2026-12-09', '19:30')).toBe('2026-12-09T18:30:00.000Z');
  expect(amsterdamToIso('2027-06-09', '19:30')).toBe('2027-06-09T17:30:00.000Z');
  expect(amsterdamToIso('2027-03-28', '12:00')).toBe('2027-03-28T10:00:00.000Z');
});

test('date and time read back in Dutch time', () => {
  const at = new Date('2026-12-09T23:30:00Z');
  expect(amsterdamDate(at)).toBe('2026-12-10');
  expect(amsterdamTime(new Date('2026-12-09T18:30:00Z'))).toBe('19:30');
});

test('weekly dates include both ends and stop at a sane maximum', () => {
  expect(weeklyDates('2027-01-06', '2027-01-27')).toEqual(['2027-01-06', '2027-01-13', '2027-01-20', '2027-01-27']);
  expect(weeklyDates('2027-01-06', '2027-01-05')).toEqual([]);
  expect(weeklyDates('2027-01-06', '2030-01-01').length).toBe(60);
});
