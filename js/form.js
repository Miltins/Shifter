'use strict';

/* ---------- Shift form ---------- */
// editing: date of the shift being edited. manual*: text typed over the calculated value, or null.
let form;
function resetForm(shift, date = todayDate()) {
  form = {
    editing: shift ? dateOf(shift.start) : null,
    tierUp: !!shift?.tierUp, nightStart: !!shift?.nightStart, nightEnd: !!shift?.nightEnd, away: !!shift?.away,
    manualHours: shift?.hoursEdited ? String(shift.hours) : null,
    manualSalary: shift?.salaryEdited ? String(shift.salary) : null,
    lastStart: shift ? dateOf(shift.start) : date,
    endPicked: false, submitted: false,
  };
  $('startDate').value = form.lastStart;
  const worked = shift && !shift.awayOnly;
  $('startTime').value = worked ? timeOf(shift.start) : '';
  $('endTime').value = worked ? timeOf(shift.end) : '';
  $('endDate').value = shift ? dateOf(shift.end) : form.lastStart;
  if (shift) form.endPicked = dateOf(shift.end) !== autoEndDate();
  renderForm();
}
// Show a day in the form: its shift if it has one, otherwise a new shift on that date.
function openDay(date) {
  const shift = shifts.find((s) => dateOf(s.start) === date);
  resetForm(shift, date);
  $('formTitle').scrollIntoView({ block: 'nearest' });
  $('startTime').focus({ preventScroll: true });
}
// An end time at or before the start time means the shift ends the next day.
function autoEndDate() {
  const s = $('startTime').value, e = $('endTime').value;
  return addDays($('startDate').value, s && e && e <= s ? 1 : 0);
}
function timesChanged(source) {
  const startDate = $('startDate').value;
  if (source === 'endDate') form.endPicked = true;
  else if (startDate) {
    if (!form.endPicked) $('endDate').value = autoEndDate();
    else if (source === 'startDate' && $('endDate').value) {
      $('endDate').value = addDays($('endDate').value, daysBetween(form.lastStart, startDate));
    }
  }
  if (startDate) form.lastStart = startDate;
  const hadEdits = form.manualHours !== null || form.manualSalary !== null;
  Object.assign(form, { manualHours: null, manualSalary: null, tierUp: false, nightStart: false, nightEnd: false });
  if (hadEdits) toast('Times changed, so hours and salary were recalculated.');
  renderForm();
}

function evaluate() {
  const startDate = $('startDate').value, startTime = $('startTime').value;
  const endDate = $('endDate').value, endTime = $('endTime').value;
  const taken = shifts.find((s) => dateOf(s.start) === startDate && startDate !== form.editing);
  if (taken) return { note: `${showDate(startDate)} already has ${taken.awayOnly ? 'a night outside Latvia' : 'a shift'}.`, taken };
  if (form.away && startDate >= '2000-01-01' && !startTime && !endTime) {   // away, but no work that day
    const salary = form.manualSalary === null ? AWAY_BONUS : Math.round(Number(form.manualSalary) * 100) / 100;
    const ok = form.manualSalary !== '' && salary >= 0;
    return {
      ready: true, awayOnly: true, start: `${startDate}T00:00`, end: `${startDate}T00:00`, hours: 0, salary, calcSalary: AWAY_BONUS,
      error: ok ? null : 'Enter a salary of 0 or more.', note: 'No shift on this day. Pick times if you worked.',
    };
  }
  if (!startDate || !startTime || !endDate || !endTime) return { missing: 'Pick a start and end date and time.' };

  const start = `${startDate}T${startTime}`, end = `${endDate}T${endTime}`;
  if (!validStamp(start) || !validStamp(end) || startDate < '2000-01-01') return { error: 'Check the dates.' };
  if (ms(end) <= ms(start)) return { error: 'The shift has to end after it starts.' };
  const clash = shifts.find((s) => dateOf(s.start) !== form.editing && overlaps(s, { start, end }));
  if (clash) return { error: `Overlaps the ${showDate(dateOf(clash.start))} shift (${describeTimes(clash)}).` };

  const clockHours = shiftHours(start, end);
  const hours = form.manualHours === null ? clockHours : Number(form.manualHours);
  const hoursOk = hours > 0 && Number.isInteger(hours * 2);
  const { base, night, salary: calcSalary } = calculatePay({ ...form, start, end, hours: hoursOk ? hours : clockHours });
  const salary = form.manualSalary === null ? calcSalary : Math.round(Number(form.manualSalary) * 100) / 100;
  const salaryOk = form.manualSalary === null || (form.manualSalary !== '' && salary >= 0);
  return {
    start, end, clockHours, hours, base, night, calcSalary, salary, ready: true,
    error: !hoursOk ? 'Enter hours in steps of 0.5, for example 7.5.' : !salaryOk ? 'Enter a salary of 0 or more.' : null,
    note: clockHours > 48 ? `This shift is ${hrs(clockHours)} long. Check the end date.` : null,
  };
}

function renderForm() {
  const r = evaluate();
  $('formTitle').textContent = form.editing ? `Edit ${showDate(form.editing, { weekday: true })}` : 'Log a shift';
  $('away').checked = form.away;
  $('awayText').textContent = `Stayed the night outside Latvia: +${euros(AWAY_BONUS)}`;
  $('save').textContent = form.editing ? 'Save changes' : r.awayOnly ? 'Save day' : 'Save shift';
  $('cancel').hidden = $('remove').hidden = !form.editing;

  const text = r.error || r.note || (form.submitted && r.missing);
  $('message').hidden = !text;
  $('message').className = 'message' + (r.error || (!r.note && r.missing) ? ' error' : '');
  $('message').replaceChildren(text || '');
  if (r.taken) $('message').append(el('button', { type: 'button', className: 'link', textContent: 'Edit it', onclick: () => resetForm(r.taken) }));

  $('calculation').hidden = !r.ready;
  if (r.ready) renderCalculation(r);
  markSelectedDay();
  for (const li of $('list').children) li.classList.toggle('editing', li.dataset.date === form.editing);
  return r;
}

