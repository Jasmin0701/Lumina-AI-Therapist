"use client";

import { useSession, signOut } from "next-auth/react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Plus, MessageSquare } from "lucide-react";

export default function Sessions() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    } else if (status === "authenticated") {
      fetchSessions();
    }
  }, [status, router]);

  const fetchSessions = async () => {
    try {
      const res = await fetch("/api/sessions");
      const data = await res.json();
      if (Array.isArray(data)) {
        setSessions(data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const createNewSession = async () => {
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAnonymous: false }),
      });
      const data = await res.json();
      if (data.id) {
        router.push(`/chat/${data.id}`);
      }
    } catch (error) {
      console.error(error);
    }
  };

  if (status === "loading" || loading) {
    return <div className="container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>Loading...</div>;
  }

  return (
    <div className="container" style={{ paddingTop: '2rem', paddingBottom: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ color: 'var(--primary)' }}>Welcome, {session?.user?.name}</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Manage your therapy sessions</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-primary" onClick={createNewSession}>
            <Plus size={18} style={{ marginRight: '8px' }} /> New Session
          </button>
          <button className="btn btn-outline" onClick={() => signOut({ callbackUrl: '/' })}>
            <LogOut size={18} style={{ marginRight: '8px' }} /> Logout
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
        {sessions.length === 0 ? (
          <div className="glass animate-fade-in" style={{ padding: '2rem', textAlign: 'center', gridColumn: '1 / -1', borderRadius: 'var(--radius-md)' }}>
            <p style={{ color: 'var(--text-secondary)' }}>You don't have any past sessions.</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={createNewSession}>Start one now</button>
          </div>
        ) : (
          sessions.map((sess) => (
            <div 
              key={sess.id} 
              className="glass animate-fade-in" 
              style={{ 
                padding: '1.5rem', 
                borderRadius: 'var(--radius-md)', 
                display: 'flex', 
                flexDirection: 'column',
                cursor: 'pointer',
                transition: 'transform var(--transition), box-shadow var(--transition)'
              }}
              onClick={() => router.push(`/chat/${sess.id}`)}
              onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-4px)'}
              onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            >
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1rem', color: 'var(--primary)' }}>
                <MessageSquare size={20} style={{ marginRight: '8px' }} />
                <span style={{ fontWeight: 500 }}>
                  {new Date(sess.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', flexGrow: 1, marginBottom: '1rem' }}>
                {sess.summary ? sess.summary.substring(0, 80) + '...' : 'Session in progress or ended without summary.'}
              </p>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', alignSelf: 'flex-end' }}>
                {new Date(sess.createdAt).toLocaleTimeString()}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
