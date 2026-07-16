/**
 * Cache Visualizer (LRU/LFU)
 * ==========================
 * A beginner-friendly cache simulator using plain arrays and objects.
 * No Map, no linked lists, no external libraries.
 */

// ─── State ───────────────────────────────────────────────────────────────

/** @type {number} Maximum number of items the cache can hold */
let capacity = 4;

/** @type {'lru' | 'lfu'} Current eviction policy */
let policy = 'lru';

/**
 * Storage for cache entries.
 * Each entry: { key, value, frequency, lastUsed }
 * Stored as a plain array — easy to read and explain in interviews.
 */
let entries = [];

/**
 * Order array tracks eviction priority.
 * Index 0 = highest priority (kept), last index = first to evict.
 * For LRU: sorted by recency (most recent at front).
 * For LFU: sorted by frequency (most frequent at front), ties broken by recency.
 */
let order = [];

/** Keys currently animating out (eviction fade) */
let evictingKeys = [];

/** Demo playback flag */
let demoRunning = false;

// ─── DOM References ────────────────────────────────────────────────────────

const capacityInput = document.getElementById('capacity');
const keyInput = document.getElementById('key-input');
const valueInput = document.getElementById('value-input');
const btnAdd = document.getElementById('btn-add');
const btnAccess = document.getElementById('btn-access');
const btnDemo = document.getElementById('btn-demo');
const btnReset = document.getElementById('btn-reset');
const cacheSlotsEl = document.getElementById('cache-slots');
const cacheStatusEl = document.getElementById('cache-status');
const eventLogEl = document.getElementById('event-log');
const policyRadios = document.querySelectorAll('input[name="policy"]');

// ─── Helper: Find entry index by key ─────────────────────────────────────

/**
 * Search the entries array for a matching key.
 * Returns the index, or -1 if not found.
 */
function findEntryIndex(key) {
  for (let i = 0; i < entries.length; i++) {
    if (entries[i].key === key) {
      return i;
    }
  }
  return -1;
}

// ─── Helper: Rebuild order array ───────────────────────────────────────────

/**
 * Re-sort the order array based on the active policy.
 * Called after every access or insert in LFU mode.
 * In LRU mode, we move items manually with filter + unshift instead.
 */
function rebuildOrder() {
  const keys = [];
  for (let i = 0; i < entries.length; i++) {
    keys.push(entries[i].key);
  }

  if (policy === 'lru') {
    // Most recently used at front, least recent at back (eviction target)
    keys.sort(function (a, b) {
      const entryA = entries[findEntryIndex(a)];
      const entryB = entries[findEntryIndex(b)];
      return entryB.lastUsed - entryA.lastUsed;
    });
    order = keys;
    return;
  }

  // LFU: sort keys by frequency (ascending), then by lastUsed (ascending)
  // After sorting ascending, we reverse so most frequent is at front
  keys.sort(function (a, b) {
    const entryA = entries[findEntryIndex(a)];
    const entryB = entries[findEntryIndex(b)];

    if (entryA.frequency !== entryB.frequency) {
      return entryA.frequency - entryB.frequency;
    }
    return entryA.lastUsed - entryB.lastUsed;
  });

  // Reverse: highest frequency / most recent tie → front (safe from eviction)
  order = keys.reverse();
}

/**
 * Move a key to the front of the order array (most recently used).
 * Used by LRU on every hit or insert.
 */
function moveToFront(key) {
  order = order.filter(function (k) {
    return k !== key;
  });
  order.unshift(key);
}

// ─── Core: Eviction ────────────────────────────────────────────────────────

/**
 * Remove the least-priority item from the cache.
 * Always evicts the LAST item in the order array.
 * Returns the evicted entry, or null if cache is empty.
 */
function evict() {
  if (order.length === 0) {
    return null;
  }

  const evictedKey = order[order.length - 1];
  order.pop();

  const idx = findEntryIndex(evictedKey);
  if (idx === -1) {
    return null;
  }

  const evicted = entries[idx];
  entries = entries.filter(function (e) {
    return e.key !== evictedKey;
  });

  return evicted;
}

// ─── Core: put(key, value) ─────────────────────────────────────────────────

/**
 * Insert or update a key-value pair in the cache.
 * If the key already exists, update its value and mark it as recently used.
 * If the cache is full, evict the least-priority item first.
 */
