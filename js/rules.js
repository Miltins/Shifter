'use strict';

/* ---------- Pay rules: change your rates here ----------
   Saved shifts keep the salary they were saved with. */
const TIERS = [
  { upTo: 8, pay: 50 },
  { upTo: 12, pay: 75 },
  { upTo: 16, pay: 100 },
  { upTo: Infinity, pay: 125 },
];
const NIGHT_BONUS = 25;
const AWAY_BONUS = 25;          // per night spent outside Latvia
const NIGHT_END = 6 * 60;       // night runs from 00:00 to 06:00 (in minutes)

/* ---------- Pay calculation ---------- */
function basePay(hours, tierUp) {
  let i = TIERS.findIndex((t) => hours <= t.upTo);
  const boundary = hours === TIERS[i].upTo ? { low: TIERS[i].pay, high: TIERS[i + 1].pay } : null;
  if (boundary && tierUp) i++;
  const from = i ? TIERS[i - 1].upTo : 0, to = TIERS[i].upTo;
  const label = !i ? `Up to ${to} h` : to === Infinity ? `${from} h+` : `${from} to ${to} h`;
  return { pay: TIERS[i].pay, label, boundary };
}
/* One bonus per night (date) the shift works in: it starts, ends or runs right through it.
   Starting exactly at 6:00 or ending exactly at 0:00 only touches the night,
   so those are offered as a choice (startEdge / endEdge) and default to no bonus. */
function nightBonus(start, end, addStart, addEnd) {
  const s = minutesOf(start), e = minutesOf(end);
  const startEdge = s === NIGHT_END, endEdge = e === 0;
  const dates = [];
  const first = dateOf(start), last = dateOf(end), nights = daysBetween(first, last);
  for (let i = 0; i <= nights; i++) {
    const date = addDays(first, i), midnight = ms(date);
    const worked = ms(start) < midnight + NIGHT_END * 60e3 && ms(end) > midnight;
    if (worked || (date === first && startEdge && addStart) || (date === last && endEdge && addEnd)) dates.push(date);
  }
  return { dates, startEdge, endEdge };
}
const shiftHours = (start, end) => (ms(end) - ms(start)) / HOUR;

/* Everything that makes up the salary of one shift.
   hours can differ from the clock time when the user has edited them. */
function calculatePay({ start, end, hours = shiftHours(start, end), tierUp, nightStart, nightEnd, away }) {
  const base = basePay(hours, tierUp);
  const night = nightBonus(start, end, nightStart, nightEnd);
  const salary = base.pay + night.dates.length * NIGHT_BONUS + (away ? AWAY_BONUS : 0);
  return { base, night, salary };
}
