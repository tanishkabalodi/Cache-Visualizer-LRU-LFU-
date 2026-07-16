# Cache Visualizer (LRU/LFU)

A frontend-only web application that simulates two classic cache eviction policies — **LRU (Least Recently Used)** and **LFU (Least Frequently Used)** — with real-time visual feedback.


---

## Project Overview

Cache Visualizer is an interactive educational tool that lets you insert and access key-value pairs in a fixed-size cache and watch exactly which item gets evicted and why. The eviction logic is implemented manually using plain JavaScript arrays — no frameworks, no backend, no external libraries.

Built for clarity over cleverness: every function is small, commented, and easy to explain in a technical interview.

---

## Features

- **Dual eviction policies** — toggle between LRU and LFU in real time
- **Configurable capacity** — set cache size from 1 to 12 slots
- **Add & Access operations** — simple, non-technical button labels with `put()` / `get()` under the hood
- **Live cache visualization** — slot boxes show keys, values, and LFU frequency counts
- **Animated feedback** — green highlight on cache hit, blue on insert, red fade-out on eviction
- **Event log** — plain-text step-by-step explanations of every operation
- **Demo sequence** — one-click auto-play of a preset operation series
- **Fully offline** — runs entirely in the browser with zero dependencies
- **Responsive layout** — works on desktop and mobile

---

## Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Semantic page structure and form controls |
| CSS3 | Modern dark-theme dashboard, animations, responsive grid |
| Vanilla JavaScript | Cache logic, DOM rendering, event handling |

No Node.js, no Express, no React/Vue/Angular, no npm packages, no Map-based shortcuts for eviction logic.

---

## LRU / LFU Concepts

### What is a cache?

A cache is a small, fast storage area that holds recently used data so future requests can be served quickly. When the cache is full and a new item arrives, something must be removed — that decision is the **eviction policy**.

### LRU — Least Recently Used

Evicts the item that has **not been accessed for the longest time**.  
*Real-world use:* CPU caches, database buffer pools, CDN edge caches.

### LFU — Least Frequently Used

Evicts the item that has been **accessed the fewest times**.  
*Real-world use:* web proxy caches, database query caches where popular items should stay.

### Key terminology

| Term | Meaning |
|---|---|
| **Cache hit** | Requested key exists in cache — fast access |
| **Cache miss** | Requested key not found — no data returned |
| **Eviction** | Removing an item to make room for a new one |
| **Capacity** | Maximum number of items the cache can hold |

---

## Project Architecture

```
User Input (HTML)
       │
       ▼
Event Handlers (script.js)
       │
       ├── put(key, value)  ──►  Update entries[] + order[]
       ├── get(key)         ──►  Update entries[] + order[]
       └── evict()          ──►  Remove last item in order[]
       │
       ▼
render()  ──►  Update cache slot boxes (DOM)
logMessage()  ──►  Append to event log (DOM)
```

**Data structures:**

- `entries` — plain array of `{ key, value, frequency, lastUsed }` objects
- `order` — plain array of keys; index 0 = safest, last index = next to evict

---

## Folder Structure

```
lrulfuproject/
├── Code/
│   ├── index.html      # Page structure and UI panels
│   ├── style.css       # Dashboard styles and animations
│   └── script.js       # Cache logic (put, get, evict, render)
├── README.md           # This file — GitHub-facing documentation
├── INTERVIEW_GUIDE.md  # Interview Q&A reference (personal use)
└── PROJECT_SUMMARY.md  # One-page revision sheet (personal use)
```

---

## How to Run

1. Clone or download this repository.
2. Open `Code/index.html` in any modern browser (Chrome, Firefox, Edge, Safari).
3. No installation, no build step, no server required.

```
# Option A: Double-click Code/index.html

# Option B: Use a local file server (optional)
cd Code
python -m http.server 8080
# Then open http://localhost:8080
```

---



## Future Enhancements

- [ ] FIFO (First In, First Out) eviction policy
- [ ] MRU (Most Recently Used) policy for comparison
- [ ] Step-by-step mode with forward/back controls
- [ ] Export event log as text
- [ ] Custom demo sequence builder
- [ ] Side-by-side LRU vs LFU comparison view
- [ ] Dark/light theme toggle

---


*Built with vanilla HTML, CSS, and JavaScript. Designed for learning and interview preparation.*