function put(key, value) {
  const now = Date.now();
  const idx = findEntryIndex(key);

  if (idx !== -1) {
    // Key already exists — update value and bump priority
    entries[idx].value = value;
    entries[idx].lastUsed = now;

    if (policy === 'lru') {
      moveToFront(key);
    } else {
      entries[idx].frequency += 1;
      rebuildOrder();
    }

    return { type: 'update', key: key, value: value };
  }

  // New key — check if we need to evict
  let evicted = null;
  if (entries.length >= capacity) {
    evicted = evict();
  }

  // Add new entry
  entries.push({
    key: key,
    value: value,
    frequency: 1,
    lastUsed: now
  });

  if (policy === 'lru') {
    moveToFront(key);
  } else {
    rebuildOrder();
  }

  return { type: 'insert', key: key, value: value, evicted: evicted };
}

// ─── Core: get(key) ────────────────────────────────────────────────────────

/**
 * Access a key in the cache.
 * Returns the value on a hit, or null on a miss.
 * On hit, marks the key as recently used (LRU) or increments frequency (LFU).
 */
function get(key) {
  const idx = findEntryIndex(key);

  if (idx === -1) {
    return { type: 'miss', key: key };
  }

  const now = Date.now();
  entries[idx].lastUsed = now;

  if (policy === 'lru') {
    moveToFront(key);
  } else {
    entries[idx].frequency += 1;
    rebuildOrder();
  }

  return { type: 'hit', key: key, value: entries[idx].value };
}

// ─── Render: Draw cache slots on screen ────────────────────────────────────

/**
 * Render the current cache state into the slot boxes.
 * Highlights keys that were just accessed, inserted, or evicted.
 */
function render(highlightKey, animationType) {
  cacheStatusEl.textContent = entries.length + ' / ' + capacity + ' items';

  let html = '';

  // Show filled slots in order (front = left)
  for (let i = 0; i < capacity; i++) {
    const key = order[i];
    const idx = key !== undefined ? findEntryIndex(key) : -1;
    const entry = idx !== -1 ? entries[idx] : null;

    let classes = 'cache-slot';
    if (!entry) {
      classes += ' empty';
    }
    if (entry && entry.key === highlightKey) {
      if (animationType === 'hit') classes += ' hit';
      if (animationType === 'insert' || animationType === 'update') classes += ' insert';
    }
    if (entry && evictingKeys.indexOf(entry.key) !== -1) {
      classes += ' evicting';
    }

    html += '<div class="' + classes + '">';
    html += '<span class="slot-index">#' + (i + 1) + '</span>';

    if (entry) {
      html += '<div class="slot-key">' + escapeHtml(String(entry.key)) + '</div>';
      html += '<div class="slot-value">' + escapeHtml(String(entry.value)) + '</div>';
      if (policy === 'lfu') {
        html += '<div class="slot-freq">freq: ' + entry.frequency + '</div>';
      }
    } else {
      html += '<div class="slot-key">—</div>';
      html += '<div class="slot-value">empty</div>';
    }

    html += '</div>';
  }

  cacheSlotsEl.innerHTML = html;
}

/** Prevent XSS in dynamically rendered text */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ─── Log: Append a message to the event log ───────────────────────────────

function logMessage(message, cssClass) {
  const p = document.createElement('p');
  p.className = 'log-entry ' + (cssClass || 'log-info');
  p.textContent = message;
  eventLogEl.insertBefore(p, eventLogEl.firstChild);

  // Keep log from growing forever
  while (eventLogEl.children.length > 50) {
    eventLogEl.removeChild(eventLogEl.lastChild);
  }
}

function logEviction(evicted) {
  if (!evicted) return;

  const reason =
    policy === 'lru'
      ? 'least recently used'
      : 'least frequently used (freq: ' + evicted.frequency + ')';

  logMessage(
    'Key "' + evicted.key + '" evicted — ' + reason,
    'log-evict'
  );
}

// ─── UI Handlers ───────────────────────────────────────────────────────────

function handleAdd() {
  const key = keyInput.value.trim();
  const value = valueInput.value.trim();

  if (key === '') {
    logMessage('Please enter a key before adding.', 'log-info');
    return;
  }
  if (value === '') {
    logMessage('Please enter a value before adding.', 'log-info');
    return;
  }

  const result = put(key, value);

  if (result.evicted) {
    evictingKeys = [result.evicted.key];
    render(result.key, result.type);
    logEviction(result.evicted);

    setTimeout(function () {
      evictingKeys = [];
      render(result.key, result.type);
    }, 400);
  }

  if (result.type === 'update') {
    logMessage('Key "' + key + '" updated to "' + value + '" (already in cache).', 'log-insert');
    render(key, 'update');
  } else {
    logMessage('Added key "' + key + '" = "' + value + '".', 'log-insert');
    render(key, 'insert');
  }

  keyInput.value = '';
  valueInput.value = '';
  keyInput.focus();
}