const breakdownRow = (name, value) => el('div', {}, el('dt', { textContent: name }), el('dd', { textContent: value }));
function renderCalculation(r) {
  $('hoursField').hidden = !!r.awayOnly;
  const awayRows = form.away ? [breakdownRow('Night outside Latvia', euros(AWAY_BONUS))] : [];
  if (r.awayOnly) {
    for (const id of ['timeline', 'tierChoice', 'nightStartRow', 'nightEndRow']) $(id).hidden = true;
    $('breakdown').replaceChildren(...awayRows);
    renderResult('salary', 'manualSalary', r.calcSalary, euros);
    return;
  }
  renderTimeline(r);
  const { base, night } = r;
  $('tierChoice').hidden = !base.boundary;
  if (base.boundary) {
    $('tierLegend').textContent = `Exactly ${hrs(r.hours)}: choose base pay`;
    $('tierLow').textContent = euros(base.boundary.low);
    $('tierHigh').textContent = euros(base.boundary.high);
    document.querySelector(`[name=tier][value=${form.tierUp ? 'high' : 'low'}]`).checked = true;
  }
  $('nightStartRow').hidden = !night.startEdge;
  $('nightStart').checked = form.nightStart;
  $('nightStartRow').lastElementChild.textContent = `Starts exactly at 6:00: add ${euros(NIGHT_BONUS)} night bonus`;
  $('nightEndRow').hidden = !night.endEdge;
  $('nightEnd').checked = form.nightEnd;
  $('nightEndRow').lastElementChild.textContent = `Ends exactly at 0:00: add ${euros(NIGHT_BONUS)} night bonus`;

  $('breakdown').replaceChildren(
    breakdownRow(`Base pay, ${base.label}`, euros(base.pay)),
    ...night.dates.map((d) => breakdownRow(`Night bonus, ${showDate(d)}`, euros(NIGHT_BONUS))), ...awayRows);

  renderResult('hours', 'manualHours', r.clockHours, hrs);
  renderResult('salary', 'manualSalary', r.calcSalary, euros);
}
function renderResult(id, key, calculated, format) {
  const status = $(id + 'Status');
  if (form[key] === null) {
    $(id).value = calculated;
    status.textContent = 'Calculated';
  } else {
    if ($(id) !== document.activeElement) $(id).value = form[key];
    status.replaceChildren('Edited. ', el('button', {
      type: 'button', className: 'link', textContent: `Use ${format(calculated)}`,
      onclick: () => { form[key] = null; if (id === 'hours') form.tierUp = false; renderForm(); $(id).focus(); },
    }));
  }
}
function renderTimeline(r) {
  const first = dateOf(r.start), t0 = ms(first);
  const days = Math.ceil((ms(r.end) - t0) / DAY), total = days * DAY;
  $('timeline').hidden = days > 7;
  if (days > 7) return;
  const part = (cls, from, to) => {
    const i = el('i', { className: cls });
    i.style.left = (from / total) * 100 + '%';
    if (to) i.style.width = ((to - from) / total) * 100 + '%';
    return i;
  };
  const bar = [], names = [];
  for (let d = 0; d < days; d++) {
    bar.push(part('night', d * DAY, d * DAY + NIGHT_END * 60e3));
    if (d) bar.push(part('midnight', d * DAY));
    names.push(el('span', { textContent: showDate(addDays(first, d)) }));
  }
  bar.push(part('shift', ms(r.start) - t0, ms(r.end) - t0));
  $('bar').replaceChildren(...bar);
  $('days').replaceChildren(...names);
}

function saveShift(event) {
  event.preventDefault();
  load();   // pick up changes made in another tab
  form.submitted = true;
  const r = renderForm();
  if (!r.ready || r.error) return;
  const salaryEdited = form.manualSalary !== null && r.salary !== r.calcSalary;
  const shift = r.awayOnly ? cleanShift({ ...r, salaryEdited }) : {
    start: r.start, end: r.end, hours: r.hours, salary: r.salary,
    hoursEdited: form.manualHours !== null && r.hours !== r.clockHours,
    salaryEdited, away: form.away,
    tierUp: !!r.base.boundary && form.tierUp,
    nightStart: r.night.startEdge && form.nightStart, nightEnd: r.night.endEdge && form.nightEnd,
  };
  if (!store([...shifts.filter((s) => dateOf(s.start) !== form.editing), shift])) return;
  const date = dateOf(shift.start);
  const { from, to } = periodRange();
  if (!(date >= from && date <= to)) {   // make sure the saved shift is visible
    if (period.type === 'custom') period.type = 'month';
    period.anchor = date;
  }
  goToMonth(monthNo(date));
  renderStats();
  resetForm();
  toast(`Saved ${showDate(date)}: ${shift.awayOnly ? 'night outside Latvia' : hrs(shift.hours)}, ${euros(shift.salary)}`);
}

async function deleteShift(shift) {
  const date = dateOf(shift.start);
  if (!await ask(`Delete the ${shift.awayOnly ? 'night outside Latvia' : 'shift'} on ${showDate(date, { weekday: true, year: true })}?`, 'Delete')) return;
  load();
  if (!store(shifts.filter((s) => dateOf(s.start) !== date))) return;
  renderStats();
  if (form.editing === date) resetForm(); else renderForm();
  toast(`Deleted ${showDate(date)}`);
}
