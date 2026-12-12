import React, { useEffect, useState } from 'react';
import Login from './pages/Login.jsx';
import Logbook from './pages/Logbook.jsx';
import { supabase } from './lib/supabase.js';

export default function App() {
  const [session, setSession] = useState(supabase ? undefined : null);
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);
  if (session === undefined) return <main className="login"><p role="status">Loading session…</p></main>;
  if (supabase && !session) return <Login/>;
  return <Logbook key={session?.user.id || 'demo'} user={session?.user}/>;
}