function handleAccess() {
  const key = keyInput.value.trim();

  if (key === '') {
    logMessage('Please enter a key to access.', 'log-info');
    return;
  }

  const result = get(key);

  if (result.type === 'miss') {
    logMessage('Cache miss — key "' + key + '" not found.', 'log-miss');
    render(null, null);
  } else {
    logMessage('Cache hit — key "' + key + '" = "' + result.value + '".', 'log-hit');
    render(key, 'hit');
  }

  keyInput.value = '';
  keyInput.focus();
}

function handleReset() {
  entries = [];
  order = [];
  evictingKeys = [];
  eventLogEl.innerHTML =
    '<p class="log-entry log-info">Cache cleared. Ready for new operations.</p>';
  render(null, null);
  logMessage('Cache reset.', 'log-info');
}

function handleCapacityChange() {
  const newCap = parseInt(capacityInput.value, 10);
  if (isNaN(newCap) || newCap < 1) {
    capacityInput.value = capacity;
    return;
  }
  if (newCap > 12) {
    capacityInput.value = 12;
    capacity = 12;
  } else {
    capacity = newCap;
  }

  // Evict excess items if capacity shrinks
  while (entries.length > capacity) {
    const evicted = evict();
    if (evicted) {
      logEviction(evicted);
    }
  }

  rebuildOrder();
  render(null, null);
  logMessage('Capacity set to ' + capacity + '.', 'log-info');
}

function handlePolicyChange() {
  for (let i = 0; i < policyRadios.length; i++) {
    if (policyRadios[i].checked) {
      policy = policyRadios[i].value;
      break;
    }
  }
  rebuildOrder();
  render(null, null);
  const label = policy === 'lru' ? 'LRU (Least Recently Used)' : 'LFU (Least Frequently Used)';
  logMessage('Policy switched to ' + label + '.', 'log-info');
}

// ─── Demo Sequence ─────────────────────────────────────────────────────────

/**
 * Preset operations that clearly show eviction behavior.
 * Steps differ slightly based on policy.
 */
const demoStepsLRU = [
  { action: 'put', key: '1', value: 'apple' },
  { action: 'put', key: '2', value: 'banana' },
  { action: 'put', key: '3', value: 'cherry' },
  { action: 'put', key: '4', value: 'date' },
  { action: 'get', key: '1' },
  { action: 'put', key: '5', value: 'elderberry' },
  { action: 'get', key: '2' },
  { action: 'put', key: '6', value: 'fig' }
];

const demoStepsLFU = [
  { action: 'put', key: 'A', value: 'alpha' },
  { action: 'put', key: 'B', value: 'beta' },
  { action: 'put', key: 'C', value: 'gamma' },
  { action: 'get', key: 'A' },
  { action: 'get', key: 'A' },
  { action: 'get', key: 'B' },
  { action: 'put', key: 'D', value: 'delta' },
  { action: 'put', key: 'E', value: 'epsilon' }
];

function runDemo() {
  if (demoRunning) return;
  demoRunning = true;
  btnDemo.disabled = true;

  handleReset();

  const steps = policy === 'lru' ? demoStepsLRU : demoStepsLFU;
  let stepIndex = 0;

  logMessage('Demo sequence started (' + policy.toUpperCase() + ').', 'log-info');

  function nextStep() {
    if (stepIndex >= steps.length) {
      demoRunning = false;
      btnDemo.disabled = false;
      logMessage('Demo sequence complete.', 'log-info');
      return;
    }

    const step = steps[stepIndex];
    stepIndex++;

    if (step.action === 'put') {
      keyInput.value = step.key;
      valueInput.value = step.value;
      handleAdd();
    } else {
      keyInput.value = step.key;
      valueInput.value = '';
      handleAccess();
    }

    setTimeout(nextStep, 900);
  }

  setTimeout(nextStep, 500);
}

// ─── Event Listeners ───────────────────────────────────────────────────────

btnAdd.addEventListener('click', handleAdd);
btnAccess.addEventListener('click', handleAccess);
btnReset.addEventListener('click', handleReset);
btnDemo.addEventListener('click', runDemo);
capacityInput.addEventListener('change', handleCapacityChange);

for (let i = 0; i < policyRadios.length; i++) {
  policyRadios[i].addEventListener('change', handlePolicyChange);
}

// Allow Enter key in inputs
keyInput.addEventListener('keydown', function (e) {
  if (e.key === 'Enter') handleAccess();
});
valueInput.addEventListener('keydown', function (e) {
  if (e.key === 'Enter') handleAdd();
});

// ─── Initial Render ────────────────────────────────────────────────────────

render(null, null);
