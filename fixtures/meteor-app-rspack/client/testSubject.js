export function renderClientGreeting() {
  const node = document.createElement('div');
  node.id = 'client-greeting';
  node.textContent = 'client-ok';
  document.body.appendChild(node);
  return node.textContent;
}

