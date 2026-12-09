import { test, expect, beforeAll, afterAll } from 'bun:test';

// Match times are Dutch wall-clock times and the export converts them with the
// device's time zone. Pin the zone so the test gives the same result on every machine.
const originalTz = process.env.TZ;
beforeAll(() => { process.env.TZ = 'Europe/Amsterdam'; });
afterAll(() => {
  if (originalTz === undefined) delete process.env.TZ;
  else process.env.TZ = originalTz;
});
import { generateICalForMatches } from './icalExport';

test('two teams on one date retain separate times and locations in calendar export', () => {
  const date = '2027-03-19T00:00:00Z';
  const content = generateICalForMatches([
    { id: 31, opponent: 'Voetbalavond', team: 1, location: 'Vriendenschaar', match_date: date, start_time: '19:30', arrival_time: '18:30' },
    { id: 36, opponent: 'Voetbalavond', team: 2, location: 'Schalkwijk', match_date: date, start_time: '20:00', arrival_time: '19:00' },
  ]);
  expect(content).toContain('UID:match-31@voetbalteam.nl');
  expect(content).toContain('UID:match-36@voetbalteam.nl');
  expect(content).toContain('SUMMARY:Wedstrijd team 1 - Voetbalavond');
  expect(content).toContain('SUMMARY:Wedstrijd team 2 - Voetbalavond');
  expect(content).toContain('LOCATION:Vriendenschaar');
  expect(content).toContain('LOCATION:Schalkwijk');
  // 19 March 2027 is winter time (UTC+1): 19:30 and 20:00 in the Netherlands
  expect(content).toContain('DTSTART:20270319T183000Z');
  expect(content).toContain('DTSTART:20270319T190000Z');
});

test('summer time matches are exported one more hour earlier in UTC', () => {
  const content = generateICalForMatches([
    { id: 40, opponent: 'Zomeravond', team: 1, location: 'Vriendenschaar', match_date: '2027-06-04T00:00:00Z', start_time: '19:30', arrival_time: '18:45' },
  ]);
  // 4 June 2027 is summer time (UTC+2)
  expect(content).toContain('DTSTART:20270604T173000Z');
  expect(content).toContain('DTEND:20270604T193000Z');
});