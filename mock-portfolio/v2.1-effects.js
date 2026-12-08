(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function revealIntro() {
    root.classList.add('intro-ready');
  }
  if (reduced.matches) {
    revealIntro();
  } else if (document.readyState === 'complete') {
    requestAnimationFrame(() => requestAnimationFrame(revealIntro));
  } else {
    window.addEventListener('load', () => requestAnimationFrame(() => requestAnimationFrame(revealIntro)), { once: true });
    window.setTimeout(revealIntro, 1800);
  }
})();

(() => {
  const stage = document.querySelector('.stage');
  const photo = stage.querySelector('.portrait-photo');
  const svg = stage.querySelector('.connections');
  const dialog = document.querySelector('dialog');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hoverCapable = matchMedia('(hover: hover)');
  let onScreen = false;
  let animationFrame;
  let lastDraw = 0;
  let introduced = false;
  let orbit;
  let angle = 0;
  let orbitTouched = false;

  function svgNode(tag, className) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    element.setAttribute('class', className);
    return element;
  }

  const buttons = stage.querySelectorAll('.stage-menu [data-panel], .technologies [data-panel]');
  const links = Array.from(buttons, (button, index) => {
    const tech = button.closest('.technologies') !== null;
    const group = svgNode('g', tech ? 'signal-link tech-link' : 'signal-link menu-link');
    const track = svgNode('path', 'link-track');
    const pulse = svgNode('path', 'link-pulse');
    const node = svgNode('circle', 'link-node');
    pulse.setAttribute('pathLength', '100');
    node.setAttribute('r', tech ? '2.5' : '1.8');
    group.style.setProperty('--delay', `-${index * .53}s`);
    group.append(track, pulse, node);
    svg.append(group);
    return { button, tech, group, track, pulse, node, index, flights: new Set() };
  });
  const badges = links.filter(link => link.tech);

  function setBadgeSize(link, peak = .74 + Math.random() * .26) {
    link.peak = peak;
    link.period = 3200 + Math.random() * 4000;
    link.phase = Math.random() * Math.PI * 2;
  }

  badges.forEach((link, index) => {
    const face = document.createElement('span');
    face.className = 'badge-face';
    face.append(link.button.querySelector('img'));
    link.button.append(face);
    setBadgeSize(link, [.78, 1, .88, .94][index]);
  });

  function sizeBadges(time) {
    for (const link of badges) {
      const phase = (link.holdTime ?? time) / link.period * Math.PI * 2 + link.phase;
      link.scale = reduced.matches ? 1 : link.peak * (.93 + .07 * Math.sin(phase));
      link.button.style.setProperty('--disc-scale', link.scale.toFixed(4));
    }
  }

  function measure() {
    if (!photo.naturalWidth) return;
    const stageBox = stage.getBoundingClientRect();
    const box = photo.getBoundingClientRect();
    const scale = Math.min(box.width / photo.naturalWidth, box.height / photo.naturalHeight);
    const width = photo.naturalWidth * scale;
    const middle = box.left + box.width / 2 - stageBox.left;
    const photoHeight = photo.naturalHeight * scale;
    const templeY = box.bottom - stageBox.top - photoHeight * .72;
    // The temples lie within the central 32% of this transparent portrait.
    const clearance = Math.max(16, Math.min(30, width * .08));

    const halfBadge = badges[0].button.offsetWidth / 2;
    const menuBelow = getComputedStyle(stage.querySelector('.stage-menu')).display === 'grid';
    let left = halfBadge + 6;
    let right = stageBox.width - left;
    let bottom = box.bottom - stageBox.top - halfBadge - 6;
    const top = halfBadge + 6;

    for (const link of links) {
      const rect = link.button.getBoundingClientRect();
      // Remove the previous orbital translation to recover the CSS layout anchor after a resize.
      const targetX = rect.left + rect.width / 2 - stageBox.left - (link.offsetX || 0);
      const targetY = rect.top + rect.height / 2 - stageBox.top - (link.offsetY || 0);
      link.baseX = link.targetX = targetX;
      link.baseY = link.targetY = targetY;
      link.width = rect.width;
      if (link.tech) {
        link.group.style.setProperty('--brand', link.button.dataset.color);
        continue;
      }
      const side = targetX < middle ? -1 : 1;
      const menuTop = targetY - rect.height / 2;
      if (menuBelow) bottom = Math.min(bottom, menuTop - halfBadge - 7);
      else if (side < 0) left = Math.max(left, targetX + rect.width / 2 + halfBadge + 16);
      else right = Math.min(right, targetX - rect.width / 2 - halfBadge - 16);
      const lowerMenu = link.button.dataset.panel === 'objective' || link.button.dataset.panel === 'contact';
      // Silhouette of this portrait at the temple and cheek, measured from the image center.
      const faceEdge = lowerMenu ? (side < 0 ? -.123 : .157) : (side < 0 ? -.13 : .165);
      const menuGap = lowerMenu ? Math.max(7, width * .029) : Math.max(12, width * .052);
      link.startX = middle + width * faceEdge + side * menuGap;
      link.startY = templeY + (lowerMenu ? photoHeight * .074 : 0);
      link.side = side;
      link.anchorX = targetX - side * (rect.width / 2 + 3);
      link.anchorY = targetY;
      const shoulderX = middle + side * (width * (side < 0 ? .44 : .50) + 7);
      link.dockAbove = lowerMenu && !menuBelow && side * (link.anchorX - shoulderX) < 20;
      if (link.dockAbove) {
        link.anchorX = targetX;
        link.anchorY = menuTop - 2;
      }
      // Leave clearance around the shoulders before either lower wire turns down.
      const elbow = link.startX + (link.anchorX - link.startX) * [.27, .38, .52, .61][link.index];
      link.elbowX = lowerMenu ? side * Math.max(side * elbow, side * shoulderX) : elbow;
      link.lowerMenu = lowerMenu;
    }

    const radiusX = Math.min(middle - left, right - middle);
    const radiusY = (bottom - top) / 2;
    // In very short viewports a full lap would carry a tile across the face.
    // Keep the four quadrants and give each tile its own smaller ellipse there.
    const compact = !menuBelow && (top + halfBadge > templeY - .04 * photoHeight ||
      radiusX < halfBadge + width * .2 || radiusY < halfBadge * 1.85);
    orbit = {
      middle, templeY, top, bottom, left, right, radiusX, radiusY, compact, menuBelow,
      headRadiusX: width * .17 + clearance,
      headRadiusY: photoHeight * .17 + clearance
    };
  }

  const radialTracks = badges.map(() => ({
    phase: Math.random() * Math.PI * 2,
    rate: 1.7 + Math.random() * 1.6,
    offset: Math.random() * Math.PI * 2
  }));
  let previousAngle = 0;
  let travelAngle = 0;

  function positionBadges() {
    if (!orbit) return;
    const { middle, templeY, top, bottom, left, right, radiusX, radiusY, compact } = orbit;
    const phases = [-3, -1, 3, 1]; // upper left, upper right, lower left, lower right
    // Accumulate completed laps so each badge keeps its own smooth rhythm through 12 o'clock.
    const turn = Math.PI * 2;
    travelAngle += (angle - previousAngle + turn) % turn;
    previousAngle = angle;
    const positions = badges.map((link, index) => {
      const track = radialTracks[index];
      const wave = travelAngle * track.rate + track.phase;
      const phase = angle + phases[index] * Math.PI / 4 + .12 * Math.sin(wave * .6 + track.offset);
      let x = link.baseX;
      let y = link.baseY;
      if (!reduced.matches) {
        if (compact) {
          const rx = Math.min(18, Math.max(0, (right - left) / 18));
          const ry = Math.min(13, Math.max(0, (bottom - top) / 12));
          x = Math.max(left + rx, Math.min(right - rx, x)) + rx * Math.cos(phase);
          y = Math.max(top + ry, Math.min(bottom - ry, y)) + ry * Math.sin(phase);
        } else {
          x = middle + radiusX * Math.cos(phase);
          y = (top + bottom) / 2 + radiusY * Math.sin(phase);
        }
      }
      const inward = .21 + .14 * Math.sin(wave) + .055 * Math.sin(wave * 1.8 + track.offset);
      return { x, y, inward };
    });

    badges.forEach((link, index) => {
      let { x, y, inward } = positions[index];
      const dx = x - middle;
      const dy = y - templeY;
      const outerDistance = Math.hypot(dx, dy) || 1;
      const ux = dx / outerDistance;
      const uy = dy / outerDistance;
      const faceRadius = 1 / (Math.hypot(ux / orbit.headRadiusX, uy / orbit.headRadiusY) || 1);

      // Each neighbor may use half the available clearance. Reserve the full clickable
      // diameter even when its logo appears smaller during the depth animation.
      let room = outerDistance - faceRadius - link.width / 2 - 5;
      for (let other = 0; other < positions.length; other++) {
        if (other === index) continue;
        const separation = Math.hypot(x - positions[other].x, y - positions[other].y);
        room = Math.min(room, (separation - (link.width + badges[other].width) / 2 - 6) / 2);
      }
      const inset = reduced.matches ? 0 : Math.max(0, Math.min(outerDistance * inward, room));
      x -= ux * inset;
      y -= uy * inset;
      link.offsetX = x - link.baseX;
      link.offsetY = y - link.baseY;
      link.button.parentElement.style.transform = `translate3d(${link.offsetX}px, ${link.offsetY}px, 0)`;
      link.targetX = x;
      link.targetY = y;

      // Follow the silhouette instead of switching temples abruptly at twelve and six o'clock.
      const tileRadius = link.width * (link.scale ?? 1) / 2 + 2;
      link.startX = middle + faceRadius * ux;
      link.startY = templeY + faceRadius * uy;
      link.endX = x - tileRadius * ux;
      link.endY = y - tileRadius * uy;
      link.group.style.opacity = Math.max(0, Math.min(1, (outerDistance - inset - tileRadius - faceRadius) / 12));
      link.node.setAttribute('cx', link.endX);
      link.node.setAttribute('cy', link.endY);
    });
  }

  function motionAllowed() {
    return onScreen && !document.hidden && !dialog.open && !reduced.matches;
  }

  function techPath(link, time) {
    const dx = link.endX - link.startX;
    const dy = link.endY - link.startY;
    const distance = Math.hypot(dx, dy) || 1;
    const phase = time * .0019 + link.index * 1.7;
    const amplitude = Math.min(distance * .23, 34);
    const first = Math.sin(phase) * amplitude;
    const second = Math.sin(phase - 1.65) * amplitude;
    const nx = -dy / distance;
    const ny = dx / distance;
    const firstX = link.startX + dx * .31 + nx * first;
    const firstY = link.startY + dy * .23 + ny * first;
    const secondX = link.startX + dx * .68 + nx * second;
    const secondY = link.startY + dy * .75 + ny * second;
    return `M ${link.startX.toFixed(1)} ${link.startY.toFixed(1)} C ${firstX.toFixed(1)} ${firstY.toFixed(1)}, ${secondX.toFixed(1)} ${secondY.toFixed(1)}, ${link.endX.toFixed(1)} ${link.endY.toFixed(1)}`;
  }

  function menuPath(link, time) {
    const { startX, startY, side, index, elbowX } = link;
    const phase = time * (.00048 + .000045 * index) + index * 2.1;
    const amplitude = reduced.matches ? 0 : (orbit.menuBelow ? .65 : 1.8);
    link.offsetX = side * amplitude * Math.sin(phase);
    link.offsetY = amplitude * Math.sin(phase * 1.12 + index);
    link.button.style.transform = `translate(${link.offsetX}px, ${link.offsetY}px)`;
    const endX = link.anchorX + link.offsetX;
    const endY = link.anchorY + link.offsetY;
    link.node.setAttribute('cx', endX);
    link.node.setAttribute('cy', endY);

    if (link.lowerMenu) {
      if (!link.dockAbove) return `M ${startX} ${startY} H ${elbowX} V ${endY} H ${endX}`;
      const turnY = startY + (endY - startY) * .60;
      return `M ${startX} ${startY} H ${elbowX} V ${turnY} H ${endX} V ${endY}`;
    }
    // Give the upper wires a visible step even when the temple and button are level.
    const step = Math.min(25, Math.abs(endX - startX) * .13);
    const topY = Math.max(3, Math.min(startY, endY) - step);
    const approachX = endX - side * Math.min(24, step);
    return `M ${startX} ${startY} H ${elbowX} V ${topY} H ${approachX} V ${endY} H ${endX}`;
  }

  function draw(time) {
    for (const link of links) {
      if (!link.width) continue;
      const frameTime = link.holdTime ?? time;
      const path = link.tech ? techPath(link, frameTime) : menuPath(link, frameTime);
      link.track.setAttribute('d', path);
      link.pulse.setAttribute('d', path);
      if (link.flights.size) {
        const route = badgeRoute(link);
        for (const flight of link.flights) flight.effect.target.style.offsetPath = route;
        if (link.arrival) link.arrival.effect.target.style.width = link.width * link.scale + 'px';
      }
    }
  }

  function tick(time) {
    if (!motionAllowed()) {
      animationFrame = undefined;
      return;
    }
    if (time - lastDraw >= 32) {
      const holding = orbitTouched || badges.some(link => link.holdTime != null);
      if (!holding) {
        const elapsed = time - lastDraw;
        angle = (angle + elapsed * Math.PI * 2 / (orbit.compact ? 9200 : 28000)) % (Math.PI * 2);
        sizeBadges(time);
        positionBadges();
      }
      draw(time);
      lastDraw = time;
    }
    animationFrame = requestAnimationFrame(tick);
  }

  // Continue the visible wire from its tip to the moving button's center.
  function badgeRoute(link) {
    return `path("${link.track.getAttribute('d')} L ${link.targetX} ${link.targetY}")`;
  }

  function animateBadge(link, arriving, delay = 0) {
    if (!link.width || link.button.matches(':focus-visible') ||
        (hoverCapable.matches && link.button.matches(':hover')) ||
        !CSS.supports('offset-path', 'path("M 0 0 L 1 1")')) return;
    const copy = document.createElement('span');
    copy.className = 'travel-badge';
    copy.setAttribute('aria-hidden', 'true');
    copy.style.offsetPath = badgeRoute(link);
    copy.style.width = link.width * link.scale + 'px';
    copy.append(link.button.querySelector('img').cloneNode());
    stage.append(copy);

    const frames = arriving ? [
      { offsetDistance: '0%', transform: 'scale(.12)', opacity: 0 },
      { offset: .65, offsetDistance: '73%', transform: 'scale(.69)', opacity: .85 },
      { offsetDistance: '100%', transform: 'scale(1)', opacity: 1 }
    ] : [
      { offsetDistance: '100%', transform: 'scale(1)', opacity: 1 },
      { offset: .48, offsetDistance: '92%', transform: 'scale(.72)', opacity: .75 },
      { offsetDistance: '70%', transform: 'scale(.12)', opacity: 0 }
    ];

    if (arriving) link.button.classList.add('in-flight');
    const animation = copy.animate(frames, {
      duration: (arriving ? 900 : 480) + Math.random() * 300,
      delay,
      easing: arriving ? 'cubic-bezier(.25,.62,.32,1)' : 'ease-in',
      fill: 'both'
    });
    link.flights.add(animation);
    const cleanup = () => {
      copy.remove();
      link.flights.delete(animation);
      if (link.arrival === animation) {
        link.button.classList.remove('in-flight');
        link.arrival = null;
      }
    };
    if (arriving) link.arrival = animation;
    animation.finished.then(cleanup, cleanup);
  }

  function settle(link) {
    for (const flight of link.flights) flight.cancel();
    link.button.classList.remove('in-flight');
  }

  function refresh() {
    cancelAnimationFrame(animationFrame);
    animationFrame = undefined;
    svg.classList.toggle('motion-running', motionAllowed());
    if (!onScreen || document.hidden || !photo.naturalWidth) {
      badges.forEach(settle);
      return;
    }
    measure();
    sizeBadges(performance.now());
    positionBadges();
    draw(performance.now());
    if (motionAllowed()) {
      lastDraw = performance.now();
      if (!introduced) {
        introduced = true;
        // One disc anchors the stage; the remaining three arrive separately.
        badges.slice(1).forEach((link, i) => animateBadge(link, true, i * 310 + Math.random() * 180));
      }
      animationFrame = requestAnimationFrame(tick);
    }
  }

  const observer = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting && entry.intersectionRatio >= .05;
    refresh();
  }, { threshold: [0, .05] });
  observer.observe(stage);
  const resize = new ResizeObserver(() => {
    badges.forEach(settle);
    refresh();
  });
  resize.observe(stage);
  resize.observe(photo);
  photo.addEventListener('load', refresh);
  stage.addEventListener('stagebeforechange', event => {
    const link = badges.find(badge => badge.button === event.target);
    settle(link);
    if (motionAllowed()) animateBadge(link, false);
  });
  stage.addEventListener('stagechange', event => {
    const link = badges.find(badge => badge.button === event.target);
    setBadgeSize(link);
    refresh();
    if (motionAllowed()) animateBadge(link, true);
  });

  function highlight() {
    for (const link of links) {
      const active = link.button.matches(':focus-visible') ||
        (hoverCapable.matches && link.button.matches(':hover')) ||
        (dialog.open && dialog.dataset.currentPanel === link.button.dataset.panel);
      link.group.classList.toggle('is-active', active);
      if (active) {
        link.holdTime ??= performance.now();
        if (link.tech) settle(link);
      } else {
        link.holdTime = null;
      }
    }
  }

  stage.addEventListener('pointerdown', event => {
    if (event.target.closest('.technologies button')) orbitTouched = true;
  });
  const release = () => { orbitTouched = false; };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('blur', () => { release(); refresh(); });
  stage.addEventListener('focusin', highlight);
  stage.addEventListener('focusout', () => requestAnimationFrame(highlight));
  stage.addEventListener('pointerover', highlight);
  stage.addEventListener('pointerout', highlight);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', refresh);
  window.addEventListener('pagehide', () => {
    cancelAnimationFrame(animationFrame);
    animationFrame = undefined;
    badges.forEach(settle);
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) badges.forEach(settle);
    refresh();
  });

  const canvas = document.querySelector('.pointer-trail');
  const ctx = canvas.getContext('2d');
  let mouseSeen = false;
  let trail = [];
  let frame;
  const lifetime = 360;

  function fitCanvas() {
    if (!ctx || !mouseSeen || reduced.matches) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(innerWidth * ratio);
    canvas.height = Math.round(innerHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function paint(time) {
    frame = undefined;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    trail = trail.filter(point => time - point.time < lifetime);
    if (!trail.length) return;
    ctx.fillStyle = ctx.strokeStyle = getComputedStyle(canvas).color;
    ctx.lineCap = 'round';
    trail.forEach((point, index) => {
      const weight = Math.max(0, 1 - (time - point.time) / lifetime);
      ctx.globalAlpha = .84 * weight;
      const previous = trail[index - 1];
      if (previous && Math.hypot(point.x - previous.x, point.y - previous.y) < 160) {
        ctx.lineWidth = 1.6 * weight + .25;
        ctx.beginPath();
        ctx.moveTo(previous.x, previous.y);
        ctx.lineTo(point.x, point.y);
        ctx.stroke();
      }
      if (point.spark) {
        const offset = (1 - weight) * 9;
        ctx.fillRect(point.x + point.side * offset, point.y - offset, 2, 2);
      }
    });
    ctx.globalAlpha = 1;
    frame = requestAnimationFrame(paint);
  }

  function eraseTrail() {
    cancelAnimationFrame(frame);
    frame = undefined;
    trail.length = 0;
    ctx?.clearRect(0, 0, innerWidth, innerHeight);
  }

  let sample = 0;
  window.addEventListener('pointermove', event => {
    if (!ctx || reduced.matches || event.pointerType !== 'mouse') return;
    if (!mouseSeen) {
      mouseSeen = true;
      fitCanvas();
    }
    sample += 1;
    trail.push({ x: event.clientX, y: event.clientY, time: performance.now(), spark: sample % 3 === 0, side: sample % 2 ? 1 : -1 });
    if (trail.length > 36) trail.shift();
    if (frame === undefined) frame = requestAnimationFrame(paint);
  }, { passive: true });

  new MutationObserver(() => {
    // The dialog is in the top layer. Keep the same canvas above its backdrop while it is open.
    const host = dialog.open ? dialog : document.body;
    if (canvas.parentNode !== host) {
      host.append(canvas);
      eraseTrail();
    }
    if (dialog.open) badges.forEach(settle);
    highlight();
    refresh();
  }).observe(dialog, { attributes: true, attributeFilter: ['open', 'data-current-panel'] });
  window.addEventListener('blur', eraseTrail);
  window.addEventListener('resize', fitCanvas);
  reduced.addEventListener('change', () => { eraseTrail(); fitCanvas(); });
})();
