import type { PlasmoBackground } from "plasmo"

export const background: PlasmoBackground = {
  serviceWorker: {
    type: "module"
  }
}

// API Key（请替换为你的 key，或使用环境变量）
const DEEPSEEK_API_KEY = "sk-eb3233f981e94018a4bb14ab2bcc66de"
const DEEPSEEK_API_URL = "https://api.deepseek.com/chat/completions"

// 消息类型定义
interface ConversationNode {
  role: "user" | "model"
  text: string
  timestamp?: number
}

interface ExtractMessage {
  type: "EXTRACT_KNOWLEDGE_TREE"
  payload: {
    source: string
    timestamp: number
    conversations: ConversationNode[]
  }
}

interface TreeNode {
  name: string
  children: TreeNode[]
}

// 调用 DeepSeek 生成知识树
async function generateKnowledgeTree(conversations: ConversationNode[]): Promise<TreeNode[]> {
  // 构建 prompt
  const conversationText = conversations
    .map((c) => `${c.role === "user" ? "用户" : "AI"}: ${c.text}`)
    .join("\n\n")

  const prompt = `分析以下 AI 对话内容，提取出知识树结构。

要求：
1. 识别主要话题作为根节点
2. 识别子话题和关键概念作为子节点
3. 返回 JSON 格式的树结构
4. 节点名称要简洁（不超过 20 字）
5. 最多返回 3 层深度
6. 每个主要话题一个根节点

对话内容：
${conversationText}

请返回 JSON 格式（只返回 JSON，不要其他内容）：
{
  "trees": [
    {
      "name": "主题名称",
      "children": [
        {
          "name": "子主题",
          "children": [
            { "name": "具体概念", "children": [] }
          ]
        }
      ]
    }
  ]
}`

  const response = await fetch(DEEPSEEK_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${DEEPSEEK_API_KEY}`
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages: [
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.3,
      max_tokens: 2000
    })
  })

  if (!response.ok) {
    throw new Error(`DeepSeek API 错误: ${response.status}`)
  }

  const data = await response.json()
  const content = data.choices?.[0]?.message?.content || ""

  // 解析 JSON 响应
  try {
    // 尝试提取 JSON（可能包含在 ```json ``` 中）
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      return parsed.trees || []
    }
    return []
  } catch (e) {
    console.error("[KnowledgeTree] 解析 LLM 返回失败:", e, content)
    return []
  }
}

// 保存到 chrome.storage.local
async function saveToStorage(data: {
  source: string
  timestamp: number
  conversations: ConversationNode[]
  tree?: TreeNode[]
}): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(["knowledgeTrees"], (result) => {
      const trees = result.knowledgeTrees || []
      trees.unshift({
        id: Date.now().toString(),
        ...data,
        savedAt: new Date().toISOString()
      })
      // 只保留最近 50 条
      const trimmed = trees.slice(0, 50)
      chrome.storage.local.set({ knowledgeTrees: trimmed }, () => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError)
        } else {
          resolve()
        }
      })
    })
  })
}

// 消息处理器
chrome.runtime.onMessage.addListener(
  async (message: ExtractMessage, _sender, sendResponse) => {
    console.log("[KnowledgeTree] Background 收到消息:", message)

    if (message.type === "EXTRACT_KNOWLEDGE_TREE") {
      const { payload } = message

      // 组装统一 JSON 结构
      const structuredData = {
        source: payload.source || "gemini",
        timestamp: payload.timestamp || Date.now(),
        conversations: payload.conversations,
        metadata: {
          extractedAt: new Date().toISOString(),
          version: "0.2.0"
        }
      }

      // 在 console 中打印原始数据
      console.group("[KnowledgeTree] 提取的对话")
      console.log(JSON.stringify(structuredData, null, 2))
      console.groupEnd()

      // 调用 LLM 生成知识树
      console.log("[KnowledgeTree] 正在调用 DeepSeek 生成知识树...")
      let tree: TreeNode[] = []
      try {
        tree = await generateKnowledgeTree(payload.conversations)
        console.log("[KnowledgeTree] 生成的树结构:", JSON.stringify(tree, null, 2))
      } catch (e) {
        console.error("[KnowledgeTree] LLM 调用失败:", e)
      }

      // 保存到 chrome.storage.local
      const dataWithTree = { ...structuredData, tree }
      saveToStorage(dataWithTree)
        .then(() => {
          console.log("[KnowledgeTree] 已保存到本地存储")
          sendResponse({
            success: true,
            message: tree.length > 0 ? "知识树已生成" : "数据已保存（树生成失败）",
            tree
          })
        })
        .catch((error) => {
          console.error("[KnowledgeTree] 本地保存失败:", error)
          sendResponse({
            success: true,
            message: "数据已提取（本地存储失败）",
            warning: error.message,
            tree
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
