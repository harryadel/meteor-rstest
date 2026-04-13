export default function ensureHtmlShell() {
  let shell = document.getElementById('meteor-rstest-shell');

  if (!shell) {
    shell = document.createElement('div');
    shell.id = 'meteor-rstest-shell';
    shell.hidden = true;
    document.body.appendChild(shell);
  }

  return shell;
}

