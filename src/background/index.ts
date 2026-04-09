import type { PlasmoBackground } from "plasmo"

export const background: PlasmoBackground = {
  serviceWorker: {
    type: "module"
  }
}

// 消息类型定义
interface ExtractMessage {
  type: "EXTRACT_KNOWLEDGE_TREE"
  payload: {
    source: string
    timestamp: number
    conversations: Array<{
      role: "user" | "model"
      text: string
      timestamp?: number
    }>
  }
}

// Firestore 预留接口
async function saveToFirestore(data: ExtractMessage["payload"]): Promise<void> {
  // TODO: 实现 Firebase Firestore 接入逻辑
  // 预计接入方式：
  // 1. import { collection, addDoc } from "firebase/firestore"
  // 2. const db = getFirestore(firebaseApp)
  // 3. await addDoc(collection(db, "knowledge_trees"), data)

  console.log("[KnowledgeTree] saveToFirestore 预留调用:", data)
  throw new Error("Firestore 接入待实现")
}

// 消息处理器
chrome.runtime.onMessage.addListener(
  (message: ExtractMessage, _sender, sendResponse) => {
    console.log("[KnowledgeTree] Background 收到消息:", message)

    if (message.type === "EXTRACT_KNOWLEDGE_TREE") {
      const { payload } = message

      // 组装统一 JSON 结构
      const structuredData = {
        source: payload.source || "gemini",
        timestamp: payload.timestamp || Date.now(),
        conversations: payload.conversations,
        // 预留扩展字段
        metadata: {
          extractedAt: new Date().toISOString(),
          version: "0.1.0"
        }
      }

      // 在 console 中打印
      console.group("[KnowledgeTree] 结构化数据")
      console.log(JSON.stringify(structuredData, null, 2))
      console.groupEnd()

      // 保存到 Firestore（预留）
      saveToFirestore(structuredData)
        .then(() => {
          sendResponse({ success: true, message: "数据已保存" })
        })
        .catch((error) => {
          console.error("[KnowledgeTree] Firestore 保存失败:", error)
          // 即使 Firestore 失败，也返回成功（数据已在 console）
          sendResponse({
            success: true,
            message: "数据已提取（云端同步待实现）",
            warning: error.message
          })
        })

      // 异步响应
      return true
    }

    return false
  }
)

// 安装事件
chrome.runtime.onInstalled.addListener((details) => {
  console.log("[KnowledgeTree] 插件安装:", details.reason)
})

// 激活事件
chrome.runtime.onStartup.addListener(() => {
  console.log("[KnowledgeTree] Service Worker 启动")
})
