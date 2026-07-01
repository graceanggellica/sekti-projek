// src/hooks/useUser.js
'use client';
import { useState, useEffect } from 'react';

export function useUser() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    let active = true;
    const fetchUser = async () => {
      try {
        const res = await fetch('/api/me', { credentials: 'include' });
        const j = await res.json();
        if (!active) return;
        setUser(j?.user || null);
      } catch {
        if (active) setUser(null);
      }
    };
    fetchUser();
    const t = setInterval(fetchUser, 60_000); // refresh periodically
    return () => {
      active = false;
      clearInterval(t);
    };
  }, []);

  return { user };
}

