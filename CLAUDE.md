# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Status

**MVP Complete** - Data extraction闭环已实现并测试通过。

### 已完成

- Button injection into Gemini responses
- Multi-container support: each conversation has its own `.conversation-container`, extraction correctly identifies current container via `button.closest(".conversation-container")`
- Data extraction: user text from `.query-text-line`, AI text from `.markdown` (excludes `.model-thoughts`)
- Background worker receives and logs structured JSON
- Popup connection test functionality

### 下一步（待开发）

- Firebase Firestore 数据持久化（`saveToFirestore` 是空壳）
- 知识树可视化（思维导图）
- 提取历史记录

## Build Commands

```bash
npm run dev    # Development mode with hot reload
npm run build  # Production build to build/chrome-mv3-prod/
```

After building, load the `build/chrome-mv3-prod/` directory as an unpacked Chrome extension.

## Architecture

This is a Chrome extension MVP using **Plasmo framework** (React + TypeScript for Chrome extensions).

### Extension Flow

```mermaid
sequenceDiagram
    participant User
    participant CS as Content Script
    participant BG as Background Worker

    User->>CS: Click "🌲 提取为知识树" button
    CS->>CS: button.closest(".conversation-container")
    CS->>CS: Extract conversations from container
    CS->>BG: chrome.runtime.sendMessage(EXTRACT_KNOWLEDGE_TREE)
    BG->>BG: Log structured JSON
    BG->>BG: saveToFirestore() [stub]
```

1. **Content Script** (`src/contents/content.ts`) - Injected into Gemini pages
   - Injects a "🌲 提取为知识树" button into `.response-footer` of each `model-response`
   - Uses `button.closest(".conversation-container")` to find the correct container (page has 9 containers)
   - Extracts text from `.query-text-line` (user) and `.markdown` (model)
   - Sends data via `chrome.runtime.sendMessage` with type `EXTRACT_KNOWLEDGE_TREE`

2. **Background Worker** (`src/background/index.ts`) - Service Worker
   - Receives `EXTRACT_KNOWLEDGE_TREE` messages
   - Assembles JSON with `source`, `timestamp`, `conversations`, and `metadata`
   - Logs structured data to console
   - `saveToFirestore()` is a placeholder stub that throws "Firestore 接入待实现"

3. **Popup** (`src/popup.tsx`) - Connection test UI
   - Tests if content script is reachable on current page

### Key Technical Notes

- **CSP Compliance**: All DOM injections use `document.createElement()` + `textContent`, never innerHTML with dynamic content
- **DOM Selectors**: Target Angular component tags (`user-query`, `model-response`) and their specific child classes
- **MutationObserver**: Watches for dynamic DOM additions to inject buttons into newly rendered responses
- **ISOLATED world**: Content script runs in default ISOLATED world (not MAIN) - `sendMessage` works without explicit extension ID

### Target Domains

- `https://*.google.com/*`
- `https://gemini.google.com/*`
- `https://adilia.dpdns.org/*`

## File Structure

```
src/
  contents/content.ts    # Content script (injection + extraction)
  background/index.ts    # Background service worker
  popup.tsx              # Popup UI
  env.d.ts               # TypeScript declarations
assets/icon.png          # Source icon
build/chrome-mv3-prod/   # Built extension output
blog/                    # Personal notes (gitignored)
```

## Repository

- GitHub: https://github.com/Marshmallowc/gemini-knowledge-tree
- Branch: main
