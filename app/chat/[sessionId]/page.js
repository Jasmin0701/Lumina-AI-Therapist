"use client";

import { useState, useEffect, useRef, use } from "react";
import { useRouter } from "next/navigation";
import { Send, ArrowLeft, CheckCircle2, Sparkles, Edit2, Check, X, Menu } from "lucide-react";

export default function ChatPage({ params }) {
  const unwrappedParams = use(params);
  const { sessionId } = unwrappedParams;
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sessionData, setSessionData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [pastSessions, setPastSessions] = useState([]);
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const messagesEndRef = useRef(null);
  const router = useRouter();

  useEffect(() => {
    fetchPastSessions();
  }, []);

  const fetchPastSessions = async () => {
    try {
      const storedIds = JSON.parse(localStorage.getItem('anonymousSessions') || '[]');
      if (storedIds.length > 0) {
        const res = await fetch(`/api/sessions?ids=${storedIds.join(',')}`);
        const data = await res.json();
        if (Array.isArray(data)) {
          setPastSessions(data);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRename = async (id, e) => {
    e.stopPropagation();
    if (!editingTitle.trim()) {
      setEditingSessionId(null);
      return;
    }
    
    try {
      const res = await fetch(`/api/sessions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ summary: editingTitle.trim() })
      });
      if (res.ok) {
        setPastSessions(prev => prev.map(s => s.id === id ? { ...s, summary: editingTitle.trim() } : s));
      }
    } catch (error) {
      console.error(error);
    }
    setEditingSessionId(null);
  };

  useEffect(() => {
    fetchMessages();
  }, [sessionId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchMessages = async () => {
    try {
      const res = await fetch(`/api/chat/${sessionId}`);
      const data = await res.json();
      if (data.messages) {
        setMessages(data.messages);
        setSessionData(data);
      } else if (Array.isArray(data)) {
        setMessages(data);
      }
    } catch (error) {
      console.error("Failed to load messages", error);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = { id: Date.now(), role: "user", content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, content: userMessage.content }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, data]);
    } catch (error) {
      console.error("Failed to send message", error);
    } finally {
      setLoading(false);
    }
  };

  const endSession = async () => {
    setIsEnding(true);
    try {
      const res = await fetch("/api/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      if (res.ok) {
        await fetchMessages(); // Fetch the new summary data!
      }
    } catch (error) {
      console.error("Failed to end session", error);
    } finally {
      setIsEnding(false);
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', backgroundColor: 'var(--bg-color)', position: 'relative' }}>
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setIsSidebarOpen(false)}></div>
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div style={{ padding: '1rem', borderBottom: '1px solid var(--border)' }}>
          <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => router.push('/')}>+ New Chat</button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
          <h3 style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '1rem', fontWeight: 600, letterSpacing: '0.5px' }}>Recent Chats</h3>
          {pastSessions.map(sess => (
            <div key={sess.id} onClick={() => { if (editingSessionId !== sess.id) router.push(`/chat/${sess.id}`); }} style={{
              padding: '0.75rem',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer',
              marginBottom: '0.5rem',
              backgroundColor: sess.id === sessionId ? 'var(--bg-color)' : 'transparent',
              color: sess.id === sessionId ? 'var(--primary)' : 'var(--text-primary)',
              fontSize: '0.9rem',
              border: sess.id === sessionId ? '1px solid var(--border)' : '1px solid transparent',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              {editingSessionId === sess.id ? (
                <div style={{ display: 'flex', width: '100%', gap: '4px' }} onClick={e => e.stopPropagation()}>
                  <input 
                    autoFocus
                    type="text" 
                    value={editingTitle} 
                    onChange={e => setEditingTitle(e.target.value)} 
                    style={{ flex: 1, padding: '2px 4px', fontSize: '0.9rem', border: '1px solid var(--primary)', borderRadius: '4px', background: 'var(--surface)', color: 'var(--text-primary)' }}
                    onKeyDown={e => { if(e.key === 'Enter') handleRename(sess.id, e); }}
                  />
                  <button onClick={(e) => handleRename(sess.id, e)} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer' }}><Check size={16} /></button>
                  <button onClick={(e) => { e.stopPropagation(); setEditingSessionId(null); }} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}><X size={16} /></button>
                </div>
              ) : (
                <>
                  <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>
                    {sess.summary || new Date(sess.createdAt).toLocaleDateString()}
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); setEditingSessionId(sess.id); setEditingTitle(sess.summary || new Date(sess.createdAt).toLocaleDateString()); }} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', opacity: 0.7, paddingLeft: '8px' }}>
                    <Edit2 size={14} />
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      </aside>

      {/* Main Chat Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', minWidth: 0 }}>
      {/* Header */}
      <header className="glass" style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <button className="chat-header-menu-btn" onClick={() => setIsSidebarOpen(true)}>
            <Menu size={24} />
          </button>
          <button onClick={() => router.push("/sessions")} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            <ArrowLeft size={20} style={{ marginRight: '4px' }} />
          </button>
        </div>
        <h2 style={{ fontSize: '1.2rem', color: 'var(--primary)', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', padding: '0 10px' }}>Lumina</h2>
        {!sessionData?.summary && (
          <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '0.9rem', color: 'var(--danger)', borderColor: 'var(--danger)', whiteSpace: 'nowrap' }} onClick={endSession} disabled={isEnding}>
            {isEnding ? "Ending..." : "End"}
          </button>
        )}
      </header>

      {/* Chat Area */}
      <main style={{ flex: 1, overflowY: 'auto', padding: '2rem' }}>
        <div className="container" style={{ maxWidth: '800px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {messages.length === 0 && (
            <div style={{ textAlign: 'center', color: 'var(--text-secondary)', marginTop: '2rem' }}>
              <p>Welcome to your safe space. How are you feeling today?</p>
            </div>
          )}
          {messages.map((msg, idx) => (
            <div key={msg.id || idx} style={{
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '80%',
              display: 'flex',
              flexDirection: 'column',
              animation: 'fadeIn 0.3s ease-out forwards'
            }}>
              <div style={{
                backgroundColor: msg.isFlagged ? 'var(--danger)' : (msg.role === 'user' ? 'var(--message-user)' : 'var(--message-therapist)'),
                color: msg.isFlagged ? 'white' : 'var(--text-primary)',
                padding: '1rem 1.5rem',
                borderRadius: 'var(--radius-lg)',
                borderBottomRightRadius: msg.role === 'user' ? '4px' : 'var(--radius-lg)',
                borderBottomLeftRadius: msg.role === 'therapist' ? '4px' : 'var(--radius-lg)',
                boxShadow: 'var(--shadow-sm)',
                border: msg.role === 'therapist' && !msg.isFlagged ? '1px solid var(--border)' : 'none',
                whiteSpace: 'pre-wrap'
              }}>
                <div style={{ marginTop: '0' }}>
                  {msg.content}
                </div>
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ alignSelf: 'flex-start', color: 'var(--text-secondary)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', padding: '0.5rem 1rem' }}>
              <span className="typing-indicator">Lumina is typing...</span>
            </div>
          )}
          {sessionData?.summary && (
            <div className="glass" style={{
              padding: '1.5rem',
              borderRadius: 'var(--radius-lg)',
              marginTop: '1rem',
              border: '1px solid var(--primary)',
              animation: 'fadeIn 0.5s ease-out forwards'
            }}>
              <h3 style={{ color: 'var(--primary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center' }}>
                <CheckCircle2 size={20} style={{ marginRight: '8px' }} /> Session Summary
              </h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', lineHeight: '1.6' }}>{sessionData.summary}</p>
              
              {sessionData.copingSteps && (
                <>
                  <h3 style={{ color: 'var(--primary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center' }}>
                    <Sparkles size={20} style={{ marginRight: '8px' }} /> Suggested Coping Steps
                  </h3>
                  <div style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>{sessionData.copingSteps}</div>
                </>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Input Area */}
      <footer className="glass" style={{ padding: '1rem 2rem' }}>
        <div className="container" style={{ maxWidth: '800px' }}>
          <form onSubmit={sendMessage} style={{ display: 'flex', gap: '1rem' }}>
            <input
              type="text"
              className="input-field"
              placeholder="Type your message..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading || isEnding || !!sessionData?.summary}
              style={{ flex: 1, borderRadius: 'var(--radius-full)' }}
            />
            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={!input.trim() || loading || isEnding || !!sessionData?.summary}
              style={{ width: '50px', height: '50px', padding: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <Send size={20} />
            </button>
          </form>
        </div>
      </footer>
      </div>
    </div>
  );
}
