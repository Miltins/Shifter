'use strict';

/* ---------- Summary ---------- */
const period = { type: 'month', anchor: todayDate(), from: todayDate().slice(0, 8) + '01', to: todayDate() };
function periodRange() {
  const a = period.anchor, y = a.slice(0, 4);
  if (period.type === 'week') {   // Monday to Sunday
    const from = addDays(a, -((new Date(ms(a)).getUTCDay() + 6) % 7));
    return { from, to: addDays(from, 6) };
  }
  if (period.type === 'month') return { from: a.slice(0, 8) + '01', to: isoDate(Date.UTC(+y, +a.slice(5, 7), 0)) };
  if (period.type === 'year') return { from: y + '-01-01', to: y + '-12-31' };
  return { from: period.from, to: period.to };
}
// Update the summary after the period changed, and bring it into view in the calendar.
function showPeriod() {
  renderStats();
  const { from, to } = periodRange();
  if (!from || !to || from > to) return;
  if (cal.month < monthNo(from) || cal.month > monthNo(to) || period.type === 'week') {
    goToMonth(monthNo(period.type === 'custom' ? from : period.anchor));
  }
}
function movePeriod(step) {
  if (period.type === 'week') period.anchor = addDays(period.anchor, step * 7);
  else {
    const months = step * (period.type === 'year' ? 12 : 1);
    period.anchor = isoDate(Date.UTC(+period.anchor.slice(0, 4), +period.anchor.slice(5, 7) - 1 + months, 1));
  }
  showPeriod();
}
const describeTimes = (s) => {
  if (s.awayOnly) return 'No shift';
  const span = daysBetween(dateOf(s.start), dateOf(s.end));
  return `${showTime(timeOf(s.start))} to ${span ? showDate(dateOf(s.end)) + ', ' : ''}${showTime(timeOf(s.end))}`;
};
function renderStats() {
  // Nothing to show before the calendar starts.
  if (monthNo(period.anchor) < firstMonth()) period.anchor = monthStart(firstMonth());
  const { type, anchor } = period;
  document.querySelector(`[name=period][value=${type}]`).checked = true;
  document.querySelectorAll('[data-for]').forEach((n) => { n.hidden = !n.dataset.for.split(' ').includes(type); });
  $('weekDate').value = anchor;
  $('monthPick').value = anchor.slice(5, 7);
  const firstYear = Math.floor(firstMonth() / 12), lastYear = Math.floor(lastMonth() / 12);
  const options = [];
  for (let y = lastYear; y >= firstYear; y--) options.push(new Option(y, y));
  $('yearPick').replaceChildren(...options);
  $('yearPick').value = +anchor.slice(0, 4);
  $('fromDate').value = period.from;
  $('toDate').value = period.to;

  const { from, to } = periodRange();
  const bad = !from || !to || from > to;
  const list = bad ? [] : shifts.filter((s) => dateOf(s.start) >= from && dateOf(s.start) <= to).reverse();
  $('range').textContent = bad ? 'Pick a From date that is on or before the To date.' :
    type === 'month' ? `${MONTHS[+from.slice(5, 7) - 1]} ${from.slice(0, 4)}` :
    type === 'year' ? from.slice(0, 4) :
    `${showDate(from, { year: from.slice(0, 4) !== to.slice(0, 4) })} to ${showDate(to, { year: true })}`;
  const hours = list.reduce((n, s) => n + s.hours, 0);
  const salary = list.reduce((n, s) => n + Math.round(s.salary * 100), 0) / 100;
  $('totalHours').textContent = hrs(hours);
  $('totalSalary').textContent = euros(salary);
  $('hourlyAverage').textContent = hours ? `${euros(salary / hours)} per hour` : '';
  // Days without a shift count as not worked once they are over; today and later are still open.
  const worked = list.filter((s) => !s.awayOnly), nights = list.filter((s) => s.away).length;
  const today = todayDate();
  const openFrom = from > today ? from : today;
  const ahead = bad || openFrom > to ? 0 : daysBetween(openFrom, to) + 1 - worked.filter((s) => dateOf(s.start) >= openFrom).length;
  $('daysWorked').textContent = number(worked.length);
  $('nightsAway').textContent = nights ? `${number(nights)} ${nights === 1 ? 'night' : 'nights'} outside Latvia` : '';
  $('daysOff').textContent = number(bad ? 0 : daysBetween(from, to) + 1 - worked.length - ahead);
  $('daysAhead').textContent = ahead ? `${number(ahead)} more still open (today or later)` : '';
  renderCalendar();

  $('list').replaceChildren(...list.map((s) => {
    const date = dateOf(s.start), name = showDate(date);
    const value = (text, edited) => el('div', { className: 'num' }, el('b', { textContent: text }), ...(edited ? [el('span', { className: 'tag', textContent: 'edited' })] : []));
    const li = el('li', { className: form?.editing === date ? 'editing' : '' },
      el('div', {}, el('div', { className: 'when', textContent: showDate(date, { weekday: true }) }), el('div', { className: 'times', textContent: describeTimes(s) + (s.away ? ', night outside Latvia' : '') })),
      value(hrs(s.hours), s.hoursEdited), value(euros(s.salary), s.salaryEdited),
      el('div', { className: 'buttons' },
        el('button', { type: 'button', className: 'small', textContent: 'Edit', ariaLabel: `Edit ${name}`, onclick: () => openDay(date) }),
        el('button', { type: 'button', className: 'small', textContent: 'Delete', ariaLabel: `Delete ${name}`, onclick: () => deleteShift(s) })));
    li.dataset.date = date;
    return li;
  }));
  $('empty').hidden = bad || list.length > 0;
  $('empty').textContent = shifts.length ? 'No shifts in this period.' : 'No shifts yet. Log your first one and it will show up here.';
  renderSaveStatus();
}
// Tell the user what is really in the browser's storage, not just what is on screen.
function renderSaveStatus() {
  const works = storageWorks();
  const saved = works && isSaved();
  const days = `${number(shifts.length)} ${shifts.length === 1 ? 'day' : 'days'}`;
  $('saveStatus').className = !works || (shifts.length && !saved) ? 'error' : '';
  $('saveStatus').textContent = !works ? 'This browser is blocking storage, so nothing will be saved.' :
    !shifts.length ? 'Shifts are saved automatically' :
    saved ? `✓ ${days} saved` : 'Not saved. Download a copy to keep your shifts.';
  const last = works && localStorage.getItem(BACKUP_KEY);
  $('backupInfo').textContent = 'Your shifts stay in this browser and are here next time you open Shifter. A downloaded copy is optional, in case browser data gets cleared. ' +
    (last ? `Last copy: ${showDate(last, { year: true })}.` : '');
}
