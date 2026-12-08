(() => {
  const dialog = document.querySelector('.overlay');
  const layout = dialog.querySelector('.panel-layout');
  const scroller = dialog.querySelector('.panel-scroll');
  const heading = dialog.querySelector('#panel-title');
  const content = dialog.querySelector('.panel-content');
  let opener;
  let returnScroll;
  let swipeStart;
  let swipeActive = false;

  function openPanel(button, template) {
    const firstOpen = !dialog.open;
    if (firstOpen) {
      opener = button;
      const portrait = document.querySelector('.portrait');
      const box = portrait.getBoundingClientRect();
      const headY = box.top + box.height * .28;
      if (headY < document.querySelector('.top').offsetHeight || headY > innerHeight) {
        returnScroll = window.scrollY;
        portrait.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    }
    dialog.dataset.currentPanel = template.id;
    heading.textContent = template.dataset.title || button.dataset.title || button.getAttribute('aria-label') || button.textContent.trim();
    content.replaceChildren(template.content.cloneNode(true));

    if (firstOpen) dialog.showModal();
    else heading.focus({ preventScroll: true });
    scroller.scrollTop = 0;

    // Restart the entrance when switching directly from another panel to Contatos.
    heading.classList.remove('panel-title-in');
    content.classList.remove('panel-content-in');
    void layout.offsetWidth;
    heading.classList.add('panel-title-in');
    content.classList.add('panel-content-in');
    dialog.dispatchEvent(new CustomEvent('panelchange', {
      bubbles: true, detail: { id: template.id, trigger: button }
    }));
  }

  async function closePanel() {
    if (!dialog.open || dialog.dataset.state === 'closing') return;
    dialog.dataset.state = 'closing';
    await Promise.allSettled(layout.getAnimations().map(animation => animation.finished));
    dialog.close();
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-panel]');
    if (!button || dialog.dataset.state === 'closing') return;
    const template = document.getElementById(button.dataset.panel);
    if (template instanceof HTMLTemplateElement) openPanel(button, template);
  });

  dialog.querySelector('.close').addEventListener('click', closePanel);
  dialog.addEventListener('touchstart', event => {
    const touch = event.touches[0];
    swipeStart = event.touches.length === 1 && touch.clientX <= 40
      ? { x: touch.clientX, y: touch.clientY }
      : undefined;
    swipeActive = false;
  }, { passive: true });
  dialog.addEventListener('touchmove', event => {
    if (!swipeStart || event.touches.length !== 1) return;
    const touch = event.touches[0];
    const dx = touch.clientX - swipeStart.x;
    const dy = touch.clientY - swipeStart.y;
    if (dx > 12 && dx > Math.abs(dy) * 1.5) {
      swipeActive = true;
      if (event.cancelable) event.preventDefault();
    }
  }, { passive: false });
  dialog.addEventListener('touchend', event => {
    if (swipeStart && swipeActive && event.changedTouches[0].clientX - swipeStart.x > 80) {
      closePanel();
    }
    swipeStart = undefined;
    swipeActive = false;
  }, { passive: true });
  dialog.addEventListener('touchcancel', () => {
    swipeStart = undefined;
    swipeActive = false;
  }, { passive: true });
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    closePanel();
  });
  dialog.addEventListener('click', event => {
    if (event.target === scroller || event.target === layout || event.target === dialog) closePanel();
  });
  dialog.addEventListener('close', () => {
    delete dialog.dataset.currentPanel;
    delete dialog.dataset.state;
    if (returnScroll !== undefined) {
      window.scrollTo({ top: returnScroll, behavior: 'instant' });
      returnScroll = undefined;
    }
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  });
})();
