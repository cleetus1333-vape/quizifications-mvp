import { useState } from 'react'
import Notes from './components/Notes.jsx'
import Quiz from './components/Quiz.jsx'

export default function App() {
  const [activeTab, setActiveTab] = useState('notes')

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '2rem' }}>
      <h1 style={{ marginBottom: '1.5rem' }}>Quizifications</h1>

      <nav style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
        {['notes', 'quiz'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '0.5rem 1rem',
              background: activeTab === tab ? '#4f46e5' : '#e5e7eb',
              color: activeTab === tab ? '#fff' : '#374151',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              textTransform: 'capitalize',
            }}
          >
            {tab}
          </button>
        ))}
      </nav>

      {activeTab === 'notes' && <Notes />}
      {activeTab === 'quiz' && <Quiz />}
    </div>
  )
}
