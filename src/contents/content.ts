import type { PlasmoCSConfig } from "plasmo"

export const config: PlasmoCSConfig = {
  matches: ["https://*.google.com/*", "https://gemini.google.com/*"],
  run_at: "document_idle"
}

// 类型定义
interface ConversationNode {
  role: "user" | "model"
  text: string
  timestamp?: number
}

interface ExtractedData {
  source: string
  timestamp: number
  conversations: ConversationNode[]
}

// 提取对话 - 从指定元素所在的容器提取
function extractConversationsFromContainer(container: Element): ConversationNode[] {
  const conversations: ConversationNode[] = []

  const userQueries = container.querySelectorAll("user-query")
  const modelResponses = container.querySelectorAll("model-response")

  userQueries.forEach((node) => {
    const textEl = node.querySelector(".query-text-line") || node.querySelector(".query-text") || node
    const text = textEl.textContent?.trim().replace(/^You said\s*/, "") || ""
    if (text && text.length > 2) {
      conversations.push({ role: "user", text })
    }
  })

  modelResponses.forEach((node) => {
    const markdownEl = node.querySelector(".markdown")
    if (!markdownEl) return
    const text = markdownEl.textContent?.trim() || ""
    if (text && text.length > 2) {
      conversations.push({ role: "model", text })
    }
  })

  return conversations
}

// 注入按钮到 model-response 区块
function injectButton(element: Element) {
  if (element.dataset["knowledgeTreeInjected"]) return

  const button = document.createElement("button")
  const span = document.createElement("span")
  span.textContent = "🌲 提取为知识树"
  button.appendChild(span)
  button.title = "点击提取完整对话为知识树"

  Object.assign(button.style, {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    marginTop: "8px",
    padding: "6px 12px",
    backgroundColor: "#6366f1",
    color: "#ffffff",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: "500",
    transition: "background-color 0.2s, transform 0.1s",
  })

  button.addEventListener("click", handleExtractClick)
  button.addEventListener("mouseenter", () => {
    button.style.backgroundColor = "#4f46e5"
  })
  button.addEventListener("mouseleave", () => {
    button.style.backgroundColor = "#6366f1"
  })
  button.addEventListener("mousedown", () => {
    button.style.transform = "scale(0.97)"
  })
  button.addEventListener("mouseup", () => {
    button.style.transform = "scale(1)"
  })

  // 优先注入到 response-footer（底部操作栏）
  const footer = element.querySelector(".response-footer")
  if (footer) {
    footer.appendChild(button)
    element.dataset["knowledgeTreeInjected"] = "true"
  } else {
    // fallback
    const structuredContent = element.querySelector("structured-content-container")
    if (structuredContent) {
      structuredContent.appendChild(button)
      element.dataset["knowledgeTreeInjected"] = "true"
    }
  }
}

// 处理按钮点击
async function handleExtractClick(event: Event) {
  event.stopPropagation()

  const button = event.target as HTMLButtonElement

  // 找到按钮所在的 conversation-container
  const container = button.closest(".conversation-container")
  if (!container) {
    console.warn("[KnowledgeTree] 未找到对话容器")
    return
  }

  // 从当前容器提取对话
  const conversations = extractConversationsFromContainer(container)

  if (conversations.length === 0) {
    console.warn("[KnowledgeTree] 未提取到对话内容")
    return
  }

  const payload: ExtractedData = {
    source: "gemini",
    timestamp: Date.now(),
    conversations
  }

  // 视觉反馈
  button.textContent = "⏳ 提取中..."
  button.disabled = true

  try {
    // 发送到 Background Service Worker
    const response = await chrome.runtime.sendMessage({
      type: "EXTRACT_KNOWLEDGE_TREE",
      payload
    })

    console.log("[KnowledgeTree] 提取成功:", payload)
    console.log("[KnowledgeTree] 后台响应:", response)

    button.textContent = "✅ 已提取"
    setTimeout(() => {
      const s = button.querySelector("span")
      if (s) s.textContent = "🌲 提取为知识树"
      button.disabled = false
    }, 2000)
  } catch (error) {
    console.error("[KnowledgeTree] 发送失败:", error)
    button.textContent = "❌ 提取失败"
    setTimeout(() => {
      const s = button.querySelector("span")
      if (s) s.textContent = "🌲 提取为知识树"
      button.disabled = false
    }, 2000)
  }
}

// 扫描并注入按钮到现有和新增的 model-response 元素
function scanAndInject() {
  // 查找所有 model-response 区块
  const modelResponses = document.querySelectorAll("model-response, [class*='model-response']")

  modelResponses.forEach((el) => {
    injectButton(el)
  })
}

// MutationObserver 处理动态加载
let observer: MutationObserver | null = null

function setupObserver() {
  if (observer) return

  observer = new MutationObserver((mutations) => {
    let shouldScan = false

    mutations.forEach((mutation) => {
      if (mutation.type === "childList" && mutation.addedNodes.length > 0) {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            const element = node as Element

            // 检查是否是新添加的 model-response 或其子元素
            if (element.tagName === "MODEL-RESPONSE" ||
                element.className?.includes("model") ||
                element.querySelector?.("model-response, [class*='model']")) {
              shouldScan = true
            }
          }
        })
      }
    })

    if (shouldScan) {
      // 防抖处理
      requestAnimationFrame(() => {
        scanAndInject()
      })
    }
  })

  observer.observe(document.body, {
    childList: true,
    subtree: true
  })
}

// 初始化
function init() {
  console.log("[KnowledgeTree] Content Script 初始化")

  // 等待 DOM 完全加载
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      scanAndInject()
      setupObserver()
    })
  } else {
    scanAndInject()
    setupObserver()
  }
}

init()

// 主动触发一次扫描（以防 DOMContentLoaded 已过）
setTimeout(scanAndInject, 1000)
setTimeout(scanAndInject, 3000)

// Popup 测试连接监听
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "TEST_CONNECTION") {
    sendResponse({ status: "connected", version: "0.1.0" })
  }
  return false
})
