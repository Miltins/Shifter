'use strict';

/* ---------- Storage ---------- */
const KEY = 'bbt.shifts', BACKUP_KEY = 'bbt.lastBackup';
const STAMP = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):(00|30)$/;
const validStamp = (s) => typeof s === 'string' && STAMP.test(s) && !isNaN(ms(s)) && isoDate(ms(s)) === dateOf(s);
/* A day outside Latvia without any work is stored as an entry with awayOnly: true,
   no hours, and midnight as its start and end. */
function cleanShift(s) {
  if (s?.awayOnly) {
    const start = `${dateOf(String(s.start))}T00:00`;
    if (!validStamp(start) || !Number.isFinite(s.salary) || s.salary < 0) throw new Error('invalid day');
    return { start, end: start, hours: 0, salary: s.salary, salaryEdited: !!s.salaryEdited, away: true, awayOnly: true };
  }
  if (!s || !validStamp(s.start) || !validStamp(s.end) || ms(s.end) <= ms(s.start) ||
      !Number.isFinite(s.hours) || s.hours <= 0 || !Number.isFinite(s.salary) || s.salary < 0) throw new Error('invalid shift');
  return {
    start: s.start, end: s.end, hours: s.hours, salary: s.salary,
    hoursEdited: !!s.hoursEdited, salaryEdited: !!s.salaryEdited,
    tierUp: !!s.tierUp, nightStart: !!s.nightStart, nightEnd: !!s.nightEnd, away: !!s.away,
  };
}
// Entries without a shift never overlap anything.
const overlaps = (a, b) => !a.awayOnly && !b.awayOnly && ms(a.start) < ms(b.end) && ms(b.start) < ms(a.end);
function parseShifts(text) {
  const list = JSON.parse(text).shifts.map(cleanShift).sort((a, b) => (a.start < b.start ? -1 : 1));
  if (new Set(list.map((s) => dateOf(s.start))).size !== list.length) throw new Error('two shifts on one date');
  return list;
}
const serialize = (list) => JSON.stringify({ app: 'BBT', version: 1, shifts: list }, null, 2);

let shifts = [];
// Some browsers block storage, for example in private windows.
function storageWorks() {
  try { localStorage.setItem(KEY + '.test', '1'); localStorage.removeItem(KEY + '.test'); return true; }
  catch { return false; }
}
function load() {
  if (!storageWorks()) return;
  const text = localStorage.getItem(KEY);
  if (!text) { shifts = []; return; }
  try { shifts = parseShifts(text); }
  catch {
    // Never overwrite data we cannot read: set it aside first.
    localStorage.setItem(KEY + '.unreadable.' + Date.now(), text);
    localStorage.removeItem(KEY);
    shifts = [];
    toast('Saved data could not be read. A copy was set aside; restore your latest backup.');
  }
}
// Read the storage back and compare it with what is on screen.
function isSaved() {
  try { return serialize(parseShifts(localStorage.getItem(KEY))) === serialize(shifts); }
  catch { return false; }
}
function store(entries) {
  const list = entries.map(cleanShift);
  list.sort((a, b) => (a.start < b.start ? -1 : 1));
  try { localStorage.setItem(KEY, serialize(list)); }
  catch { toast('Not saved: the browser refused to store the data.'); return false; }
  shifts = list;
  return true;
}
