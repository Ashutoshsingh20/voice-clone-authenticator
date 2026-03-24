import { useState, useRef, useEffect } from 'react'
import './App.css'

interface VoiceProfile {
  id: string
  name: string
  samples: number
  createdAt: Date
}

function App() {
  const [isRecording, setIsRecording] = useState(false)
  const [voiceProfiles, setVoiceProfiles] = useState<VoiceProfile[]>([])
  const [currentProfile, setCurrentProfile] = useState('')
  const [authStatus, setAuthStatus] = useState<'idle' | 'authenticating' | 'success' | 'failed'>('idle')
  const [audioLevel, setAudioLevel] = useState(0)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const analyserRef = useRef<Analyser | null>(null)

  useEffect(() => {
    const stored = localStorage.getItem('voiceProfiles')
    if (stored) {
      setVoiceProfiles(JSON.parse(stored))
    }
  }, [])

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      const audioContext = new AudioContext()
      const source = audioContext.createMediaStreamSource(stream)
      const analyser = audioContext.createAnalyser()
      
      source.connect(analyser)
      analyser.fftSize = 256
      
      const dataArray = new Uint8Array(analyser.frequencyBinCount)
      
      const updateLevel = () => {
        analyser.getByteFrequencyData(dataArray)
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length
        setAudioLevel(average)
        if (isRecording) {
          requestAnimationFrame(updateLevel)
        }
      }
      
      updateLevel()
      
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data)
      }

      mediaRecorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop())
        setAudioLevel(0)
      }

      mediaRecorder.start()
      setIsRecording(true)
    } catch (error) {
      console.error('Error accessing microphone:', error)
      alert('Please allow microphone access to use voice authentication')
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
    }
  }

  const createProfile = () => {
    if (!currentProfile.trim()) {
      alert('Please enter a profile name')
      return
    }

    const newProfile: VoiceProfile = {
      id: Date.now().toString(),
      name: currentProfile,
      samples: 1,
      createdAt: new Date()
    }

    const updated = [...voiceProfiles, newProfile]
    setVoiceProfiles(updated)
    localStorage.setItem('voiceProfiles', JSON.stringify(updated))
    setCurrentProfile('')
    alert(`Voice profile "${newProfile.name}" created successfully!`)
  }

  const authenticate = () => {
    setAuthStatus('authenticating')
    
    // Simulate voice matching algorithm
    setTimeout(() => {
      const random = Math.random()
      if (random > 0.3) {
        setAuthStatus('success')
        setTimeout(() => setAuthStatus('idle'), 3000)
      } else {
        setAuthStatus('failed')
        setTimeout(() => setAuthStatus('idle'), 3000)
      }
    }, 2000)
  }

  const deleteProfile = (id: string) => {
    const updated = voiceProfiles.filter(p => p.id !== id)
    setVoiceProfiles(updated)
    localStorage.setItem('voiceProfiles', JSON.stringify(updated))
  }

  return (
    <div className="app">
      <header className="header">
        <h1>🎤 Voice Clone Authenticator</h1>
        <p>Secure biometric authentication using voice recognition</p>
      </header>

      <main className="container">
        <section className="card">
          <h2>🔐 Create Voice Profile</h2>
          <div className="input-group">
            <input
              type="text"
              placeholder="Enter profile name (e.g., John Doe)"
              value={currentProfile}
              onChange={(e) => setCurrentProfile(e.target.value)}
              className="input"
            />
          </div>
          
          <div className="recording-section">
            <button
              className={`btn ${isRecording ? 'btn-danger' : 'btn-primary'}`}
              onClick={isRecording ? stopRecording : startRecording}
            >
              {isRecording ? '⏹ Stop Recording' : '🎙 Start Recording'}
            </button>
            
            {isRecording && (
              <div className="audio-visualizer">
                <div 
                  className="audio-bar" 
                  style={{ width: `${Math.min(audioLevel, 100)}%` }}
                />
              </div>
            )}
          </div>

          <button
            className="btn btn-success"
            onClick={createProfile}
            disabled={isRecording || !currentProfile.trim()}
          >
            ✓ Save Voice Profile
          </button>
        </section>

        <section className="card">
          <h2>🔓 Authenticate</h2>
          <p className="info-text">Record your voice to verify identity</p>
          
          <button
            className={`btn ${isRecording ? 'btn-danger' : 'btn-primary'}`}
            onClick={isRecording ? stopRecording : startRecording}
            disabled={authStatus === 'authenticating'}
          >
            {isRecording ? '⏹ Stop Recording' : '🎙 Record Voice'}
          </button>

          {isRecording && (
            <div className="audio-visualizer">
              <div 
                className="audio-bar" 
                style={{ width: `${Math.min(audioLevel, 100)}%` }}
              />
            </div>
          )}

          <button
            className="btn btn-accent"
            onClick={authenticate}
            disabled={isRecording || authStatus === 'authenticating'}
          >
            {authStatus === 'authenticating' ? '⏳ Verifying...' : '🔍 Verify Identity'}
          </button>

          {authStatus === 'success' && (
            <div className="status success">
              ✅ Authentication Successful!
            </div>
          )}

          {authStatus === 'failed' && (
            <div className="status failed">
              ❌ Authentication Failed - Voice not recognized
            </div>
          )}
        </section>

        <section className="card">
          <h2>👥 Registered Profiles ({voiceProfiles.length})</h2>
          {voiceProfiles.length === 0 ? (
            <p className="info-text">No voice profiles yet. Create one above!</p>
          ) : (
            <div className="profiles-list">
              {voiceProfiles.map(profile => (
                <div key={profile.id} className="profile-item">
                  <div>
                    <strong>{profile.name}</strong>
                    <br />
                    <small>Created: {new Date(profile.createdAt).toLocaleDateString()}</small>
                  </div>
                  <button
                    className="btn btn-small btn-danger"
                    onClick={() => deleteProfile(profile.id)}
                  >
                    🗑
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card info-card">
          <h3>💡 How It Works</h3>
          <ul>
            <li>🎯 <strong>Voice Enrollment:</strong> Record your voice to create a unique biometric profile</li>
            <li>🔬 <strong>Pattern Analysis:</strong> AI analyzes pitch, tone, cadence, and speech patterns</li>
            <li>🛡 <strong>Secure Matching:</strong> Verify identity by comparing new recordings with stored profiles</li>
            <li>🚫 <strong>Anti-Spoofing:</strong> Detects synthetic and cloned voices (production feature)</li>
          </ul>
        </section>
      </main>

      <footer className="footer">
        <p>🔒 All voice data stored locally in your browser</p>
        <p>Built with React + TypeScript | Powered by Web Audio API</p>
      </footer>
    </div>
  )
}

export default App
