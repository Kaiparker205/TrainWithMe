// Runs once when the Next.js server starts (see next docs: instrumentation.js).
// Schedules the challenge settlement so ended challenges pay out on time,
// even if nobody visits the challenges page.

const SETTLE_INTERVAL_MS = 5 * 60 * 1000; // every 5 minutes

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { settleEndedChallenges } = await import("@/lib/challenges");

  const run = async () => {
    try {
      await settleEndedChallenges();
    } catch (error) {
      console.error("[cron] Challenge settlement error:", error);
    }
  };

  // Catch up on anything that ended while the server was down,
  // without blocking server startup.
  void run();

  setInterval(run, SETTLE_INTERVAL_MS);
  console.log("[cron] Challenge settlement scheduled every 5 minutes");
}
