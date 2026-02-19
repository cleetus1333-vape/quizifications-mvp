import { useState } from 'react'
import axios from 'axios'

const API = import.meta.env.VITE_API_URL || 'http://localhost:3001'

const btn = (active) => ({
  padding: '0.4rem 1rem',
  background: active ? '#4f46e5' : '#e5e7eb',
  color: active ? '#fff' : '#374151',
  border: 'none',
  borderRadius: 6,
  cursor: 'pointer',
})

const input = {
  display: 'block',
  width: '100%',
  padding: '0.5rem',
  marginBottom: '0.75rem',
  border: '1px solid #d1d5db',
  borderRadius: 6,
  fontSize: '1rem',
}

export default function Auth({ onAuth }) {
  const [tab, setTab] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const endpoint = tab === 'signup' ? '/api/auth/signup' : '/api/auth/signin'
      const { data } = await axios.post(`${API}${endpoint}`, { email, password })
      onAuth(data.user)
    } catch (err) {
      setError(err.response?.data?.error || err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: 400, margin: '4rem auto', padding: '2rem', border: '1px solid #e5e7eb', borderRadius: 8 }}>
      <h2 style={{ marginBottom: '1.5rem' }}>Quizifications</h2>
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
        <button style={btn(tab === 'signin')} onClick={() => setTab('signin')}>Sign In</button>
        <button style={btn(tab === 'signup')} onClick={() => setTab('signup')}>Sign Up</button>
      </div>
      <form onSubmit={handleSubmit}>
        <input
          style={input}
          type="email"
          placeholder="Email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
        />
        <input
          style={input}
          type="password"
          placeholder="Password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          required
        />
        {error && <p style={{ color: '#dc2626', marginBottom: '0.5rem', fontSize: '0.9rem' }}>{error}</p>}
        <button
          type="submit"
          disabled={loading}
          style={{ ...btn(true), width: '100%', padding: '0.6rem' }}
        >
          {loading ? 'Loading…' : tab === 'signup' ? 'Create Account' : 'Sign In'}
        </button>
      </form>
    </div>
  )
}

export function Signout({ onSignout }) {
  return (
    <button
      onClick={onSignout}
      style={{
        padding: '0.4rem 0.8rem',
        background: '#fee2e2',
        color: '#dc2626',
        border: 'none',
        borderRadius: 6,
        cursor: 'pointer',
      }}
    >
      Sign Out
    </button>
  )
}
