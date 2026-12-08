import { chromium } from '/tmp/crm-video-tools/node_modules/playwright/index.mjs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdir, readdir, rename, rm } from 'node:fs/promises';

const root = dirname(fileURLToPath(import.meta.url));
const captureDir = join(root, 'recording-temp');
await rm(captureDir, { recursive: true, force: true });
await mkdir(captureDir, { recursive: true });
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-crash-reporter', '--disable-breakpad', '--disable-dev-shm-usage']
});
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 1,
  recordVideo: { dir: captureDir, size: { width: 1920, height: 1080 } }
});
const page = await context.newPage();
page.setDefaultTimeout(12000);
page.on('console', message => { if (message.type() === 'error') console.error('BROWSER', message.text()); });
page.on('pageerror', error => console.error('PAGE', error.message));
await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });

// Real self-registration with fictional test details, followed by a separate real login.
await page.getByRole('button', { name: 'Создать аккаунт' }).click();
await page.waitForTimeout(1000);
await page.locator('#register-email').fill('studio@northstar.example');
await page.getByPlaceholder('Enter your username').fill('Northstar Studio');
await page.getByPlaceholder('Create a password').fill('NorthstarDemo26');
await page.waitForTimeout(900);
await page.getByRole('button', { name: /Create account/ }).click();
await page.getByRole('heading', { name: /Good morning/ }).waitFor();
await page.addStyleTag({ content: '.storage-link{display:none!important}' });
await page.waitForTimeout(2000);
await page.getByRole('button', { name: 'Logout' }).click();
await page.getByRole('button', { name: /Войти в CRM/ }).waitFor();
await page.waitForTimeout(900);
await page.locator('#login-username').fill('Northstar Studio');
await page.locator('#login-email').fill('studio@northstar.example');
await page.locator('input[type="password"]').fill('NorthstarDemo26');
await page.waitForTimeout(800);
await page.getByRole('button', { name: /Войти в CRM/ }).click();
await page.getByRole('heading', { name: /Good morning/ }).waitFor();
await page.addStyleTag({ content: '.storage-link{display:none!important}' });
await page.waitForTimeout(2500);

// Customers (the implemented section is named Clients in this app).
await page.locator('.sidebar-link').filter({ hasText: 'Clients' }).click();
await page.getByRole('heading', { name: 'Clients', exact: true }).waitFor();
await page.waitForTimeout(1300);
await page.getByRole('button', { name: /Add client/ }).first().click();
const clientModal = page.locator('.client-modal').filter({ has: page.getByRole('heading', { name: 'Add new client' }) });
await clientModal.locator('input').nth(0).fill('Avery Morgan');
await clientModal.locator('input').nth(1).fill('Juniper Systems');
await clientModal.locator('input').nth(2).fill('avery@juniper.example');
await page.waitForTimeout(900);
await clientModal.getByRole('button', { name: 'Add client', exact: true }).click();
await page.locator('.clients-table').getByText('Avery Morgan', { exact: true }).waitFor();
await page.waitForTimeout(2000);

// Create a project and open its actual details view.
await page.locator('.sidebar-link').filter({ hasText: 'Projects' }).click();
await page.getByRole('heading', { name: 'Projects', exact: true }).waitFor();
await page.waitForTimeout(1500);
await page.getByRole('button', { name: /New project/ }).click();
await page.locator('#project-title').fill('Client portal refresh');
await page.locator('#project-description').fill('Clarify onboarding and launch milestones.');
await page.locator('#project-status').selectOption({ label: 'In progress' });
await page.locator('#project-due-date').fill('2027-01-15');
await page.locator('#project-clients').selectOption({ label: 'Avery Morgan' });
await page.waitForTimeout(900);
await page.getByRole('button', { name: 'Create project', exact: true }).click();
const projectCard = page.locator('.project-card').filter({ hasText: 'Client portal refresh' });
await projectCard.waitFor();
await page.waitForTimeout(1500);
await projectCard.getByRole('button', { name: /View project/ }).click();
await page.locator('.project-details-modal').getByRole('heading', { name: 'Client portal refresh', exact: true }).waitFor();
await page.waitForTimeout(2300);
await page.locator('.project-details-modal').getByRole('button', { name: 'Close', exact: true }).click();

