/**
 * The Shop – where a shop's own Apps Script services come from.
 *
 * The server code lives in ONE shared Apps Script library ("The Shop – Server"), kept in step with GitHub. Each shop's
 * sheet holds only a small stub (backend/stub/Stub.gs) that calls init() with its own script properties, cache, lock
 * and ScriptApp, then hands the request to the library. Those four must be the SHOP's: a library's own properties and
 * triggers are shared by every shop that uses it, so secrets, payroll markers and triggers would leak between shops.
 *
 * When these files are pasted straight into a sheet (the old way), init() is never called and everything falls back
 * to that sheet's own services, so both ways keep working.
 */
var HOST_ = null;
/** Called by the stub before anything else: { props, cache, lock, app } – functions returning the shop's services. */
function init(host) {
  HOST_ = host || null;
  MEMO_ = {};
}
const PROPS_ = () => (HOST_ ? HOST_.props() : PropertiesService.getScriptProperties());
const CACHE_ = () => (HOST_ ? HOST_.cache() : CacheService.getScriptCache());
const LOCK_ = () => (HOST_ ? HOST_.lock() : LockService.getScriptLock());
const APP_ = () => (HOST_ ? HOST_.app : ScriptApp);
/** Google's Calendar service, only where the shop's own script turns it on (the roastery's stub); null everywhere else. */
const CAL_ = () => (HOST_ && HOST_.cal ? HOST_.cal() : null);
/** The library's own version, shown in Master admin so you can see which code every shop is running. */
function libraryInfo() {
  return { version: VERSION, viaLibrary: !!HOST_ };
}
