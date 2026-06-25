"use client";

import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";

export default function Home() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [userName, setUserName] = useState("");

  useEffect(() => {
    if (status === "authenticated") {
      router.push("/sessions");
    }
  }, [status, router]);

  const startAnonymousSession = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAnonymous: true, userName: userName.trim() || undefined }),
      });
      const data = await res.json();
      if (data.id) {
        const pastSessions = JSON.parse(localStorage.getItem('anonymousSessions') || '[]');
        if (!pastSessions.includes(data.id)) {
            pastSessions.push(data.id);
            localStorage.setItem('anonymousSessions', JSON.stringify(pastSessions));
        }
        router.push(`/chat/${data.id}`);
      }
    } catch (error) {
      console.error(error);
      setLoading(false);
    }
  };

  if (status === "loading") {
    return <div className="container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>Loading...</div>;
  }

  return (
    <div className="container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', textAlign: 'center' }}>
      <div className="glass animate-fade-in" style={{ padding: '3rem', borderRadius: 'var(--radius-lg)', maxWidth: '500px', width: '100%' }}>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem', color: 'var(--primary)' }}>Lumina AI</h1>
        <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', marginBottom: '2rem' }}>
          Your empathetic AI therapist. A safe, confidential space to talk through your feelings.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <button 
            className="btn btn-primary" 
            onClick={() => router.push('/login')}
            disabled={loading}
          >
            Login / Create Account
          </button>
          <div style={{ margin: '1rem 0', color: 'var(--text-secondary)', fontSize: '0.9rem', position: 'relative' }}>
            <span style={{ backgroundColor: 'var(--surface-glass)', padding: '0 10px', position: 'relative', zIndex: 1 }}>OR</span>
            <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: '1px', backgroundColor: 'var(--border)', zIndex: 0 }}></div>
          </div>
          <input 
            type="text" 
            className="input-field" 
            placeholder="Your Name (Optional)" 
            value={userName} 
            onChange={(e) => setUserName(e.target.value)} 
            disabled={loading}
          />
          <button 
            className="btn btn-outline" 
            onClick={startAnonymousSession}
            disabled={loading}
          >
            {loading ? "Starting..." : "Start Anonymous Session"}
          </button>
        </div>
      </div>
    </div>
  );
}
