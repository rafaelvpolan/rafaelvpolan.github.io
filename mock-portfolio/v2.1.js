(() => {
  const root = document.documentElement;
  const stage = document.querySelector('.stage');
  const dialog = document.querySelector('.overlay');
  const badges = document.querySelector('.technologies');
  const buttons = Array.from(badges.querySelectorAll('button'));
  const logoDirectory = new URL('logos-v21/', document.currentScript.src);
  // Keep the first set in the HTML so that its images load with the portrait.
  const firstSet = buttons.map(button => ({
    id: button.dataset.panel,
    title: button.dataset.title,
    color: button.dataset.color,
    src: button.querySelector('img').getAttribute('src')
  }));
  function technology(id) {
    const { title, color, logo } = document.getElementById(id).dataset;
    return { id, title, color, src: new URL(logo + '.svg', logoDirectory).href };
  }
  const rotations = [
    ['php', 'typescript'], ['codex', 'kimi'], ['docker', 'postgresql'], ['vue', 'javascript']
  ].map((nextItems, index) => ({
    items: [firstSet[index], ...nextItems.map(technology)],
    current: 0
  }));
  let order = [];
  let lastSlot;
  let delay;
  let hovered;
  let focused;
  let selected;
  let pageVisible = true;

  function syncLight() {
    const color = (selected || hovered || focused)?.dataset.color;
    if (color) {
      root.style.setProperty('--signal', color);
    } else {
      root.style.removeProperty('--signal');
    }
  }

  function schedule() {
    clearTimeout(delay);
    if (!pageVisible || document.hidden || dialog.open ||
        badges.contains(document.activeElement) || badges.contains(hovered)) return;
    delay = setTimeout(advanceBadge, 1500 + Math.random() * 1250);
  }

  function advanceBadge() {
    // Visit every slot once per round, varying both the order and the interval.
    if (!order.length) {
      order = Array.from(buttons.keys());
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      if (order[0] === lastSlot) [order[0], order[1]] = [order[1], order[0]];
    }
    lastSlot = order.shift();
    const button = buttons[lastSlot];
    const rotation = rotations[lastSlot];
    button.dispatchEvent(new Event('stagebeforechange', { bubbles: true }));
    rotation.current = (rotation.current + 1) % rotation.items.length;
    const item = rotation.items[rotation.current];
    Object.assign(button.dataset, { panel: item.id, title: item.title, color: item.color });
    button.setAttribute('aria-label', item.title);
    button.querySelector('img').src = item.src;
    button.dispatchEvent(new Event('stagechange', { bubbles: true }));
    syncLight();
    schedule();
  }

  badges.addEventListener('focusin', () => clearTimeout(delay));
  badges.addEventListener('focusout', () => requestAnimationFrame(schedule));
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(([entry]) => {
    pageVisible = entry.isIntersecting;
    schedule();
  }).observe(stage);

  document.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch') return;
    const item = event.target.closest('[data-color]');
    if (item === hovered) return;
    const wasBadge = badges.contains(hovered);
    hovered = item;
    if (wasBadge || badges.contains(hovered)) schedule();
    syncLight();
  });
  document.addEventListener('pointerout', event => {
    if (!event.relatedTarget) { hovered = null; syncLight(); schedule(); }
  });
  document.addEventListener('focusin', event => {
    focused = event.target.closest('[data-color]');
    syncLight();
  });
  document.addEventListener('focusout', event => {
    if (!event.relatedTarget) { focused = null; syncLight(); }
  });
  dialog.addEventListener('panelchange', event => {
    selected = event.detail.trigger;
    if (!selected.dataset.color) selected = document.querySelector('.contact-trigger');
    syncLight();
    schedule();
  });
  dialog.addEventListener('close', () => {
    selected = null;
    syncLight();
    schedule();
  });
  schedule();
})();

// Let the portrait use the viewport space left by the header and marquee.
(() => {
  const stage = document.querySelector('.stage');
  const header = document.querySelector('.top');
  const profile = document.querySelector('.profile');
  const marquee = document.querySelector('.marquee');

  function fitStage() {
    const introHeight = marquee.getBoundingClientRect().bottom - profile.getBoundingClientRect().top;
    const chromeHeight = header.getBoundingClientRect().height + introHeight - stage.getBoundingClientRect().height;
    stage.style.setProperty('--fold-chrome', Math.ceil(chromeHeight) + 'px');
  }

  const sizes = new ResizeObserver(fitStage);
  for (const element of [header, marquee]) sizes.observe(element);
  fitStage();
})();
