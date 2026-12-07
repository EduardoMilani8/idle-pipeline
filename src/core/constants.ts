/** Game logic runs at a fixed 10 ticks per second, independent of rendering. */
export const TICKS_PER_SECOND = 10;
export const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** Offline production is credited for at most 2 hours (raised by No-break in v0.4). */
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
