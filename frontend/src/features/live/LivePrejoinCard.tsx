import { useEffect, useRef, useState } from 'react'
import { ArrowRight, CameraOff, Headphones, Mic, MicOff, Radio, ShieldCheck, UserRoundPlus, Wifi } from 'lucide-react'
import { apiRequest } from '../../lib/api/client'

export type LiveDeviceSelection = {
  microphoneId: string
  cameraId: string
  speakerId: string
}

export type LiveSessionSummary = {
  id: string
  title: string
  starts_at: string
  duration_minutes: number
  status: string
  access_mode: 'course' | 'public' | 'public_waiting'
  recording_status?: string
  access?: {
    requires_request: boolean
    request_status: 'pending' | 'accepted' | 'rejected' | null
  }
  course?: { id: string; title: string }
  teacher?: { id: string; name: string }
}

type Props = {
  session?: LiveSessionSummary
  waiting: boolean
  joining: boolean
  sessionLoading: boolean
  error: string
  requestError: boolean
  engagementConsent: boolean
  onEngagementConsentChange: (enabled: boolean) => void
  onJoin: (devices: LiveDeviceSelection) => void
  onCancelWaiting: () => void
}

function deviceName(device: MediaDeviceInfo, index: number, fallback: string) {
  return device.label || `${fallback} ${index + 1}`
}

function formatCountdown(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return hours > 0
    ? `${hours} h ${String(minutes).padStart(2, '0')} min`
    : `${minutes} min ${String(seconds).padStart(2, '0')} s`
}

