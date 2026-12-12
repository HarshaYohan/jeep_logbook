import React, { useState } from 'react';
import Brand from '../components/Brand.jsx';
import { supabase } from '../lib/supabase.js';

export default function Login() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const result = await supabase.auth.signInWithPassword({ email: form.get('email'), password: form.get('password') });
      if (result.error) throw result.error;
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return <main className="login"><form className="panel form" onSubmit={submit}>
    <Brand/><h1>Sign in</h1>
    <label>Email<input type="email" name="email" autoComplete="username" required /></label>
    <label>Password<input type="password" name="password" autoComplete="current-password" required /></label>
    {error && <p role="alert" className="error">{error}</p>}
    <button className="primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
  </form></main>;
}
