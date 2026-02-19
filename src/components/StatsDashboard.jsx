import { useState, useEffect } from 'react'
import axios from 'axios'

const API = import.meta.env.VITE_API_URL || 'http://localhost:3001'

export default function StatsDashboard({ user_id }) {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const url = user_id
      ? `${API}/api/quiz/stats?user_id=${user_id}`
      : `${API}/api/quiz/stats`

    axios.get(url)
      .then(({ data }) => setStats(data))
      .catch(err => setError(err.response?.data?.error || err.message))
  }, [user_id])

  if (error) return <p style={{ color: '#dc2626' }}>Error: {error}</p>
  if (!stats) return <p>Loading stats…</p>

  return (
    <div>
      <h3>Quiz Statistics</h3>
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        {[
          { label: 'Total', value: stats.total, color: '#4f46e5' },
          { label: 'Correct', value: stats.correct, color: '#059669' },
          { label: 'Incorrect', value: stats.incorrect, color: '#dc2626' },
          { label: 'Accuracy', value: `${stats.accuracy}%`, color: '#d97706' },
        ].map(({ label, value, color }) => (
          <div
            key={label}
            style={{
              flex: '1 1 120px',
              border: `2px solid ${color}`,
              borderRadius: 8,
              padding: '1rem',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '2rem', fontWeight: 700, color }}>{value}</div>
            <div style={{ color: '#6b7280', fontSize: '0.85rem' }}>{label}</div>
          </div>
        ))}
      </div>

      {stats.weak_topics?.length > 0 && (
        <div>
          <h4>Weak Topics</h4>
          <ul style={{ paddingLeft: '1.2rem' }}>
            {stats.weak_topics.map(({ title, incorrect_count }) => (
              <li key={title} style={{ marginBottom: '0.25rem' }}>
                <strong>{title}</strong> — {incorrect_count} incorrect answer{incorrect_count !== 1 ? 's' : ''}
              </li>
            ))}
          </ul>
        </div>
      )}

      {stats.total === 0 && (
        <p style={{ color: '#6b7280' }}>No quiz answers yet. Answer some push notifications to see your stats!</p>
      )}
    </div>
  )
}
