'use strict';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function cleanText(value, max) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text.length > 0 && text.length <= max ? text : null;
}

function isRealDate(value) {
  if (typeof value !== 'string' || !DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

// Turns a request body into a new task, or returns the reason it is not valid.
function parseTask(body) {
  const title = cleanText(body?.title, 120);
  if (!title) return { error: 'Title is required (120 characters at most).' };

  const subject = cleanText(body.subject, 40);
  if (!subject) return { error: 'Subject is required (40 characters at most).' };

  if (!isRealDate(body.dueDate)) return { error: 'Due date must look like 2026-12-31.' };

  return { task: { title, subject, dueDate: body.dueDate, done: false } };
}

module.exports = { parseTask };