// Create a task, show it in the list, then open its real edit/details form.
await page.locator('.sidebar-link').filter({ hasText: 'Tasks' }).click();
await page.getByRole('heading', { name: 'Tasks', exact: true }).waitFor();
await page.waitForTimeout(1300);
await page.getByRole('button', { name: /New task/ }).click();
await page.locator('#new-task-title').fill('Review onboarding flow');
await page.locator('#new-task-description').fill('Confirm milestones and hand-off notes.');
await page.locator('#task-clients').selectOption({ label: 'Avery Morgan' });
await page.locator('#new-task-status').selectOption({ label: 'In progress' });
await page.locator('#new-task-due').fill('2026-12-18');
await page.waitForTimeout(800);
await page.getByRole('button', { name: 'Create task', exact: true }).click();
const taskRow = page.locator('.tasks-table tbody tr').filter({ hasText: 'Review onboarding flow' });
await taskRow.waitFor();
await page.waitForTimeout(2000);
await taskRow.getByRole('button', { name: 'Edit', exact: true }).click();
await page.getByRole('heading', { name: 'Edit task', exact: true }).waitFor();
await page.waitForTimeout(2000);
await page.getByRole('button', { name: 'Cancel', exact: true }).click();

// Finance: overview, create and review an invoice, then create and review an expense.
await page.locator('.sidebar-link').filter({ hasText: 'Finance' }).click();
await page.getByRole('heading', { name: 'Finance', exact: true }).waitFor();
await page.waitForTimeout(2500);
await page.locator('#finance-invoices').scrollIntoViewIfNeeded();
await page.waitForTimeout(1000);
await page.locator('#finance-invoices').getByRole('button', { name: /Add invoice/ }).click();
const invoiceForm = page.locator('.finance-inline-form').first();
await invoiceForm.locator('input').nth(0).fill('INV-2026-120');
await invoiceForm.locator('input').nth(1).fill('18400');
await invoiceForm.locator('input').nth(2).fill('2026-12-01');
await invoiceForm.locator('input').nth(3).fill('2026-12-15');
await page.waitForTimeout(800);
await invoiceForm.getByRole('button', { name: 'Save invoice', exact: true }).click();
await page.locator('#finance-invoices').getByText('INV-2026-120', { exact: true }).waitFor();
await page.waitForTimeout(1800);
await page.locator('#finance-expenses').scrollIntoViewIfNeeded();
await page.waitForTimeout(1000);
await page.locator('#finance-expenses').getByRole('button', { name: /Add expense/ }).click();
const expenseForm = page.locator('#finance-expenses .finance-inline-form');
await expenseForm.locator('input').nth(0).fill('Cloud hosting');
await expenseForm.locator('input').nth(1).fill('480');
await expenseForm.locator('select').selectOption({ label: 'Hosting' });
await expenseForm.locator('input[type="date"]').fill('2026-12-05');
await page.waitForTimeout(800);
await expenseForm.getByRole('button', { name: 'Save expense', exact: true }).click();
await page.locator('#finance-expenses').getByText('Cloud hosting', { exact: true }).waitFor();
await page.waitForTimeout(2400);
await page.locator('.sidebar-link').filter({ hasText: 'Dashboard' }).click();
await page.getByRole('heading', { name: /Good morning/ }).waitFor();
await page.waitForTimeout(2000);
await page.screenshot({ path: join(root, 'dashboard-proof.png') });
await context.close();
await browser.close();
const captures = (await readdir(captureDir)).filter(name => name.endsWith('.webm'));
if (captures.length !== 1) throw new Error(`Expected one Playwright recording, found ${captures.length}`);
await rm(join(root, 'screen-recording.webm'), { force: true });
await rename(join(captureDir, captures[0]), join(root, 'screen-recording.webm'));
console.log('Recording complete.');