export function LivePrejoinCard({
  session,
  waiting,
  joining,
  sessionLoading,
  error,
  requestError,
  engagementConsent,
  onEngagementConsentChange,
  onJoin,
  onCancelWaiting,
}: Props) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [selection, setSelection] = useState<LiveDeviceSelection>({
    microphoneId: '',
    cameraId: '',
    speakerId: '',
  })
  const [cameraPreview, setCameraPreview] = useState<MediaStream | null>(null)
  const [microphoneTest, setMicrophoneTest] = useState<MediaStream | null>(null)
  const [microphoneLevel, setMicrophoneLevel] = useState(0)
  const [blurPreview, setBlurPreview] = useState(false)
  const [latency, setLatency] = useState<number | null>(null)
  const [deviceError, setDeviceError] = useState('')
  const [countdown, setCountdown] = useState('')
  const previewRef = useRef<HTMLVideoElement>(null)
  const requiresApproval = session?.access?.requires_request ?? false
  const requestRejected = session?.access?.request_status === 'rejected'
  const joinLabel = requiresApproval
    ? 'Demander à rejoindre'
    : session?.access_mode === 'course'
      ? 'Rejoindre la classe'
      : session?.access?.request_status === 'accepted'
        ? 'Accéder au live'
        : 'Rejoindre le live'
  const primaryLabel = sessionLoading
    ? 'Vérification…'
    : joining && requiresApproval
      ? 'Envoi…'
      : joining
        ? 'Connexion…'
        : joinLabel

  useEffect(() => {
    let active = true
    const mediaDevices = navigator.mediaDevices
    if (!mediaDevices) {
      setDeviceError('Ce navigateur ne permet pas de configurer les périphériques audio/vidéo.')
      return
    }
    const refreshDevices = async () => {
      try {
        const found = await mediaDevices.enumerateDevices()
        if (!active) return
        setDevices(found)
        setSelection(current => ({
          microphoneId: current.microphoneId || found.find(device => device.kind === 'audioinput')?.deviceId || '',
          cameraId: current.cameraId || found.find(device => device.kind === 'videoinput')?.deviceId || '',
          speakerId: current.speakerId || found.find(device => device.kind === 'audiooutput')?.deviceId || '',
        }))
      } catch {
        if (active) setDeviceError('Impossible de détecter les périphériques audio et vidéo.')
      }
    }

    void refreshDevices()
    mediaDevices.addEventListener('devicechange', refreshDevices)
    return () => {
      active = false
      mediaDevices.removeEventListener('devicechange', refreshDevices)
    }
  }, [])

  useEffect(() => {
    const video = previewRef.current
    if (video && cameraPreview) video.srcObject = cameraPreview
    return () => {
      if (video) video.srcObject = null
    }
  }, [cameraPreview])

  useEffect(() => {
    if (!microphoneTest) {
      setMicrophoneLevel(0)
      return
    }

    const context = new AudioContext()
    const analyser = context.createAnalyser()
    analyser.fftSize = 512
    context.createMediaStreamSource(microphoneTest).connect(analyser)
    const samples = new Uint8Array(analyser.fftSize)
    let frame = 0
    let active = true
    const updateLevel = () => {
      if (!active) return
      analyser.getByteTimeDomainData(samples)
      const rms = Math.sqrt(samples.reduce((sum, sample) => sum + (sample - 128) ** 2, 0) / samples.length)
      setMicrophoneLevel(Math.min(100, Math.round(rms * 1.8)))
      frame = requestAnimationFrame(updateLevel)
    }

    void context.resume()
    updateLevel()
    return () => {
      active = false
      cancelAnimationFrame(frame)
      microphoneTest.getTracks().forEach(track => track.stop())
      void context.close()
    }
  }, [microphoneTest])

  useEffect(() => {
    if (!session) return
    const updateCountdown = () => {
      const remaining = new Date(session.starts_at).getTime() - Date.now()
      setCountdown(remaining > 0 ? formatCountdown(remaining) : '')
    }
    updateCountdown()
    const timer = window.setInterval(updateCountdown, 1000)
    return () => window.clearInterval(timer)
  }, [session])

  useEffect(() => () => cameraPreview?.getTracks().forEach(track => track.stop()), [cameraPreview])

  async function toggleCameraPreview() {
    setDeviceError('')
    if (cameraPreview) {
      cameraPreview.getTracks().forEach(track => track.stop())
      setCameraPreview(null)
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: selection.cameraId ? { deviceId: { exact: selection.cameraId } } : true,
      })
      setCameraPreview(stream)
      const updated = await navigator.mediaDevices.enumerateDevices()
      setDevices(updated)
    } catch {
      setDeviceError('La caméra est inaccessible. Vérifiez les autorisations du navigateur et son branchement.')
    }
  }

  async function toggleMicrophoneTest() {
    setDeviceError('')
    if (microphoneTest) {
      microphoneTest.getTracks().forEach(track => track.stop())
      setMicrophoneTest(null)
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: false,
        audio: selection.microphoneId ? { deviceId: { exact: selection.microphoneId } } : true,
      })
      setMicrophoneTest(stream)
      const updated = await navigator.mediaDevices.enumerateDevices()
      setDevices(updated)
    } catch {
      setDeviceError('Le microphone est inaccessible. Vérifiez les autorisations du navigateur et son branchement.')
    }
  }

  async function testConnection() {
    setDeviceError('')
    const startedAt = performance.now()
    try {
      await apiRequest('/health', { auth: false, retryAuth: false, cache: 'no-store' })
      setLatency(Math.round(performance.now() - startedAt))
    } catch {
      setDeviceError('Le serveur FlexEdu est injoignable. Vérifiez votre connexion.')
      setLatency(null)
    }
  }

  function join() {
    cameraPreview?.getTracks().forEach(track => track.stop())
    microphoneTest?.getTracks().forEach(track => track.stop())
    setCameraPreview(null)
    setMicrophoneTest(null)
    onJoin(selection)
  }

  if (waiting) {
    return (
      <section className="page-wrap prejoin-wrap">
        <div className="prejoin-card prejoin-card-orbit">
          <span className="feature-icon"><Radio/></span>
          <div className="eyebrow">Salle d’attente</div>
          <h1>Votre demande<br/><span className="text-gradient">est envoyée.</span></h1>
          <p className="page-lead">Le professeur doit accepter votre entrée. La salle vérifie automatiquement sa réponse.</p>
          <div className="waiting-indicator"><span className="live-dot"/> En attente de validation…</div>
          {requestError && <p className="form-message" role="alert">La demande n’a pas pu être vérifiée. Réessayez dans un instant.</p>}
          <button className="button button-quiet" onClick={onCancelWaiting}>Quitter la salle d’attente</button>
          <p className="prejoin-audio-note">La demande reste visible au formateur si vous revenez dans cette salle.</p>
        </div>
      </section>
    )
  }

  const microphones = devices.filter(device => device.kind === 'audioinput')
  const cameras = devices.filter(device => device.kind === 'videoinput')
  const speakers = devices.filter(device => device.kind === 'audiooutput')

  return (
    <section className="page-wrap prejoin-wrap">
      <div className="prejoin-card prejoin-card-orbit">
        <span className="feature-icon"><ShieldCheck/></span>
        <div className="eyebrow">Hall de la classe</div>
        <h1>{session?.title || 'Préparez votre'}<br/><span className="text-gradient">{session?.course?.title || 'espace.'}</span></h1>
        {session && (
          <div className="prejoin-session-meta">
            <span>{session.teacher?.name || 'Votre formateur'}</span>
            <span>{new Date(session.starts_at).toLocaleString('fr-FR')}</span>
            {session.status === 'scheduled' && countdown && <strong>Ouverture dans {countdown}</strong>}
            {session.status === 'live' && <strong><i className="live-dot"/> Classe en direct</strong>}
            {session.recording_status === 'recording' && <strong className="recording-badge"><i/> Enregistrement actif</strong>}
            <span className="prejoin-access-badge">
              {session.access_mode === 'course' ? 'Élèves inscrits' : session.access_mode === 'public' ? 'Lien public' : 'Salle d’attente'}
            </span>
          </div>
        )}
        <p className="page-lead">Votre caméra et votre microphone restent coupés jusqu’à ce que vous les activiez dans la salle.</p>

        <div className="prejoin-device-grid">
          <div className={cameraPreview ? 'prejoin-preview is-active' : 'prejoin-preview'}>
            {cameraPreview
              ? <video ref={previewRef} autoPlay playsInline muted style={{ filter: blurPreview ? 'blur(8px)' : undefined }}/>
              : <div><CameraOff size={23}/><span>Aperçu caméra désactivé</span></div>}
            <button type="button" className="prejoin-preview-toggle" onClick={() => void toggleCameraPreview()}>
              {cameraPreview ? 'Arrêter l’aperçu' : 'Tester la caméra'}
            </button>
          </div>
          <div className="prejoin-device-controls">
            <label className="field-label">Caméra
              <select value={selection.cameraId} onChange={event => { cameraPreview?.getTracks().forEach(track => track.stop()); setCameraPreview(null); setSelection(current => ({ ...current, cameraId: event.target.value })) }}>
                {cameras.length === 0 && <option value="">Caméra par défaut</option>}
                {cameras.map((device, index) => <option value={device.deviceId} key={device.deviceId}>{deviceName(device, index, 'Caméra')}</option>)}
              </select>
            </label>
            <label className="field-label">Microphone
              <select value={selection.microphoneId} onChange={event => { microphoneTest?.getTracks().forEach(track => track.stop()); setMicrophoneTest(null); setSelection(current => ({ ...current, microphoneId: event.target.value })) }}>
                {microphones.length === 0 && <option value="">Microphone par défaut</option>}
                {microphones.map((device, index) => <option value={device.deviceId} key={device.deviceId}>{deviceName(device, index, 'Microphone')}</option>)}
              </select>
            </label>
            <label className="field-label">Haut-parleur
              <select value={selection.speakerId} onChange={event => setSelection(current => ({ ...current, speakerId: event.target.value }))}>
                {speakers.length === 0 && <option value="">Sortie par défaut</option>}
                {speakers.map((device, index) => <option value={device.deviceId} key={device.deviceId}>{deviceName(device, index, 'Sortie audio')}</option>)}
              </select>
            </label>
            <div className="prejoin-test-row">
              <button type="button" className="button button-quiet" onClick={() => void toggleMicrophoneTest()}>
                {microphoneTest ? <MicOff size={15}/> : <Mic size={15}/>}
                {microphoneTest ? 'Arrêter le test' : 'Tester le micro'}
              </button>
              <button type="button" className="button button-quiet" onClick={() => setBlurPreview(value => !value)} disabled={!cameraPreview}>
                {blurPreview ? 'Retirer le flou' : 'Flouter l’aperçu'}
              </button>
            </div>
            <div className="mic-level-meter" role="meter" aria-label="Niveau du microphone" aria-valuemin={0} aria-valuemax={100} aria-valuenow={microphoneLevel}>
              <span style={{ width: `${microphoneLevel}%` }}/>
            </div>
            <button type="button" className="connection-test" onClick={() => void testConnection()}>
              <Wifi size={14}/>{latency === null ? 'Tester la connexion' : `Serveur FlexEdu · ${latency} ms`}
            </button>
          </div>
        </div>

        <div className="privacy-disclosure">
          <strong><ShieldCheck size={16}/> Votre confidentialité, clairement</strong>
          <p>La caméra et le micro sont inactifs à l’entrée. Le formateur voit votre nom et votre présence. Les signaux facultatifs ne sont transmis que si vous les activez ; aucun onglet n’est lu, aucune capture ni analyse audio/vidéo n’est effectuée.</p>
        </div>
        <label className="engagement-consent">
          <input type="checkbox" checked={engagementConsent} onChange={event => onEngagementConsentChange(event.target.checked)}/>
          <span><strong>Activer les signaux pédagogiques facultatifs</strong><small>Réponses aux sondes, réactions de rythme et main levée. Vous pouvez suivre le live sans les activer.</small></span>
        </label>
        {requiresApproval && <p className="prejoin-access-hint" role="status">Le professeur doit accepter votre demande avant votre entrée.</p>}
        {requestRejected && <p className="prejoin-access-hint is-rejected" role="status">Votre demande a été refusée. Contactez le professeur pour obtenir l’accès.</p>}
        {(error || deviceError) && <p className="form-message" role="alert">{error || deviceError}</p>}
        <div className="prejoin-actions">
          {!requestRejected && <button type="button" className="button button-primary" onClick={join} disabled={joining || sessionLoading || !session} aria-busy={joining || sessionLoading}>{requiresApproval ? <UserRoundPlus size={17}/> : <ArrowRight size={17}/>}<span>{primaryLabel}</span></button>}
          <button type="button" className="button button-quiet" onClick={() => window.history.back()}>Quitter</button>
        </div>
        <p className="prejoin-audio-note"><Headphones size={14}/> Les réglages audio ne s’activent qu’après votre action.</p>
      </div>
    </section>
  )
}
