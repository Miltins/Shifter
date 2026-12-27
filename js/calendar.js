'use strict';

/* ---------- Calendar ----------
   A strip of month pages that scrolls sideways. Months are counted as year * 12 + month,
   and only the pages near the visible one are filled in. */
const monthNo = (date) => +date.slice(0, 4) * 12 + +date.slice(5, 7) - 1;
const monthStart = (no) => isoDate(Date.UTC(Math.floor(no / 12), no % 12, 1));
const cal = { month: monthNo(todayDate()), first: 0, count: 0 };
const pageWidth = () => $('strip').getBoundingClientRect().width || 1;

// The calendar starts at the first logged month (or a year back while there is little data)
// and ends in December of next year.
function firstMonth() {
  const yearBack = monthNo(todayDate()) - 12;
  return shifts.length ? Math.min(monthNo(shifts[0].start), yearBack) : yearBack;
}
function lastMonth() {
  const latest = Math.max(monthNo(todayDate()), monthNo(period.anchor), cal.month, ...shifts.map((s) => monthNo(s.start)));
  return (Math.floor(latest / 12) + 1) * 12 + 11;
}
function renderCalendar() {
  const first = firstMonth(), count = lastMonth() - first + 1;
  cal.month = Math.max(cal.month, first);
  if (cal.first !== first || cal.count !== count) {
    Object.assign(cal, { first, count });
    $('strip').replaceChildren(...Array.from({ length: count }, () => el('div', { className: 'month' })));
    scrollToMonth(false);
  }
  for (const page of $('strip').children) page.replaceChildren();
  fillPages(cal.month);
}
function scrollToMonth(smooth) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('strip').scrollTo({ left: (cal.month - cal.first) * pageWidth(), behavior: smooth && !calm ? 'smooth' : 'instant' });
}
function goToMonth(no) {
  no = Math.max(no, firstMonth());
  const near = Math.abs(no - cal.month) === 1;
  cal.month = no;
  swiping = false;
  renderCalendar();
  scrollToMonth(near);
}
function fillPages(month) {
  $('calTitle').textContent = `${MONTHS[month % 12]} ${Math.floor(month / 12)}`;
  const byDate = new Map(shifts.map((s) => [dateOf(s.start), s]));
  const { from, to } = periodRange(), today = todayDate();
  const dim = from && to && from <= to;
  for (let no = month - 2; no <= month + 2; no++) {
    const page = $('strip').children[no - cal.first];
    if (!page) continue;
    page.inert = no !== month;
    if (page.firstChild) continue;
    const start = monthStart(no), length = daysBetween(start, monthStart(no + 1));
    const blanks = (new Date(ms(start)).getUTCDay() + 6) % 7;
    const cells = [];
    for (let i = 0; i < 42; i++) {   // always six rows, so the height never jumps
      if (i < blanks || i >= blanks + length) { cells.push(el('span')); continue; }
      const date = addDays(start, i - blanks), shift = byDate.get(date);
      const cell = el('button', {
        type: 'button',
        className: ['day', shift ? (shift.awayOnly ? 'away-only' : 'worked') : date >= today && 'future', date === today && 'today', dim && (date < from || date > to) && 'outside'].filter(Boolean).join(' '),
        ariaLabel: `${showDate(date, { weekday: true })}: ` + (shift ? `${shift.awayOnly ? 'no shift' : 'worked ' + hrs(shift.hours)}, ${euros(shift.salary)}${shift.away ? ', night outside Latvia' : ''}` : 'no shift, add one'),
        onclick: () => openDay(date),
      }, el('span', { className: 'no', textContent: i - blanks + 1 }));
      if (shift?.away) cell.firstChild.append(el('span', { className: 'plane', textContent: '✈\uFE0E' }));
      if (shift) cell.append(...(shift.awayOnly ? [] : [el('small', { textContent: hrs(shift.hours) })]), el('small', { textContent: euros(shift.salary) }));
      cell.dataset.date = date;
      cells.push(cell);
    }
    page.replaceChildren(...cells);
  }
  markSelectedDay();
}
function markSelectedDay() {
  const date = $('startDate').value;
  for (const cell of $('strip').querySelectorAll('.day')) cell.classList.toggle('selected', cell.dataset.date === date);
}
const monthInView = () => cal.first + Math.min(cal.count - 1, Math.max(0, Math.round($('strip').scrollLeft / pageWidth())));
// swiping: the person is scrolling, not the browser adjusting the layout. touching: finger still down.
let settleTimer, swiping = false, touching = false;
function calendarScrolled() {
  if (swiping) fillPages(monthInView());
  clearTimeout(settleTimer);
  settleTimer = setTimeout(calendarSettled, 150);
}
function calendarSettled() {
  if (touching) return;   // lifting the finger starts the timer again
  if (swiping) cal.month = monthInView();
  else if (Math.abs($('strip').scrollLeft - (cal.month - cal.first) * pageWidth()) > 2) scrollToMonth(false);
  swiping = false;
  // With "Month" selected, the summary follows the calendar.
  if (period.type === 'month' && monthNo(period.anchor) !== cal.month) { period.anchor = anchorIn(cal.month); renderStats(); }
}
const anchorIn = (month) => (month === monthNo(todayDate()) ? todayDate() : monthStart(month));
