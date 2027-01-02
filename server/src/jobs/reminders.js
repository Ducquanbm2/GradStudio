import { pool } from '../db/pool.js';
import { sendDueReminders } from '../services/reminderService.js';

async function main() {
  try {
    const summary = await sendDueReminders();
    console.log(
      `[reminders] Checked ${summary.checked} due reminder(s): sent=${summary.sent}, failed=${summary.failed}`,
    );
  } catch (err) {
    console.error('[reminders] Fatal error while processing reminders:', err?.message || err);
    process.exitCode = 1;
  } finally {
    await pool.end().catch(() => {});
  }
}

await main();
