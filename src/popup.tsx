import { useState } from "react"

function Popup() {
  const [status, setStatus] = useState("ready")

  const handleTest = async () => {
    setStatus("testing")
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (tab.id) {
        const response = await chrome.tabs.sendMessage(tab.id, {
          type: "TEST_CONNECTION"
        })
        console.log("[KnowledgeTree] 连接测试响应:", response)
        setStatus("connected")
      }
    } catch (error) {
      console.error("[KnowledgeTree] 连接测试失败:", error)
      setStatus("error")
    }
    setTimeout(() => setStatus("ready"), 2000)
  }

  return (
    <div style={{
      padding: "16px",
      minWidth: "200px",
      fontFamily: "system-ui, -apple-system, sans-serif"
    }}>
      <h2 style={{ margin: "0 0 12px", fontSize: "16px", fontWeight: 600 }}>
        🌲 Gemini 知识树
      </h2>
      <p style={{ margin: "0 0 12px", fontSize: "13px", color: "#666" }}>
        在 Gemini 对话中点击按钮提取知识树
      </p>
      <button
        onClick={handleTest}
        style={{
          width: "100%",
          padding: "8px 12px",
          backgroundColor: status === "connected" ? "#22c55e" :
                          status === "error" ? "#ef4444" : "#6366f1",
          color: "#fff",
          border: "none",
          borderRadius: "6px",
          cursor: "pointer",
          fontSize: "13px"
        }}
      >
        {status === "ready" && "测试连接"}
        {status === "testing" && "测试中..."}
        {status === "connected" && "✅ 连接成功"}
        {status === "error" && "❌ 连接失败"}
      </button>
    </div>
  )
}

export default Popup
