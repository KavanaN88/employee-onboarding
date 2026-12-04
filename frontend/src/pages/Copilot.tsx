import { useEffect, useRef, useState, useCallback } from "react";
import {
  BookOpen,
  Bot,
  Code2,
  FolderOpen,
  MessageSquare,
  Pencil,
  Plus,
  Send,
  Star,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { api, User } from "../api";
import {
  getCopilotConversations,
  createConversation,
  getConversation,
  renameConversation,
  deleteConversation,
  sendCopilotMessage,
} from "../api";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Conversation {
  id: number;
  title: string;
  updated_at: string;
  last_message?: string;
}

interface Message {
  id: number;
  sender: "user" | "ai";
  content: string;
  created_at: string;
}

// ─── Suggestion cards ─────────────────────────────────────────────────────────

const SUGGESTIONS = [
  { icon: BookOpen, title: "Learn Something New", prompt: "Teach me about " },
  { icon: Code2, title: "Help With Coding", prompt: "Help me debug this code: " },
  { icon: FolderOpen, title: "Work on a Project", prompt: "Help me plan my project: " },
  { icon: TrendingUp, title: "Improve My Skills", prompt: "What skills should I develop to advance my career?" },
  { icon: MessageSquare, title: "Interview Prep", prompt: "Conduct a mock interview for a software engineering role" },
  { icon: Star, title: "Career Guidance", prompt: "Help me plan my career growth in technology" },
];

// ─── Markdown renderer ────────────────────────────────────────────────────────

function renderMarkdown(text: string): string {
  let html = text
    // escape HTML entities first
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Code blocks ```lang\n...\n```
  html = html.replace(/```(\w*)\n?([\s\S]*?)```/g, (_match, _lang, code) => {
    const id = `cb-${Math.random().toString(36).slice(2, 8)}`;
    return `<div style="position:relative;margin:8px 0;border-radius:8px;overflow:hidden;background:#071426;border:1px solid #263B55">
      <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 12px;background:rgba(255,255,255,0.04);font-size:11px;color:#A8B4C7">
        <span>${_lang || "code"}</span>
        <button id="${id}" onclick="(function(){var el=document.getElementById('${id}');var t=el.getAttribute('data-code');navigator.clipboard.writeText(t);el.textContent='Copied!';setTimeout(()=>{el.textContent='Copy'},1500)})()" data-code="${code.replace(/"/g, "&quot;")}" style="background:none;border:none;color:#A8B4C7;cursor:pointer;font-size:11px;padding:2px 6px;border-radius:4px;hover:background:rgba(255,255,255,0.1)">Copy</button>
      </div>
      <pre style="margin:0;padding:12px;overflow-x:auto;font-family:monospace;font-size:13px;color:#F8FAFC;white-space:pre"><code>${code}</code></pre>
    </div>`;
  });

  // Inline code `code`
  html = html.replace(/`([^`]+)`/g, '<code style="background:#071426;color:#26D7E8;padding:2px 5px;border-radius:4px;font-family:monospace;font-size:0.9em">$1</code>');

  // Headers
  html = html.replace(/^### (.+)$/gm, '<h3 style="font-size:1em;font-weight:700;color:#F8FAFC;margin:12px 0 6px">$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h3 style="font-size:1.1em;font-weight:700;color:#F8FAFC;margin:14px 0 6px">$1</h3>');
  html = html.replace(/^# (.+)$/gm, '<h3 style="font-size:1.2em;font-weight:700;color:#F8FAFC;margin:16px 0 8px">$1</h3>');

  // Bold
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong style="color:#F8FAFC;font-weight:600">$1</strong>');

  // Italic
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

  // Numbered lists
  html = html.replace(/^(\d+)\. (.+)$/gm, '<li style="margin:3px 0;padding-left:4px">$2</li>');
  html = html.replace(/(<li[^>]*>.*<\/li>\n?)+/g, (m) => {
    if (m.includes('list-style:decimal') || m.match(/^\d/)) return m;
    return `<ol style="margin:6px 0;padding-left:20px;list-style:decimal">${m}</ol>`;
  });

  // Unordered lists
  html = html.replace(/^- (.+)$/gm, '<li style="margin:3px 0;padding-left:4px">$1</li>');
  html = html.replace(/(<li[^>]*>.*<\/li>\n?)+/g, (m) =>
    m.includes('<ol') ? m : `<ul style="margin:6px 0;padding-left:20px;list-style:disc">${m}</ul>`
  );

  // Paragraphs — split by double newline
  const parts = html.split(/\n\n+/);
  html = parts
    .map((part) => {
      const trimmed = part.trim();
      if (!trimmed) return "";
      if (trimmed.startsWith("<")) return trimmed;
      return `<p style="margin:6px 0;line-height:1.6">${trimmed.replace(/\n/g, "<br>")}</p>`;
    })
    .join("\n");

  return html;
}

// ─── Loading dots ─────────────────────────────────────────────────────────────

function LoadingDots() {
  return (
    <div style={{ display: "flex", gap: 4, padding: "4px 0", alignItems: "center" }}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            backgroundColor: "#A8B4C7",
            display: "inline-block",
            animation: `copilot-bounce 1.4s ease-in-out ${i * 0.16}s infinite`,
          }}
        />
      ))}
      <style>{`
        @keyframes copilot-bounce {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
          40% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
}

// ─── Timestamp ────────────────────────────────────────────────────────────────

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString([], { month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

// ─── Main component ───────────────────────────────────────────────────────────

interface CopilotProps {
  user?: User;
}

export default function Copilot({ user }: CopilotProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [convLoading, setConvLoading] = useState(false);
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [hoveredConvId, setHoveredConvId] = useState<number | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(user || null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load current user if not passed as prop
  useEffect(() => {
    if (!user) {
      api<User>("/auth/me").then(setCurrentUser).catch(() => {});
    }
  }, [user]);

  // Load conversations
  useEffect(() => {
    getCopilotConversations()
      .then((data) => setConversations(data || []))
      .catch(() => setConversations([]));
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Auto-resize textarea
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  };

  const loadConversation = async (id: number) => {
    setActiveConversationId(id);
    setConvLoading(true);
    try {
      const data = await getConversation(id);
      setMessages(data.messages || []);
    } catch {
      setMessages([]);
    } finally {
      setConvLoading(false);
    }
  };

  const handleNewConversation = async () => {
    try {
      const conv = await createConversation("New Conversation");
      setConversations((prev) => [conv, ...prev]);
      setActiveConversationId(conv.id);
      setMessages([]);
    } catch {
      // ignore
    }
  };

  const handleSendMessage = useCallback(async () => {
    const content = input.trim();
    if (!content || loading) return;

    let convId = activeConversationId;

    // Create a conversation if none is active
    if (!convId) {
      try {
        const conv = await createConversation("New Conversation");
        setConversations((prev) => [conv, ...prev]);
        setActiveConversationId(conv.id);
        convId = conv.id;
      } catch {
        return;
      }
    }

    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    // Optimistic user message
    const tempUserMsg: Message = {
      id: Date.now(),
      sender: "user",
      content,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setLoading(true);

    try {
      const aiMsg = await sendCopilotMessage(convId as number, content);
      // Reload conversation to get real IDs and updated title
      const updated = await getConversation(convId as number);
      setMessages(updated.messages || []);
      // Refresh conversation list to get updated title
      const convList = await getCopilotConversations();
      setConversations(convList || []);
    } catch {
      const errMsg: Message = {
        id: Date.now() + 1,
        sender: "ai",
        content: "Something went wrong. Please try again.",
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  }, [input, loading, activeConversationId]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleSuggestionClick = async (prompt: string) => {
    setInput(prompt);
    setTimeout(() => textareaRef.current?.focus(), 50);
  };

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversationId === id) {
        setActiveConversationId(null);
        setMessages([]);
      }
    } catch {
      // ignore
    }
  };

  const handleRenameStart = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setRenamingId(conv.id);
    setRenameValue(conv.title);
  };

  const handleRenameSubmit = async (id: number) => {
    if (!renameValue.trim()) {
      setRenamingId(null);
      return;
    }
    try {
      await renameConversation(id, renameValue.trim());
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, title: renameValue.trim() } : c))
      );
    } catch {
      // ignore
    }
    setRenamingId(null);
  };

  const displayName = currentUser?.name?.split(" ")[0] || "there";

  return (
    <div
      style={{
        display: "flex",
        height: "100%",
        background: "#071426",
        overflow: "hidden",
        fontFamily: "inherit",
      }}
    >
      {/* ── Sidebar ── */}
      <div
        style={{
          width: 280,
          minWidth: 280,
          background: "#0D1B2E",
          borderRight: "1px solid #263B55",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* New Conversation button */}
        <div style={{ padding: "16px 12px 8px" }}>
          <button
            onClick={handleNewConversation}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              width: "100%",
              padding: "10px 14px",
              borderRadius: 8,
              border: "1px solid #263B55",
              background: "rgba(59,99,230,0.15)",
              color: "#F8FAFC",
              fontSize: 13,
              fontWeight: 500,
              cursor: "pointer",
              transition: "background 150ms",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = "rgba(59,99,230,0.25)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = "rgba(59,99,230,0.15)";
            }}
          >
            <Plus size={15} />
            New Conversation
          </button>
        </div>

        {/* Conversations list */}
        <div style={{ flex: 1, overflowY: "auto", padding: "0 8px 12px" }}>
          {conversations.length === 0 && (
            <div style={{ padding: "16px 12px", color: "#A8B4C7", fontSize: 12, textAlign: "center" }}>
              No conversations yet
            </div>
          )}
          {conversations.map((conv) => {
            const isActive = conv.id === activeConversationId;
            const isHovered = conv.id === hoveredConvId;
            return (
              <div
                key={conv.id}
                onClick={() => loadConversation(conv.id)}
                onMouseEnter={() => setHoveredConvId(conv.id)}
                onMouseLeave={() => setHoveredConvId(null)}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  padding: "10px 10px",
                  marginBottom: 2,
                  borderRadius: 8,
                  cursor: "pointer",
                  background: isActive
                    ? "rgba(59,99,230,0.15)"
                    : isHovered
                    ? "rgba(255,255,255,0.04)"
                    : "transparent",
                  borderLeft: isActive ? "3px solid #3B63E6" : "3px solid transparent",
                  transition: "background 150ms",
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  {renamingId === conv.id ? (
                    <input
                      autoFocus
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onBlur={() => handleRenameSubmit(conv.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleRenameSubmit(conv.id);
                        if (e.key === "Escape") setRenamingId(null);
                        e.stopPropagation();
                      }}
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        background: "#122238",
                        border: "1px solid #3B63E6",
                        borderRadius: 4,
                        color: "#F8FAFC",
                        fontSize: 12,
                        padding: "2px 6px",
                        width: "100%",
                        outline: "none",
                      }}
                    />
                  ) : (
                    <>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: isActive ? 600 : 400,
                          color: isActive ? "#F8FAFC" : "#A8B4C7",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {conv.title}
                      </div>
                      <div style={{ fontSize: 11, color: "#A8B4C7", marginTop: 2 }}>
                        {formatDate(conv.updated_at)}
                      </div>
                    </>
                  )}
                </div>

                {/* Rename + Delete buttons on hover */}
                {isHovered && renamingId !== conv.id && (
                  <div style={{ display: "flex", gap: 4, marginLeft: 4, flexShrink: 0 }}>
                    <button
                      onClick={(e) => handleRenameStart(conv, e)}
                      title="Rename"
                      style={{
                        background: "none",
                        border: "none",
                        color: "#A8B4C7",
                        cursor: "pointer",
                        padding: "2px 4px",
                        borderRadius: 4,
                        display: "flex",
                        alignItems: "center",
                      }}
                      onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#F8FAFC")}
                      onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#A8B4C7")}
                    >
                      <Pencil size={12} />
                    </button>
                    <button
                      onClick={(e) => handleDelete(conv.id, e)}
                      title="Delete"
                      style={{
                        background: "none",
                        border: "none",
                        color: "#A8B4C7",
                        cursor: "pointer",
                        padding: "2px 4px",
                        borderRadius: 4,
                        display: "flex",
                        alignItems: "center",
                      }}
                      onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#EF4444")}
                      onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#A8B4C7")}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Main Chat Area ── */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          background: "#071426",
        }}
      >
        {/* Messages area */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "24px 0",
          }}
        >
          {/* Welcome screen */}
          {!activeConversationId && (
            <div
              style={{
                maxWidth: 680,
                margin: "0 auto",
                padding: "40px 24px",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: "50%",
                  background: "rgba(59,99,230,0.15)",
                  border: "1px solid rgba(59,99,230,0.3)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 20px",
                }}
              >
                <Bot size={28} color="#3B63E6" />
              </div>
              <h2
                style={{
                  fontSize: 24,
                  fontWeight: 700,
                  color: "#F8FAFC",
                  marginBottom: 10,
                  margin: "0 0 10px",
                }}
              >
                Hello, {displayName}! I'm your AI Employee Copilot.
              </h2>
              <p
                style={{
                  fontSize: 15,
                  color: "#A8B4C7",
                  marginBottom: 32,
                  margin: "0 0 32px",
                }}
              >
                Your personal AI partner for learning, projects, and growth.
              </p>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: 12,
                  textAlign: "left",
                }}
              >
                {SUGGESTIONS.map((s) => {
                  const Icon = s.icon;
                  return (
                    <button
                      key={s.title}
                      onClick={() => handleSuggestionClick(s.prompt)}
                      style={{
                        padding: "14px",
                        borderRadius: 10,
                        border: "1px solid #263B55",
                        background: "#122238",
                        cursor: "pointer",
                        textAlign: "left",
                        transition: "border-color 150ms, background 150ms",
                      }}
                      onMouseEnter={(e) => {
                        (e.currentTarget as HTMLButtonElement).style.borderColor = "#3B63E6";
                        (e.currentTarget as HTMLButtonElement).style.background = "rgba(59,99,230,0.1)";
                      }}
                      onMouseLeave={(e) => {
                        (e.currentTarget as HTMLButtonElement).style.borderColor = "#263B55";
                        (e.currentTarget as HTMLButtonElement).style.background = "#122238";
                      }}
                    >
                      <Icon size={18} color="#3B63E6" style={{ marginBottom: 8, display: "block" }} />
                      <div style={{ fontSize: 13, fontWeight: 600, color: "#F8FAFC", marginBottom: 4 }}>
                        {s.title}
                      </div>
                      <div style={{ fontSize: 12, color: "#A8B4C7" }}>{s.prompt}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Loading conversation */}
          {convLoading && activeConversationId && (
            <div style={{ display: "flex", justifyContent: "center", padding: 32 }}>
              <LoadingDots />
            </div>
          )}

          {/* Messages */}
          {!convLoading && activeConversationId && (
            <div style={{ maxWidth: 760, margin: "0 auto", padding: "0 16px" }}>
              {messages.length === 0 && (
                <div
                  style={{
                    textAlign: "center",
                    color: "#A8B4C7",
                    fontSize: 14,
                    padding: "60px 0",
                  }}
                >
                  Start the conversation below.
                </div>
              )}
              {messages.map((msg) => {
                const isUser = msg.sender === "user";
                return (
                  <div
                    key={msg.id}
                    style={{
                      display: "flex",
                      flexDirection: isUser ? "row-reverse" : "row",
                      alignItems: "flex-start",
                      gap: 10,
                      marginBottom: 20,
                    }}
                  >
                    {/* AI Avatar */}
                    {!isUser && (
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: "50%",
                          background: "rgba(59,99,230,0.15)",
                          border: "1px solid rgba(59,99,230,0.3)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                          marginTop: 2,
                        }}
                      >
                        <Bot size={16} color="#3B63E6" />
                      </div>
                    )}

                    <div
                      style={{
                        maxWidth: "75%",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: isUser ? "flex-end" : "flex-start",
                      }}
                    >
                      <div
                        style={{
                          padding: "10px 14px",
                          borderRadius: isUser ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                          backgroundColor: isUser ? "#3B63E6" : "#122238",
                          color: "#F8FAFC",
                          fontSize: 14,
                          lineHeight: 1.6,
                          border: isUser ? "none" : "1px solid #263B55",
                          maxWidth: "100%",
                          wordBreak: "break-word",
                        }}
                      >
                        {isUser ? (
                          <span style={{ whiteSpace: "pre-wrap" }}>{msg.content}</span>
                        ) : (
                          <div
                            dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }}
                            style={{ lineHeight: 1.65 }}
                          />
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: "#A8B4C7",
                          marginTop: 4,
                          padding: "0 4px",
                        }}
                      >
                        {formatTime(msg.created_at)}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Loading indicator */}
              {loading && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 10,
                    marginBottom: 20,
                  }}
                >
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: "50%",
                      background: "rgba(59,99,230,0.15)",
                      border: "1px solid rgba(59,99,230,0.3)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Bot size={16} color="#3B63E6" />
                  </div>
                  <div
                    style={{
                      padding: "10px 14px",
                      borderRadius: "16px 16px 16px 4px",
                      backgroundColor: "#122238",
                      border: "1px solid #263B55",
                    }}
                  >
                    <LoadingDots />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* ── Message composer ── */}
        <div
          style={{
            borderTop: "1px solid #263B55",
            padding: "12px 16px 16px",
            background: "#0D1B2E",
          }}
        >
          <div
            style={{
              maxWidth: 760,
              margin: "0 auto",
              display: "flex",
              gap: 10,
              alignItems: "flex-end",
              background: "#122238",
              border: "1px solid #263B55",
              borderRadius: 12,
              padding: "8px 8px 8px 14px",
              transition: "border-color 150ms",
            }}
            onFocus={(e) => {
              (e.currentTarget as HTMLDivElement).style.borderColor = "#3B63E6";
            }}
            onBlur={(e) => {
              (e.currentTarget as HTMLDivElement).style.borderColor = "#263B55";
            }}
          >
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything… (Enter to send, Shift+Enter for newline)"
              rows={1}
              style={{
                flex: 1,
                background: "transparent",
                border: "none",
                outline: "none",
                color: "#F8FAFC",
                fontSize: 14,
                lineHeight: 1.6,
                resize: "none",
                fontFamily: "inherit",
                padding: "2px 0",
                maxHeight: 200,
                overflowY: "auto",
              }}
            />
            <button
              onClick={handleSendMessage}
              disabled={!input.trim() || loading}
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                border: "none",
                background:
                  !input.trim() || loading
                    ? "rgba(59,99,230,0.3)"
                    : "#3B63E6",
                color: "#F8FAFC",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: !input.trim() || loading ? "not-allowed" : "pointer",
                flexShrink: 0,
                transition: "background 150ms",
              }}
            >
              <Send size={15} />
            </button>
          </div>
          <div
            style={{
              textAlign: "center",
              fontSize: 11,
              color: "#A8B4C7",
              marginTop: 8,
              opacity: 0.7,
            }}
          >
            AI Copilot can make mistakes. Verify important information.
          </div>
        </div>
      </div>
    </div>
  );
}
