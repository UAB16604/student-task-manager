const { test, expect } = require('@playwright/test');

// Every test makes its own uniquely named task, so runs never disturb each other.
const unique = (name) => `${name} ${Date.now()}`;
const item = (page, title) => page.getByRole('listitem').filter({ hasText: title });

async function addTask(page, title, { subject = 'DevOps', due = '2027-06-30' } = {}) {
  await page.getByLabel('Task', { exact: true }).fill(title);
  await page.getByLabel('Subject').fill(subject);
  await page.getByLabel('Due date').fill(due);
  await page.getByRole('button', { name: 'Add task' }).click();
  await expect(item(page, title)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#summary')).toContainText('to do');
});

test('page loads with the title and the form', async ({ page }) => {
  await expect(page).toHaveTitle('Student Task Manager');
  await expect(page.getByRole('button', { name: 'Add task' })).toBeVisible();
});

test('a new task shows its subject and due date', async ({ page }) => {
  const title = unique('Write report');
  await addTask(page, title);
  await expect(item(page, title)).toContainText('DevOps');
  await expect(item(page, title)).toContainText('Due 30 Jun 2027');
  await page.screenshot({ path: 'results/task-added.png' });
});

test('a finished task stays finished after a reload', async ({ page }) => {
  const title = unique('Revise notes');
  await addTask(page, title);
  await item(page, title).getByRole('checkbox').check();
  await expect(item(page, title)).toHaveClass(/done/);
  await page.reload();
  await expect(item(page, title).getByRole('checkbox')).toBeChecked();
});

test('a task can be deleted', async ({ page }) => {
  const title = unique('Old task');
  await addTask(page, title);
  await item(page, title).getByRole('button', { name: /Delete/ }).click();
  await expect(item(page, title)).toHaveCount(0);
});

test('the filters show only matching tasks', async ({ page }) => {
  const title = unique('Filter me');
  await addTask(page, title);
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(item(page, title)).toHaveCount(0);
  await page.getByRole('button', { name: 'To do', exact: true }).click();
  await expect(item(page, title)).toBeVisible();
});
