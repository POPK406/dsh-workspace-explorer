import assert from 'node:assert/strict';
import test from 'node:test';
import { exceedsPreviewFloatCoverage, installPreviewFloatBackdrop } from '../src/client/preview-float-backdrop.js';
import { previewFloatSize } from '../src/client/preview-float-size.js';

test('exactly 40 percent does not trigger the coverage rule', () => {
  const viewport = { width: 1920, height: 1080, top: 0 };
  const rectangles = percent => [{ x: 0, y: 0, ...previewFloatSize(viewport, percent) }];
  assert.equal(exceedsPreviewFloatCoverage(viewport, rectangles(40)), false);
  assert.equal(exceedsPreviewFloatCoverage(viewport, rectangles(41)), true);
});

class FakeElement extends EventTarget {
  attributes = new Set();
  setAttribute(name) { this.attributes.add(name); }
  hasAttribute(name) { return this.attributes.has(name); }
  toggleAttribute(name, on) { if (on) this.attributes.add(name); else this.attributes.delete(name); }
  getBoundingClientRect() { return { top: 0 }; }
  closest() { return null; }
  focus() {}
  blur() {}
  remove() {}
}

function fixture(t) {
  class FakeMouseEvent extends Event {
    button = 0;
    detail = 1;
    clientY = 100;
  }
  const window = Object.assign(new EventTarget(), { innerWidth: 1000, innerHeight: 800 });
  const frames = new Map();
  let nextFrame = 0;
  const layer = new FakeElement();
  const document = { createElement: () => layer, body: { append() {} }, documentElement: new FakeElement() };
  const globals = {
    document, window, Element: FakeElement, MouseEvent: FakeMouseEvent,
    MutationObserver: class { observe() {} disconnect() {} },
    requestAnimationFrame: callback => { frames.set(++nextFrame, callback); return nextFrame; },
    cancelAnimationFrame: id => frames.delete(id),
  };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key]);
  }
  const pane = { host: 'float', tabs: ['tab'], rect: { x: 200, y: 100, width: 300, height: 200 } };
  const layout = { floats: ['pane'], nodes: { pane } };
  const sessionId = 'session';
  const entry = { sessionId, tabId: 'tab', window: {}, target: { sessionId, paneId: 'pane', floating: true } };
  const windows = new Map();
  const backdrop = installPreviewFloatBackdrop(windows, () => ({ sessionId, layout }));
  return {
    backdrop, entry, pane,
    visible: () => layer.hasAttribute('data-dwe-float-backdrop-visible'),
    attach: () => { windows.set(entry, { entry, element: { isConnected: true, closest: () => null } }); backdrop.schedule(); },
    dismiss: () => window.dispatchEvent(new FakeMouseEvent('click', { cancelable: true })),
    flush() {
      for (const [id, callback] of [...frames]) { frames.delete(id); callback(); }
    },
  };
}

test('conversation openings force blur when mounted and dismissal restores the coverage rule', t => {
  const { backdrop, entry, pane, visible, attach, dismiss, flush } = fixture(t);
  backdrop.showFor(entry);
  flush();
  assert.equal(visible(), false);
  attach();
  flush();
  assert.equal(visible(), true);
  dismiss();
  backdrop.resume();
  flush();
  assert.equal(visible(), false);

  backdrop.showFor(entry);
  flush();
  assert.equal(visible(), true);
  dismiss();
  pane.rect = { x: 0, y: 0, width: 700, height: 700 };
  backdrop.resume();
  flush();
  assert.equal(visible(), true);
  backdrop.dispose();
});

test('minimizing a conversation preview clears its forced blur for a regular restore', t => {
  const { backdrop, entry, visible, attach, flush } = fixture(t);
  attach();
  flush();
  assert.equal(visible(), false);
  backdrop.showFor(entry);
  flush();
  assert.equal(visible(), true);
  entry.window.dockOrder = 1;
  backdrop.schedule();
  flush();
  assert.equal(visible(), false);
  delete entry.window.dockOrder;
  backdrop.resume();
  backdrop.schedule();
  flush();
  assert.equal(visible(), false);
  backdrop.dispose();
});
