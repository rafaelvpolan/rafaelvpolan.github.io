(() => {
  const dialog = document.querySelector('.overlay');
  const layout = dialog.querySelector('.panel-layout');
  const scroller = dialog.querySelector('.panel-scroll');
  const heading = dialog.querySelector('#panel-title');
  const content = dialog.querySelector('.panel-content');
  const titleWidths = {
    contact: 4983, node: 4030, react: 3148, php: 2146, vue: 3317,
    codex: 3326, docker: 3915, kimi: 2311, javascript: 5891,
    typescript: 6066, postgresql: 6424, claude: 3567, gemini: 3619,
    objective: 4572, experience: 6422, portfolio: 4848
  };
  let opener;
  let returnScroll;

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
    if (document.documentElement.dataset.fonte === 'valve' && titleWidths[template.id]) {
      const title = document.createElement('span');
      title.className = 'panel-title-art';
      title.textContent = heading.textContent;
      title.style.setProperty('--title-art', `url("fontes-v21/valve-panel-${template.id}.svg")`);
      title.style.setProperty('--title-ratio', titleWidths[template.id] / 1000);
      heading.replaceChildren(title);
    }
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
