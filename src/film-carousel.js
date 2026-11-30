const SVG_NS = 'http://www.w3.org/2000/svg';
const OUTER = 'M393 108 C268 116 180 237 153 375 C126 516 205 682 393 739 L393 108 Z';
const EASE = (t) => {
  // cubic-bezier(.65,0,.25,1), solved by binary search for a shared progress.
  let low = 0, high = 1, u = t;
  for (let i = 0; i < 12; i++) {
    u = (low + high) / 2;
    const x = 3 * .65 * u * (1-u) ** 2 + 3 * .25 * u ** 2 * (1-u) + u ** 3;
    if (x < t) low = u; else high = u;
  }
  return 3 * u ** 2 * (1-u) + u ** 3;
};
const wrap = (index, length) => (index % length + length) % length;
const boundaryY = (position) => 425 + 320 * Math.tanh(position * 1.05);
const boundary = (position) => {
  const y = boundaryY(position);
  const x = 153 + .0018 * (y - 425) ** 2;
  const rightY = y + (y - 425) * .15;
  return { x, y, rightY };
};
const bandPath = (position) => {
  const top = boundary(position - .5), bottom = boundary(position + .5);
  return `M${top.x.toFixed(2)} ${top.y.toFixed(2)} Q278 ${((top.y + top.rightY) / 2 - 8).toFixed(2)} 393 ${top.rightY.toFixed(2)} L393 ${bottom.rightY.toFixed(2)} Q278 ${((bottom.y + bottom.rightY) / 2 + 8).toFixed(2)} ${bottom.x.toFixed(2)} ${bottom.y.toFixed(2)} Z`;
};
const seamPath = (position) => {
  const edge = boundary(position - .5);
  return `M${edge.x.toFixed(2)} ${edge.y.toFixed(2)} Q278 ${((edge.y + edge.rightY) / 2 - 8).toFixed(2)} 393 ${edge.rightY.toFixed(2)}`;
};

