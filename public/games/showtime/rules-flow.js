(() => {
  const flow = document.querySelector('[data-rule-flow]');
  if (!flow) return;

  const scenes = new Map([...flow.querySelectorAll('[data-flow-scene]')].map(scene => [scene.id, scene]));
  const nodes = [...flow.querySelectorAll('[data-flow-link]')];

  function showScene(id, moveFocus = false) {
    const current = scenes.get(id);
    if (!current) return;
    for (const scene of scenes.values()) scene.hidden = scene !== current;
    for (const link of nodes) {
      if (link.hash === '#' + id) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    }
    if (moveFocus) current.querySelector('h3').focus();
  }

  flow.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || !scenes.has(link.hash.slice(1))) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (window.location.hash !== link.hash) history.replaceState(null, '', link.hash);
    showScene(link.hash.slice(1), true);
  });

  window.addEventListener('hashchange', () => showScene(window.location.hash.slice(1)));
  const initial = window.location.hash.slice(1);
  showScene(scenes.has(initial) ? initial : 'flow-roll');
})();
