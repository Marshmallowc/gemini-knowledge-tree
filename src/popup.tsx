import { useState, useEffect } from "react"

// 类型定义
interface ConversationNode {
  role: "user" | "model"
  text: string
  timestamp?: number
}

interface TreeNode {
  name: string
  children: TreeNode[]
}

interface KnowledgeTree {
  id: string
  source: string
  timestamp: number
  conversations: ConversationNode[]
  tree?: TreeNode[]
  savedAt: string
}

// 递归渲染树节点
function RenderTreeNode({ node, depth = 0 }: { node: TreeNode; depth?: number }) {
  const [expanded, setExpanded] = useState(depth < 2)
  const hasChildren = node.children && node.children.length > 0

  return (
    <div style={{ marginLeft: depth * 16, marginTop: 4 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 4,
          cursor: hasChildren ? "pointer" : "default",
          padding: "4px 8px",
          borderRadius: 4,
          backgroundColor: depth === 0 ? "#f3f4f6" : "transparent",
          fontSize: depth === 0 ? 13 : 12,
          fontWeight: depth === 0 ? 600 : 400
        }}
        onClick={() => hasChildren && setExpanded(!expanded)}
      >
        {hasChildren ? (
          <span style={{ color: "#6366f1", fontSize: 10 }}>
            {expanded ? "▼" : "▶"}
          </span>
        ) : (
          <span style={{ color: "#d1d5db", fontSize: 10 }}>•</span>
        )}
        <span style={{ color: "#374151" }}>{node.name}</span>
      </div>
      {hasChildren && expanded && (
        <div>
          {node.children.map((child, i) => (
            <RenderTreeNode key={i} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  )
}

// 对话节点组件
function ConversationNodeView({ node }: { node: ConversationNode }) {
  const [expanded, setExpanded] = useState(false)
  const isUser = node.role === "user"
  const preview = node.text.slice(0, 60) + (node.text.length > 60 ? "..." : "")
  const hasMore = node.text.length > 60

  return (
    <div style={{ marginTop: 4 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 4,
          fontSize: 11
        }}
      >
        {hasMore && (
          <button
            onClick={() => setExpanded(!expanded)}
            style={{
              background: "none",
              border: "none",
              padding: 0,
              cursor: "pointer",
              color: "#6366f1",
              fontSize: 10
            }}
          >
            {expanded ? "▼" : "▶"}
          </button>
        )}
        {!hasMore && <span style={{ minWidth: 16, color: "#9ca3af" }}>•</span>}
        <span
          style={{
            color: isUser ? "#22c55e" : "#3b82f6",
            fontWeight: 600
          }}
        >
          {isUser ? "用户" : "AI"}
        </span>
      </div>
      <div
        style={{
          marginLeft: 20,
          padding: "4px 8px",
          backgroundColor: isUser ? "#f0fdf4" : "#eff6ff",
          borderRadius: 6,
          fontSize: 11,
          color: "#374151",
          lineHeight: 1.4
        }}
      >
        {expanded ? node.text : preview}
      </div>
    </div>
  )
}

// 知识树卡片组件
function KnowledgeTreeCard({ tree }: { tree: KnowledgeTree }) {
  const [viewMode, setViewMode] = useState<"tree" | "chat">("tree")
  const [expanded, setExpanded] = useState(false)
  const date = new Date(tree.savedAt).toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  })

  return (
    <div
      style={{
        border: "1px solid #e5e7eb",
        borderRadius: 8,
        padding: 12,
        marginBottom: 8,
        backgroundColor: "#fff"
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          cursor: "pointer"
        }}
        onClick={() => setExpanded(!expanded)}
      >
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#1f2937" }}>
            {tree.source === "gemini" ? "Gemini" : tree.source} 对话
            {tree.tree && tree.tree.length > 0 && " · 树已生成"}
          </div>
          <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 2 }}>
            {date} · {tree.conversations.length} 条消息
          </div>
        </div>
        <span style={{ color: "#6366f1", fontSize: 12 }}>
          {expanded ? "收起" : "展开"}
        </span>
      </div>

      {expanded && (
        <div style={{ marginTop: 12 }}>
          {/* 视图切换 */}
          <div
            style={{
              display: "flex",
              gap: 8,
              marginBottom: 12,
              borderBottom: "1px solid #e5e7eb",
              paddingBottom: 8
            }}
          >
            <button
              onClick={() => setViewMode("tree")}
              style={{
                padding: "4px 12px",
                fontSize: 11,
                backgroundColor: viewMode === "tree" ? "#6366f1" : "transparent",
                color: viewMode === "tree" ? "#fff" : "#6b7280",
                border: "1px solid",
                borderColor: viewMode === "tree" ? "#6366f1" : "#e5e7eb",
                borderRadius: 4,
                cursor: "pointer"
              }}
            >
              知识树
            </button>
            <button
              onClick={() => setViewMode("chat")}
              style={{
                padding: "4px 12px",
                fontSize: 11,
                backgroundColor: viewMode === "chat" ? "#6366f1" : "transparent",
                color: viewMode === "chat" ? "#fff" : "#6b7280",
                border: "1px solid",
                borderColor: viewMode === "chat" ? "#6366f1" : "#e5e7eb",
                borderRadius: 4,
                cursor: "pointer"
              }}
            >
              原始对话
            </button>
          </div>

          {/* 知识树视图 */}
          {viewMode === "tree" && (
            <div>
              {tree.tree && tree.tree.length > 0 ? (
                tree.tree.map((node, i) => (
                  <RenderTreeNode key={i} node={node} depth={0} />
                ))
              ) : (
                <div style={{ color: "#9ca3af", fontSize: 12, textAlign: "center", padding: "20px 0" }}>
                  暂无树结构
                </div>
              )}
            </div>
          )}

          {/* 对话视图 */}
          {viewMode === "chat" && (
            <div>
              {tree.conversations.map((node, i) => (
                <ConversationNodeView key={i} node={node} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// 主组件
function Popup() {
  const [trees, setTrees] = useState<KnowledgeTree[]>([])
  const [status, setStatus] = useState<"ready" | "testing" | "connected" | "error">("ready")

  // 读取存储的数据
  useEffect(() => {
    chrome.storage.local.get(["knowledgeTrees"], (result) => {
      if (result.knowledgeTrees) {
        setTrees(result.knowledgeTrees)
      }
    })
  }, [])

  // 测试连接
  const handleTest = async () => {
    setStatus("testing")
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (tab.id) {
        await chrome.tabs.sendMessage(tab.id, { type: "TEST_CONNECTION" })
        setStatus("connected")
      }
    } catch {
      setStatus("error")
    }
    setTimeout(() => setStatus("ready"), 2000)
  }

  // 新标签页打开
  const handleOpenNewTab = () => {
    chrome.tabs.create({ url: chrome.runtime.getURL("popup.html") })
  }

  // 清除历史
  const handleClear = () => {
    chrome.storage.local.set({ knowledgeTrees: [] }, () => {
      setTrees([])
    })
  }

  return (
    <div
      style={{
        padding: 16,
        minWidth: 320,
        maxWidth: 480,
        maxHeight: 600,
        overflow: "auto",
        fontFamily: "system-ui, -apple-system, sans-serif",
        backgroundColor: "#f9fafb"
      }}
    >
      {/* 头部 */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12
        }}
      >
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>🌲 知识树</h2>
        <button
          onClick={handleOpenNewTab}
          style={{
            padding: "4px 8px",
            fontSize: 11,
            backgroundColor: "#6366f1",
            color: "#fff",
            border: "none",
            borderRadius: 4,
            cursor: "pointer"
          }}
        >
          新窗口打开
        </button>
      </div>

      {/* 连接测试 */}
      <button
        onClick={handleTest}
        style={{
          width: "100%",
          padding: "8px 12px",
          marginBottom: 12,
          backgroundColor:
            status === "connected" ? "#22c55e" : status === "error" ? "#ef4444" : "#6366f1",
          color: "#fff",
          border: "none",
          borderRadius: 6,
          cursor: "pointer",
          fontSize: 13
        }}
      >
        {status === "ready" && "测试连接"}
        {status === "testing" && "测试中..."}
        {status === "connected" && "✅ 连接成功"}
        {status === "error" && "❌ 连接失败"}
      </button>

      {/* 知识树列表 */}
      {trees.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            color: "#9ca3af",
            fontSize: 13,
            padding: "20px 0"
          }}
        >
          暂无提取记录
          <div style={{ fontSize: 11, marginTop: 4 }}>在 Gemini 对话中点击按钮提取</div>
        </div>
      ) : (
        <div>
          <div style={{ fontSize: 11, color: "#6b7280", marginBottom: 8 }}>
            共 {trees.length} 条记录
          </div>
          {trees.map((tree) => (
            <KnowledgeTreeCard key={tree.id} tree={tree} />
          ))}
          <button
            onClick={handleClear}
            style={{
              width: "100%",
              padding: "6px 12px",
              marginTop: 8,
              backgroundColor: "transparent",
              color: "#9ca3af",
              border: "1px solid #e5e7eb",
              borderRadius: 6,
              cursor: "pointer",
              fontSize: 12
            }}
          >
            清除全部记录
          </button>
        </div>
      )}
    </div>
  )
}

export default Popup