export function createFilmCarousel(svg, items, initialIndex = 0) {
  svg.innerHTML = `<defs><clipPath id="film-outer"><path d="${OUTER}"/></clipPath></defs><g class="film-frames" clip-path="url(#film-outer)"></g><path class="film-rim" d="${OUTER}"/>`;
  const defs = svg.querySelector('defs');
  const frames = svg.querySelector('.film-frames');
  const slots = Array.from({ length: 7 }, (_, i) => {
    const position = i - 3;
    const clip = document.createElementNS(SVG_NS, 'clipPath');
    clip.id = `film-band-${i}`;
    const mask = document.createElementNS(SVG_NS, 'path');
    clip.append(mask);
    defs.append(clip);
    const group = document.createElementNS(SVG_NS, 'g');
    const image = document.createElementNS(SVG_NS, 'image');
    image.setAttribute('clip-path', `url(#${clip.id})`);
    image.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    const alternate = document.createElementNS(SVG_NS, 'image');
    alternate.setAttribute('clip-path', `url(#${clip.id})`);
    alternate.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    alternate.style.opacity = '0';
    const seam = document.createElementNS(SVG_NS, 'path');
    seam.setAttribute('class', 'film-seam');
    group.append(image, alternate, seam);
    frames.append(group);
    return { position, mask, image, alternate, seam, group, transitionTarget: null };
  });
  let current = initialIndex;
  let running = false;
  let queued = null;
  const sources = items.map((item) => item.filmImage || item.image);
  const ready = sources.map((src) => {
    const image = new Image();
    image.src = src;
    return image.decode?.().catch(() => undefined) || Promise.resolve();
  });

  function assign(mapping) {
    slots.forEach((slot, i) => {
      const item = items[mapping[i]];
      const source = sources[mapping[i]];
      if (slot.image.getAttribute('href') !== source) slot.image.setAttribute('href', source);
      slot.image.setAttribute('aria-label', item.alt);
      slot.transitionTarget = null;
      slot.alternate.style.opacity = '0';
      slot.image.style.opacity = '1';
    });
  }
  function render(progress) {
    slots.forEach((slot) => {
      const distance = slot.position - progress;
      const depth = Math.min(Math.abs(distance) / 1.8, 1);
      const width = 390 * (1 - .3 * depth);
      const height = 370 * (1 - .42 * depth);
      slot.mask.setAttribute('d', bandPath(distance));
      slot.seam.setAttribute('d', seamPath(distance));
      slot.image.setAttribute('x', (110 + 60 * depth).toFixed(2));
      slot.image.setAttribute('y', (boundaryY(distance) - height / 2).toFixed(2));
      slot.image.setAttribute('width', width.toFixed(2));
      slot.image.setAttribute('height', height.toFixed(2));
      for (const attribute of ['x', 'y', 'width', 'height']) {
        slot.alternate.setAttribute(attribute, slot.image.getAttribute(attribute));
      }
      if (slot.transitionTarget !== null) {
        const blend = Math.min(Math.abs(progress) / .7, 1);
        slot.image.style.opacity = String(1 - blend);
        slot.alternate.style.opacity = String(blend);
      }
      slot.group.style.opacity = String(Math.max(.13, 1 - .36 * Math.abs(distance)));
      slot.seam.style.opacity = Math.abs(distance) > 2 ? '0' : '.96';
    });
  }
  function setExtractionProgress(progress) {
    const p = Math.max(0, Math.min(1, progress));
    slots.forEach((slot) => {
      if (slot.position === 0) {
        // Keep the selected frame's empty slot and its curved seams fixed.
        slot.group.removeAttribute('transform');
        return;
      }
      const baseOpacity = Math.max(.13, 1 - .36 * Math.abs(slot.position));
      slot.group.setAttribute('transform', `translate(${(92 * p).toFixed(2)} 0)`);
      slot.group.style.opacity = String(baseOpacity * (1 - .78 * p));
    });
  }
  const normalMapping = (index) => slots.map((slot) => wrap(index + slot.position, items.length));
  assign(normalMapping(current));
  render(0);

  async function select(target) {
    if (running) { queued = target; return; }
    if (target === current) return;
    running = true;
    let delta = wrap(target - current, items.length);
    if (delta > items.length / 2) delta -= items.length;
    const direction = delta < 0 ? -1 : 1;
    const steps = Math.abs(delta) === 1 ? 1 : 2;
    const mapping = normalMapping(current);
    const blendSlot = 3 + direction;
    let blendTarget = null;
    if (steps === 2) {
      blendTarget = wrap(target - direction, items.length);
      mapping[3 + direction * 2] = target;
      mapping[3 + direction * 3] = wrap(target + direction, items.length);
    }
    await Promise.allSettled([...mapping.map((i) => ready[i]), ...(blendTarget === null ? [] : [ready[blendTarget]])]);
    assign(mapping);
    if (blendTarget !== null) {
      slots[blendSlot].transitionTarget = blendTarget;
      slots[blendSlot].alternate.setAttribute('href', sources[blendTarget]);
    }
    const duration = steps === 1 ? 600 : 850;
    const start = performance.now();
    await new Promise((resolve) => {
      const frame = (now) => {
        const t = Math.min((now - start) / duration, 1);
        render(direction * steps * EASE(t));
        if (t < 1) requestAnimationFrame(frame); else resolve();
      };
      requestAnimationFrame(frame);
    });
    current = target;
    // Recycle the slots in the same rendered frame, then reset their hidden offsets.
    assign(normalMapping(current));
    render(0);
    svg.setAttribute('aria-label', items[current].alt);
    running = false;
    if (queued !== null) {
      const next = queued;
      queued = null;
      select(next);
    }
  }
  return {
    select,
    setExtractionProgress,
    setSharedSlotOpacity(value) {
      slots[3].image.style.opacity = String(Math.max(0, Math.min(1, value)));
    },
    getSharedFrame() {
      const slot = slots[3];
      return {
        element: slot.image,
        parent: slot.image.parentNode,
        nextSibling: slot.image.nextSibling,
        originalClipPath: slot.image.getAttribute('clip-path'),
        source: slot.image.getAttribute('href'),
        x: Number(slot.image.getAttribute('x')),
        y: Number(slot.image.getAttribute('y')),
        width: Number(slot.image.getAttribute('width')),
        height: Number(slot.image.getAttribute('height')),
        clip: slot.mask.getAttribute('d'),
      };
    },
    get currentIndex() { return current; },
  };
}
