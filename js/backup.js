'use strict';

/* ---------- Backup ---------- */
function downloadBackup() {
  const url = URL.createObjectURL(new Blob([serialize(shifts)], { type: 'application/json' }));
  el('a', { href: url, download: `Shifter-backup-${todayDate()}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  localStorage.setItem(BACKUP_KEY, todayDate());
  renderStats();
}
async function restoreBackup(file) {
  let list;
  try { list = parseShifts(await file.text()); }
  catch { toast('That file is not a valid Shifter backup. Nothing was changed.'); return; }
  let text = `Restored ${list.length} shift(s)`;
  if (shifts.length) {
    const answer = await ask(`This file has ${list.length} shift(s) and you have ${shifts.length} saved. Add only the days you are missing, or replace everything you have saved?`, 'Replace all', 'Add missing days');
    if (!answer) return;
    load();
    if (answer === 'other') {   // your saved shifts win over the file
      const mine = shifts;
      const added = list.filter((s) => !mine.some((m) => dateOf(m.start) === dateOf(s.start) || overlaps(m, s)));
      text = `Added ${added.length} shift(s), skipped ${list.length - added.length} that clash with saved ones`;
      list = [...mine, ...added];
    }
  }
  if (!store(list)) return;
  if (list.length) { period.type = 'month'; period.anchor = dateOf(list[list.length - 1].start); }
  showPeriod();
  resetForm();
  toast(text);
}
