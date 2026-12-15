/**
 * Adds a "Site" menu to the Google Sheet with a "Rebuild site" item, which pings the Netlify build hook.
 * Netlify then re-reads the sheet and redeploys (takes a minute or two).
 *
 * The hook URL is kept in the script's private properties (never in this code): use
 * "Site → Set build hook URL…" once, and paste the Netlify build hook link.
 */

const HOOK_PROPERTY = 'NETLIFY_BUILD_HOOK';

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Site')
    .addItem('Rebuild site', 'rebuildSite')
    .addSeparator()
    .addItem('Set build hook URL…', 'setBuildHook')
    .addToUi();
}

function setBuildHook() {
  const ui = SpreadsheetApp.getUi();
  const answer = ui.prompt(
    'Netlify build hook',
    'Paste the build hook URL (Netlify → Site configuration → Build & deploy → Build hooks):',
    ui.ButtonSet.OK_CANCEL
  );
  if (answer.getSelectedButton() !== ui.Button.OK) return;
  const url = answer.getResponseText().trim();
  if (!/^https:\/\/api\.netlify\.com\/build_hooks\//.test(url)) {
    ui.alert('That does not look like a Netlify build hook URL.');
    return;
  }
  PropertiesService.getScriptProperties().setProperty(HOOK_PROPERTY, url);
  ui.alert('Saved. You can now use Site → Rebuild site.');
}

function rebuildSite() {
  const ui = SpreadsheetApp.getUi();
  const hook = PropertiesService.getScriptProperties().getProperty(HOOK_PROPERTY);
  if (!hook) {
    ui.alert('No build hook yet: use Site → Set build hook URL… first.');
    return;
  }
  const res = UrlFetchApp.fetch(hook, {
    method: 'post',
    contentType: 'application/json',
    payload: '{}',
    muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  if (code >= 200 && code < 300) {
    SpreadsheetApp.getActive().toast(
      'Build started. The site updates in a minute or two.',
      'Site',
      8
    );
  } else {
    ui.alert('Netlify answered HTTP ' + code + ': ' + res.getContentText().slice(0, 200));
  }
}
