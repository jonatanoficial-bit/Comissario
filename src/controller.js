// Standard-mapped Xbox/compatible controllers. The same controls remain
// reachable by keyboard and touch. A opens/closes selection on a dropdown.
export function bindController(root, focusable) {
  if (!navigator.getGamepads) return;
  const controllers = () => {
    try {
      return Array.from(navigator.getGamepads()).filter(item => item?.mapping === 'standard');
    } catch {
      return [];
    }
  };
  let frame = 0;
  let previous = new Set();
  let repeatAt = 0;
  let editing = null;

  function move(key) {
    if (editing?.isConnected && document.activeElement === editing) {
      if (key === 'up' || key === 'down') {
        const offset = key === 'up' ? -1 : 1;
        editing.selectedIndex = Math.min(editing.length - 1, Math.max(0, editing.selectedIndex + offset));
        editing.dispatchEvent(new Event('change', { bubbles: true }));
      }
      return;
    }
    editing = null;
    const dialog = root.querySelector('[role="dialog"]');
    const controls = [...(dialog || root).querySelectorAll(focusable)]
      .filter(element => !element.closest('[inert]') && element.getClientRects().length);
    const active = document.activeElement;
    const index = controls.indexOf(active);
    if (!controls.length) return;
    if (index < 0) {
      controls[0].focus();
      return;
    }
    const rect = active.getBoundingClientRect();
    const horizontal = key === 'left' || key === 'right';
    const forward = key === 'right' || key === 'down';
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let best = null;
    let bestDistance = Infinity;
    for (const element of controls) {
      if (element === active) continue;
      const box = element.getBoundingClientRect();
      const dx = box.left + box.width / 2 - cx;
      const dy = box.top + box.height / 2 - cy;
      const along = (horizontal ? dx : dy) * (forward ? 1 : -1);
      if (along < 6) continue;
      const distance = along + 3 * Math.abs(horizontal ? dy : dx);
      if (distance < bestDistance) {
        best = element;
        bestDistance = distance;
      }
    }
    (best || controls[(index + (forward ? 1 : -1) + controls.length) % controls.length]).focus();
  }

  function poll(now) {
    frame = requestAnimationFrame(poll);
    const pad = controllers()[0];
    if (!pad || document.hidden || !document.hasFocus()) {
      previous = new Set();
      return;
    }
    const pressed = index => pad.buttons[index]?.pressed;
    const keys = new Set();
    if (pressed(12) || pad.axes[1] < -0.6) keys.add('up');
    if (pressed(13) || pad.axes[1] > 0.6) keys.add('down');
    if (pressed(14) || pad.axes[0] < -0.6) keys.add('left');
    if (pressed(15) || pad.axes[0] > 0.6) keys.add('right');
    if (pressed(0)) keys.add('confirm');
    if (pressed(1)) keys.add('back');
    const direction = ['up','down','left','right'].find(key => keys.has(key));
    if (direction && (!previous.has(direction) || now >= repeatAt)) {
      move(direction);
      repeatAt = now + (previous.has(direction) ? 135 : 390);
    }
    if (keys.has('confirm') && !previous.has('confirm')) {
      const active = document.activeElement;
      if (root.contains(active) && active.matches(focusable)) {
        if (active.tagName === 'SELECT') {
          active.classList.toggle('controller-editing', editing !== active);
          editing = editing === active ? null : active;
        } else if (active.tagName === 'INPUT' && active.type === 'file') {
          active.focus();
        } else {
          active.click();
        }
      } else {
        move('down');
      }
    }
    if (keys.has('back') && !previous.has('back')) {
      if (editing) {
        editing.classList.remove('controller-editing');
        editing = null;
      } else {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      }
    }
    previous = keys;
  }

  function connect() {
    if (!frame) frame = requestAnimationFrame(poll);
  }
  window.addEventListener('gamepadconnected', connect);
  window.addEventListener('gamepaddisconnected', () => {
    if (controllers().length) return;
    cancelAnimationFrame(frame);
    frame = 0;
    previous = new Set();
    editing?.classList.remove('controller-editing');
    editing = null;
  });
  if (controllers().length) connect();
}
