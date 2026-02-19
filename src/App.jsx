import { useState, useEffect } from 'react'
import axios from 'axios'
import Auth, { Signout } from './components/Auth.jsx'
import NotesDashboard from './components/NotesDashboard.jsx'
import StatsDashboard from './components/StatsDashboard.jsx'

const API = import.meta.env.VITE_API_URL || 'http://localhost:3001'

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = atob(base64)
  return Uint8Array.from([...rawData].map(c => c.charCodeAt(0)))
}

async function setupPush(userId) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return
  try {
    const reg = await navigator.serviceWorker.register('/sw.js')
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') return

    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(import.meta.env.VITE_VAPID_PUBLIC_KEY),
    })

    await axios.post(`${API}/api/notifications/subscribe`, {
      user_id: userId,
      ...sub.toJSON(),
    })
  } catch (err) {
    console.error('Push setup failed:', err)
  }
}

const tabBtn = (active) => ({
  padding: '0.5rem 1rem',
  background: active ? '#4f46e5' : '#e5e7eb',
  color: active ? '#fff' : '#374151',
  border: 'none',
  borderRadius: 6,
  cursor: 'pointer',
  textTransform: 'capitalize',
})

export default function App() {
  const [user, setUser] = useState(null)
  const [activeTab, setActiveTab] = useState('notes')
  const [answerNotifId, setAnswerNotifId] = useState(null)
  const [answerResult, setAnswerResult] = useState(null)

  // Check for ?answer= URL param
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const notifId = params.get('answer')
    if (notifId) setAnswerNotifId(notifId)
  }, [])

  function handleAuth(u) {
    setUser(u)
    if (u?.id) setupPush(u.id)
  }

  function handleSignout() {
    setUser(null)
  }

  if (!user) {
    return <Auth onAuth={handleAuth} />
  }

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '2rem' }}>
      {/* Answer overlay from push notification tap */}
      {answerNotifId && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
        }}>
          <div style={{ background: '#fff', borderRadius: 12, padding: '2rem', maxWidth: 400, width: '90%' }}>
            <h3 style={{ marginTop: 0 }}>Quiz Result</h3>
            {answerResult ? (
              <>
                <p style={{ fontSize: '1.1rem' }}>
                  {answerResult.is_correct
                    ? '✓ Correct!'
                    : `✗ Incorrect. Correct answer: ${answerResult.correct_option}`}
                </p>
              </>
            ) : (
              <p style={{ color: '#6b7280' }}>Notification ID: {answerNotifId}</p>
            )}
            <button
              onClick={() => {
                setAnswerNotifId(null)
                window.history.replaceState({}, '', '/')
              }}
              style={{ ...tabBtn(true), marginTop: '1rem' }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <h1 style={{ margin: 0 }}>Quizifications</h1>
        <Signout onSignout={handleSignout} />
      </div>

      <nav style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
        {['notes', 'stats'].map(tab => (
          <button key={tab} style={tabBtn(activeTab === tab)} onClick={() => setActiveTab(tab)}>
            {tab === 'notes' ? 'Notes' : 'Stats'}
          </button>
        ))}
      </nav>

      {activeTab === 'notes' && <NotesDashboard user_id={user?.id} />}
      {activeTab === 'stats' && <StatsDashboard user_id={user?.id} />}
    </div>
  )
}
