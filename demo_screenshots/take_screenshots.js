/**
 * Aegis Medical Digital Twin — Automated Demo Screenshot Script
 * Uses Playwright to capture each step of the demo workflow.
 * Run: node take_screenshots.js
 */

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE_URL = 'http://localhost:5173';
const API_URL  = 'http://localhost:8000';
const OUT_DIR  = path.join(__dirname);

// Ensure output dir exists
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function shot(page, name, label) {
  const file = path.join(OUT_DIR, `${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  console.log(`✅ ${label} → ${file}`);
  return file;
}

(async () => {
  const browser = await chromium.launch({
    headless: false,   // visible so you can watch it happen
    slowMo: 300,
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });

  const page = await context.newPage();

  // ─────────────────────────────────────────────────────────────
  // STEP 01 — Login screen
  // ─────────────────────────────────────────────────────────────
  console.log('\n📸 Step 01: Login Screen');
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await sleep(1500);
  await shot(page, 'step_01_login', 'Login Screen');

  // ─────────────────────────────────────────────────────────────
  // STEP 02 — Patient Dashboard
  // ─────────────────────────────────────────────────────────────
  console.log('\n📸 Step 02: Patient Dashboard');
  // Try demo-login button first; fall back to finding a button with "Patient 1" text
  const patientBtn = page.locator('button', { hasText: /patient\s*1/i }).first();
  if (await patientBtn.isVisible()) {
    await patientBtn.click();
  } else {
    // Manual login
    await page.fill('input[name="username"], input[placeholder*="user" i]', 'patient1');
    await page.fill('input[type="password"]', 'patient123');
    await page.click('button[type="submit"]');
  }
  await page.waitForURL(/dashboard|patient|home/i, { timeout: 10000 }).catch(() => {});
  await sleep(2000);
  await shot(page, 'step_02_patient_dashboard', 'Patient Dashboard');

  // ─────────────────────────────────────────────────────────────
  // STEP 03 — Submit Glucose Event (form visible)
  // ─────────────────────────────────────────────────────────────
  console.log('\n📸 Step 03: Submit Glucose Event Form');
  // Open the event panel if it's behind a button
  const submitEventBtn = page.locator('button', { hasText: /submit|add event|glucose/i }).first();
  if (await submitEventBtn.isVisible()) await submitEventBtn.click();
  await sleep(800);

  // Fill in glucose fields
  const glucoseInput = page.locator('input[name="glucose"], input[placeholder*="glucose" i], input[id*="glucose" i]').first();
  const insulinInput = page.locator('input[name="insulin"], input[placeholder*="insulin" i], input[id*="insulin" i]').first();
  const carbsInput   = page.locator('input[name="carbs"],   input[placeholder*="carb" i],   input[id*="carb" i]').first();

  if (await glucoseInput.isVisible()) await glucoseInput.fill('180');
  if (await insulinInput.isVisible()) await insulinInput.fill('4');
  if (await carbsInput.isVisible())   await carbsInput.fill('60');

  await sleep(800);
  await shot(page, 'step_03_submit_event_form', 'Submit Glucose Event Form');

  // ─────────────────────────────────────────────────────────────
  // STEP 04 — After submission: Twin state + Agent activity
  // ─────────────────────────────────────────────────────────────
  console.log('\n📸 Step 04: Agent Pipeline Firing');
  const submitBtn = page.locator('button[type="submit"], button', { hasText: /submit|send|log/i }).first();
  if (await submitBtn.isVisible()) await submitBtn.click();
  await sleep(3000);  // wait for agents to process
  await shot(page, 'step_04_agent_pipeline', 'Agent Pipeline + Twin State Updated');

  // ─────────────────────────────────────────────────────────────
  // STEP 05 — Simulation Panel (form)
  // ─────────────────────────────────────────────────────────────
  console.log('\n📸 Step 05: Insulin Simulation Panel');
  const simBtn = page.locator('button, a', { hasText: /simulat/i }).first();
  if (await simBtn.isVisible()) await simBtn.click();
  await sleep(1000);

  const insulinAdjInput = page.locator('input[name*="insulin"], input[placeholder*="adjust" i], input[id*="adjust" i]').first();
  if (await insulinAdjInput.isVisible()) await insulinAdjInput.fill('2.0');

  await sleep(800);
  await shot(page, 'step_05_simulation_form', 'Simulation Panel - What If Form');

  // ─────────────────────────────────────────────────────────────
  // STEP 06 — Simulation Results + NL Explanation
  // ─────────────────────────────────────────────────────────────
  console.log('\n📸 Step 06: Simulation Results');
  const runSimBtn = page.locator('button', { hasText: /run|simulat|predict/i }).first();
  if (await runSimBtn.isVisible()) await runSimBtn.click();
  await sleep(3000);
  await shot(page, 'step_06_simulation_results', 'Simulation Results + NL Explanation');

  // ─────────────────────────────────────────────────────────────
  // STEP 07 — Doctor Dashboard
  // ─────────────────────────────────────────────────────────────
  console.log('\n📸 Step 07: Doctor Dashboard');
  // Logout
  const logoutBtn = page.locator('button, a', { hasText: /logout|sign out/i }).first();
  if (await logoutBtn.isVisible()) await logoutBtn.click();
  await sleep(1000);

  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  const doctorBtn = page.locator('button', { hasText: /doctor/i }).first();
  if (await doctorBtn.isVisible()) {
    await doctorBtn.click();
  } else {
    await page.fill('input[name="username"], input[placeholder*="user" i]', 'doctor');
    await page.fill('input[type="password"]', 'doctor123');
    await page.click('button[type="submit"]');
  }
  await page.waitForURL(/dashboard|doctor|home/i, { timeout: 10000 }).catch(() => {});
  await sleep(2000);
  await shot(page, 'step_07_doctor_dashboard', 'Doctor Dashboard');

  // ─────────────────────────────────────────────────────────────
  // STEP 08 — Admin Dashboard
  // ─────────────────────────────────────────────────────────────
  console.log('\n📸 Step 08: Admin Dashboard');
  const logoutBtn2 = page.locator('button, a', { hasText: /logout|sign out/i }).first();
  if (await logoutBtn2.isVisible()) await logoutBtn2.click();
  await sleep(1000);

  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  const adminBtn = page.locator('button', { hasText: /admin/i }).first();
  if (await adminBtn.isVisible()) {
    await adminBtn.click();
  } else {
    await page.fill('input[name="username"], input[placeholder*="user" i]', 'admin');
    await page.fill('input[type="password"]', 'admin123');
    await page.click('button[type="submit"]');
  }
  await page.waitForURL(/dashboard|admin|home/i, { timeout: 10000 }).catch(() => {});
  await sleep(2000);
  await shot(page, 'step_08_admin_dashboard', 'Admin System Health Dashboard');

  // ─────────────────────────────────────────────────────────────
  // STEP 09 — Swagger API Docs
  // ─────────────────────────────────────────────────────────────
  console.log('\n📸 Step 09: Swagger API Docs');
  await page.goto(`${API_URL}/docs`, { waitUntil: 'networkidle' });
  await sleep(2000);
  // Expand a couple of key endpoints for visual richness
  const firstEndpoint = page.locator('.opblock').first();
  if (await firstEndpoint.isVisible()) await firstEndpoint.click();
  await sleep(800);
  await shot(page, 'step_09_swagger_docs', 'FastAPI Swagger UI');

  // ─────────────────────────────────────────────────────────────
  // Done
  // ─────────────────────────────────────────────────────────────
  console.log('\n🎉 All screenshots captured!');
  console.log(`📁 Saved to: ${OUT_DIR}`);
  console.log('\nNext step: run make_video.js to stitch into MP4');

  await browser.close();
})();
