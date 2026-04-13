export default function ensureBrowserShim() {
  window.__meteorRstest = window.__meteorRstest || {};
  window.__meteorRstest.ready = true;
}

