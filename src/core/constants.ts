/** Game logic runs at a fixed 10 ticks per second, independent of rendering. */
export const TICKS_PER_SECOND = 10;
export const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/**
 * Base limit of offline production: 2 hours. It is a stat (Stats.offlineCapSeconds),
 * so an upgrade such as the No-break (v0.4) can raise it in its applyStats.
 */
export const OFFLINE_CAP_SECONDS = 2 * 60 * 60;

/** Shorter absences are credited silently, without the printed report. */
export const OFFLINE_REPORT_MIN_SECONDS = 60;

/** Autosave period. The game also saves when the tab is hidden or closed. */
export const AUTOSAVE_SECONDS = 10;

/** Minimum instructions gained per click on the clock crystal. */
export const CLICK_GAIN = 1;

/**
 * Clicking stays useful all game: a click is worth this many seconds of
 * production when that beats CLICK_GAIN (5 clicks/s ≈ +50% production).
 */
export const CLICK_PRODUCTION_SECONDS = 0.1;
