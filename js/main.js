'use strict';

/* ---------- Start ---------- */
for (const id of ['startTime', 'endTime']) {
  $(id).append(new Option('Pick', ''));
  for (let m = 0; m < 1440; m += 30) {
    const t = String(Math.floor(m / 60)).padStart(2, '0') + ':' + (m % 60 ? '30' : '00');
    $(id).append(new Option(showTime(t), t));
  }
}
MONTHS.forEach((m, i) => $('monthPick').append(new Option(m, String(i + 1).padStart(2, '0'))));

for (const id of ['startDate', 'startTime', 'endDate', 'endTime']) $(id).addEventListener('change', () => timesChanged(id));
$('hours').addEventListener('input', (e) => { form.manualHours = e.target.value; form.tierUp = false; renderForm(); });
$('salary').addEventListener('input', (e) => { form.manualSalary = e.target.value; renderForm(); });
document.querySelectorAll('[name=tier]').forEach((n) => n.addEventListener('change', () => { form.tierUp = n.value === 'high'; form.manualSalary = null; renderForm(); }));
for (const id of ['nightStart', 'nightEnd', 'away']) $(id).addEventListener('change', (e) => { form[id] = e.target.checked; form.manualSalary = null; renderForm(); });
$('form').addEventListener('submit', saveShift);
$('cancel').addEventListener('click', () => resetForm());
$('remove').addEventListener('click', () => deleteShift(shifts.find((s) => dateOf(s.start) === form.editing)));

$('strip').addEventListener('scroll', calendarScrolled, { passive: true });
$('strip').addEventListener('touchstart', () => { touching = true; }, { passive: true });
for (const type of ['touchend', 'touchcancel']) $('strip').addEventListener(type, () => { touching = false; if (swiping) calendarScrolled(); }, { passive: true });
for (const type of ['wheel', 'touchmove', 'pointerdown', 'keydown']) $('strip').addEventListener(type, () => { swiping = true; }, { passive: true });
new ResizeObserver(() => scrollToMonth(false)).observe($('strip'));
$('calPrev').addEventListener('click', () => goToMonth(cal.month - 1));
$('calNext').addEventListener('click', () => goToMonth(cal.month + 1));
$('calToday').addEventListener('click', () => goToMonth(monthNo(todayDate())));

document.querySelectorAll('[name=period]').forEach((n) => n.addEventListener('change', () => {
  period.type = n.value;
  if (monthNo(period.anchor) !== cal.month) period.anchor = anchorIn(cal.month);   // start from the month on screen
  showPeriod();
}));
$('weekDate').addEventListener('change', (e) => { if (e.target.value >= '2000-01-01') { period.anchor = e.target.value; showPeriod(); } });
const pickMonth = () => { period.anchor = `${$('yearPick').value}-${$('monthPick').value}-01`; showPeriod(); };
$('monthPick').addEventListener('change', pickMonth);
$('yearPick').addEventListener('change', pickMonth);
$('fromDate').addEventListener('change', (e) => { period.from = e.target.value; showPeriod(); });
$('toDate').addEventListener('change', (e) => { period.to = e.target.value; showPeriod(); });
$('prev').addEventListener('click', () => movePeriod(-1));
$('next').addEventListener('click', () => movePeriod(1));
$('today').addEventListener('click', () => { period.anchor = todayDate(); showPeriod(); });
$('backup').addEventListener('click', downloadBackup);
$('restore').addEventListener('click', () => $('restoreFile').click());
$('restoreFile').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) restoreBackup(f); });
window.addEventListener('storage', (e) => { if (e.key === KEY) { load(); renderStats(); renderForm(); } });

load();
renderStats();
resetForm();
