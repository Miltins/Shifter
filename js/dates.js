'use strict';

/* ---------- Dates ----------
   Shifts are stored as plain clock times ("2026-12-01T08:30"). Calculating in
   UTC means clock changes (summer/winter time) never alter a shift's length. */
const HOUR = 3600e3, DAY = 24 * HOUR;
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const WEEKDAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const ms = (stamp) => Date.parse(stamp.length === 10 ? stamp + 'T00:00Z' : stamp + 'Z');
const dateOf = (stamp) => stamp.slice(0, 10);
const timeOf = (stamp) => stamp.slice(11);
const minutesOf = (stamp) => Number(stamp.slice(11, 13)) * 60 + Number(stamp.slice(14, 16));
const isoDate = (t) => new Date(t).toISOString().slice(0, 10);
const addDays = (date, n) => isoDate(ms(date) + n * DAY);
const daysBetween = (a, b) => Math.round((ms(b) - ms(a)) / DAY);
const todayDate = () => { const d = new Date(); return isoDate(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); };
const showTime = (time) => time.replace(/^0/, '');
function showDate(date, { weekday = false, year = false } = {}) {
  const d = new Date(ms(date));
  return (weekday ? WEEKDAYS[d.getUTCDay()] + ', ' : '') + MONTHS[d.getUTCMonth()].slice(0, 3) + ' ' + d.getUTCDate() +
    (year ? ', ' + d.getUTCFullYear() : '');
}
const number = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
const euros = (n) => n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €';
const hrs = (n) => number(n) + ' h';
