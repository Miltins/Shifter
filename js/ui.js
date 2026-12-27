'use strict';

/* ---------- Small UI helpers ---------- */
const $ = (id) => document.getElementById(id);
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
let toastTimer;
function toast(text) {
  $('toast').textContent = text;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 5000);
}
// Resolves to 'yes', 'other' (the optional second action) or false.
function ask(text, action, other) {
  $('confirmText').textContent = text;
  $('confirmYes').textContent = action;
  $('confirmOther').hidden = !other;
  $('confirmOther').textContent = other || '';
  const dialog = $('confirm');
  dialog.returnValue = 'no';
  dialog.showModal();
  return new Promise((done) => dialog.addEventListener('close', () => done(['yes', 'other'].includes(dialog.returnValue) && dialog.returnValue), { once: true }));
}
