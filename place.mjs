// Roughly where this computer is, for the real sunrise and sunset. Nothing is sent anywhere: it comes from the PET_LOCATION
// setting, or from the list of time zones that Macs and most Linux computers have, which gives the main city of each zone.

import { readFileSync } from 'node:fs';

export function parsePlace(text) {                                             // "31.78, 35.22"
  const m = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/.exec(text || '');
  return m && Math.abs(m[1]) <= 90 && Math.abs(m[2]) <= 180 ? { lat: Number(m[1]), lon: Number(m[2]) } : null;
}

const degrees = (s) => {                                                       // "+314650" or "+0351326": degrees, minutes, maybe seconds
  const d = s.slice(1, -(s.length > 6 ? 4 : 2)), rest = s.slice(d.length + 1);
  return (s[0] === '-' ? -1 : 1) * (Number(d) + Number(rest.slice(0, 2)) / 60 + Number(rest.slice(2) || 0) / 3600);
};
const sameZone = (name) => { try { return new Intl.DateTimeFormat('en', { timeZone: name }).resolvedOptions().timeZone; } catch { return ''; } };

export function zonePlace(zone, file = '/usr/share/zoneinfo/zone.tab') {
  let rows; try { rows = readFileSync(file, 'utf8').split('\n').filter((l) => l && l[0] !== '#').map((l) => l.split('\t')); } catch { return null; }
  const row = rows.find((r) => r[2] === zone) || rows.find((r) => sameZone(r[2]) === sameZone(zone));   // (some zones have an old and a new name)
  const m = /^([+-]\d+)([+-]\d+)$/.exec(row?.[1] || '');
  return m ? { lat: degrees(m[1]), lon: degrees(m[2]) } : null;
}
