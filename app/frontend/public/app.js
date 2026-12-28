const form = document.querySelector('#add');
const list = document.querySelector('#tasks');
const summary = document.querySelector('#summary');
const empty = document.querySelector('#empty');
const error = document.querySelector('#error');
const subjects = document.querySelector('#subjects');
const filters = document.querySelectorAll('[data-filter]');

let tasks = [];
let filter = 'all';

const isoToday = () => new Date().toLocaleDateString('en-CA');
const readable = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

async function api(path, options = {}) {
  const res = await fetch(`/api/tasks${path}`, {
    headers: { 'content-type': 'application/json' },
    ...options,
  });
  if (res.ok) return res.status === 204 ? null : res.json();
  const body = await res.json().catch(() => ({}));
  throw new Error(body.error || 'The server did not answer. Try again.');
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function row(task) {
  const item = element('li');
  const late = !task.done && task.dueDate < isoToday();
  item.classList.toggle('done', task.done);
  item.classList.toggle('late', late);

  const check = element('input');
  check.type = 'checkbox';
  check.checked = task.done;
  check.setAttribute('aria-label', `Mark "${task.title}" as done`);
  check.addEventListener('change', () =>
    run(() => api(`/${task.id}`, { method: 'PATCH', body: JSON.stringify({ done: check.checked }) })),
  );

  const text = element('div');
  text.append(element('span', 'title', task.title), element('span', 'subject', task.subject));

  const due = element('span', 'due', `${late ? 'Overdue' : 'Due'} ${readable(task.dueDate)}`);

  const remove = element('button', 'remove', 'Delete');
  remove.type = 'button';
  remove.setAttribute('aria-label', `Delete "${task.title}"`);
  remove.addEventListener('click', () => run(() => api(`/${task.id}`, { method: 'DELETE' })));

  item.append(check, text, due, remove);
  return item;
}

function render() {
  const open = tasks.filter((t) => !t.done).length;
  const shown = tasks.filter((t) => filter === 'all' || t.done === (filter === 'done'));

  list.replaceChildren(...shown.map(row));
  summary.textContent = `${open} to do, ${tasks.length - open} done`;
  empty.hidden = shown.length > 0;
  empty.textContent = tasks.length ? 'No tasks here.' : 'No tasks yet. Add your first one above.';
  subjects.replaceChildren(
    ...[...new Set(tasks.map((t) => t.subject))].map((s) => Object.assign(document.createElement('option'), { value: s })),
  );
  filters.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
}

// Runs a change, then reloads the list so the page always matches the database.
async function run(change) {
  error.hidden = true;
  let ok = true;
  try {
    await change();
  } catch (err) {
    ok = false;
    error.textContent = err.message;
    error.hidden = false;
  }
  try {
    tasks = await api('');
    render();
  } catch (err) {
    ok = false;
    summary.textContent = 'Tasks could not be loaded';
    error.textContent = err.message;
    error.hidden = false;
  }
  return ok;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const task = Object.fromEntries(new FormData(form));
  if (await run(() => api('', { method: 'POST', body: JSON.stringify(task) }))) {
    form.elements.title.value = '';
    form.elements.title.focus();
  }
});

filters.forEach((button) =>
  button.addEventListener('click', () => {
    filter = button.dataset.filter;
    render();
  }),
);

form.elements.dueDate.value = isoToday();
await run(async () => {});
