import ensureBrowserShim from './browserShim';
import ensureHtmlShell from './htmlShell';

function runTests() {
  ensureBrowserShim();

  const shell = ensureHtmlShell();
  const detail = Meteor.settings?.public?.rstestRuntimeArgs || {};
  shell.dataset.manifest = JSON.stringify(detail);

  window.dispatchEvent(
    new CustomEvent('meteor-rstest-ready', {
      detail,
    }),
  );
}

export { runTests };

