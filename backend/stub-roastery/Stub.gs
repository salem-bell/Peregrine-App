/**
 * The Shop – the ROASTERY's script (the shops use backend/stub/Stub.gs). Everything real lives in the shared "The Shop – Server" library (TheShop), which
 * updates itself from GitHub. Leave this file as it is: it only hands each request to the library together with this
 * shop's OWN properties, cache, lock and triggers, so nothing is ever shared between shops.
 */
function host_() {
  TheShop.init({
    props: () => PropertiesService.getScriptProperties(),
    cache: () => CacheService.getScriptCache(),
    lock: () => LockService.getScriptLock(),
    app: ScriptApp,
    cal: () => Calendar, // Google's Calendar service: the shared roastery calendar (only this stub has it)
  });
  return TheShop;
}
// The app, the sheet and the timers
function doGet(e) { return host_().doGet(e); }
function doPost(e) { return host_().doPost(e); }
function onOpen(e) { try { host_().onOpen(e); } catch (err) { console.warn('Team menu: ' + err); } }
function onEdit(e) { try { host_().onEdit(e); } catch (err) {} }
function sendShiftReminders() { return host_().sendShiftReminders(); }
function pushDataTick() { return host_().pushDataTick(); }
function importSales() { return host_().importSales(); }
// The Team menu
function setup() { return host_().setup(); }
function showCodes() { return host_().showCodes(); }
function signOutSelected() { return host_().signOutSelected(); }
function setupFastLoading() { return host_().setupFastLoading(); }
function addMasterAdmin() { return host_().addMasterAdmin(); }
function payrollUpdateNow() { return host_().payrollUpdateNow(); }
function payrollMakeLast() { return host_().payrollMakeLast(); }
function payrollMakeCurrent() { return host_().payrollMakeCurrent(); }
function importSalesNow() { return host_().importSalesNow(); }
/** Run this once from the editor after switching: it shows which server code the shop is now running. */
function checkLibrary() { console.log(JSON.stringify(host_().libraryInfo())); }
