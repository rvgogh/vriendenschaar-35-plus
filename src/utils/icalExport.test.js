import { test, expect } from 'bun:test';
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
  expect(content).toContain('DTSTART:20270319T193000Z');
  expect(content).toContain('DTSTART:20270319T200000Z');
});