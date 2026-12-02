import assert from 'node:assert/strict';
import test from 'node:test';
import { createPreviewCollections, newCollectionAddress, normalizePreviewFile } from '../src/client/preview-collections.js';
import { isFloatingPane } from '../src/client/preview-windows.js';

test('a tab slot that exposes only its pane ID recognizes a floating preview', () => {
  const layout = { nodes: { dock: { host: 'dock' }, float: { host: 'float' } } };
  assert.equal(isFloatingPane({ id: 'float' }, layout), true);
  assert.equal(isFloatingPane({ id: 'dock' }, layout), false);
  assert.equal(isFloatingPane({ id: 'missing' }, layout), false);
  assert.equal(isFloatingPane({ id: 'float', isFloating: false }, layout), false);
  assert.equal(isFloatingPane({ id: 'float', isFloating: true }), true);
});

function openPreview({ supportsDestination, expanded, floating }) {
  const sessionId = 'session';
  const tabId = 'preview-tab';
  const dock = { id: 'dock', host: 'dock', tabs: [] };
  let layout = { expanded, nodes: { dock }, floats: [], tabs: {} };
  const inventory = [];
  const calls = [];
  const actions = {
    floatTab(session, id) {
      assert.equal(session, sessionId);
      assert.equal(id, tabId);
      calls.push('float');
      const window = { id: 'window', host: 'float', tabs: [id] };
      layout = { ...layout, nodes: { dock, window }, floats: [window.id] };
    },
    setExpanded(session, next) {
      assert.equal(session, sessionId);
      calls.push('setExpanded');
      layout = { ...layout, expanded: next };
    },
  };

  function openNative(address, { kind, destination }) {
    const useFloat = supportsDestination && destination === 'float';
    const pane = { id: useFloat ? 'window' : 'dock', host: useFloat ? 'float' : 'dock', tabs: [tabId] };
    const tab = { id: tabId, sessionId, kind, contentId: address };
    layout = { expanded: useFloat ? expanded : true, nodes: { dock, [pane.id]: pane },
      floats: useFloat ? [pane.id] : [], tabs: { [tabId]: tab } };
    inventory.push(tab);
    calls.push('open');
  }

  const sidebar = {
    mounted: { getSnapshot: () => sessionId },
    mountedSurface: () => ({ layout }),
    openTabs: { getSnapshot: () => inventory },
    openResource: openNative,
    actionsFor: () => actions,
  };
  const collections = createPreviewCollections(sidebar, openNative, () => {});
  const entry = collections.record('group', sessionId, newCollectionAddress());
  const target = normalizePreviewFile({ absolute: '/tmp/report.txt' });
  assert.equal(collections.open(entry, sessionId, [target], undefined, { floating, focus: false }), true);
  assert.equal(entry.tabId, tabId);
  assert.equal(entry.stack.tabs[0].file.name, 'report.txt');
  return { layout, calls };
}

test('a host that opens into the dock floats the preview on the first open', () => {
  for (const expanded of [true, false]) {
    const result = openPreview({ supportsDestination: false, expanded, floating: true });
    assert.deepEqual(result.layout.floats, ['window']);
    assert.deepEqual(result.layout.nodes.dock.tabs, []);
    assert.equal(result.layout.expanded, expanded);
    assert.deepEqual(result.calls, expanded ? ['open', 'float'] : ['open', 'float', 'setExpanded']);
  }
});

test('native floating and regular docked previews each keep their original placement', () => {
  for (const floating of [true, false]) {
    const result = openPreview({ supportsDestination: true, expanded: true, floating });
    assert.deepEqual(result.layout.floats, floating ? ['window'] : []);
    assert.deepEqual(result.calls, ['open']);
  }
});
