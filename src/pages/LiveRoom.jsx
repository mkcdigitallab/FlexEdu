import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Room, RoomEvent, Track } from 'livekit-client'
import { useAuth } from '../context/useAuth.js'
import { liveSessionsApi } from '../services/api.js'
import { Header } from '../components/Header.jsx'

function VideoTile({ participant, revision }) {
  const videoRef = useRef(null)
  const publication = participant.getTrackPublication(Track.Source.Camera)
  const track = publication?.track

  useEffect(() => {
    const element = videoRef.current
    if (!track || !element) return undefined
    track.attach(element)
    return () => {
      track.detach(element)
    }
  }, [track, revision])

  return (
    <article className="live-video-tile">
      {track ? (
        <video ref={videoRef} autoPlay playsInline muted={participant.isLocal} />
      ) : (
        <div className="live-video-placeholder">
          {(participant.name || participant.identity || 'A').slice(0, 1).toUpperCase()}
        </div>
      )}
      <span>{participant.isLocal ? 'Vous' : participant.name || participant.identity}</span>
    </article>
  )
}

function AudioOutput({ participant }) {
  const audioRef = useRef(null)
  const publication = participant.getTrackPublication(Track.Source.Microphone)
  const track = publication?.track

  useEffect(() => {
    const element = audioRef.current
    if (!track || !element) return undefined
    track.attach(element)
    return () => {
      track.detach(element)
    }
  }, [track])

  return <audio ref={audioRef} autoPlay />
}

function liveConnectionErrorMessage(error) {
  const message = error instanceof Error ? error.message : String(error)
  if (/invalid token/i.test(message)) {
    return 'LiveKit a rejeté le jeton. Vérifiez que LIVEKIT_URL, LIVEKIT_API_KEY et LIVEKIT_API_SECRET correspondent au même projet.'
  }
  return message
}

export function LiveRoom() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const inviteToken = new URLSearchParams(location.search).get('invite')
  const [room, setRoom] = useState(null)
  const [session, setSession] = useState(null)
  const [messages, setMessages] = useState([])
  const [message, setMessage] = useState('')
  const [microphoneEnabled, setMicrophoneEnabled] = useState(false)
  const [cameraEnabled, setCameraEnabled] = useState(false)
  const [canPublish, setCanPublish] = useState(false)
  const [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(true)
  const [connectionAttempt, setConnectionAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [disconnected, setDisconnected] = useState(false)
  const [waitingRoomStatus, setWaitingRoomStatus] = useState('')
  const [joinRequests, setJoinRequests] = useState([])
  const [busyRequestId, setBusyRequestId] = useState('')
  const chatEndRef = useRef(null)
  const canManage = Boolean(
    session &&
      (user?.role === 'admin' ||
        (user?.role === 'teacher' && session.teacher_id === user.id)),
  )

  useEffect(() => {
    let active = true
    let connectedSuccessfully = false
    let connectedRoom
    const participantsChanged = () => setRevision((value) => value + 1)
    const receiveData = (payload, participant, _kind, topic) => {
      if (topic !== 'forma-chat') return
      try {
        const content = JSON.parse(new TextDecoder().decode(payload))
        if (
          content?.type !== 'chat' ||
          typeof content.text !== 'string' ||
          !content.text.trim() ||
          content.text.length > 500
        ) return
        setMessages((current) => [
          ...current.slice(-99),
          {
            id: `${Date.now()}-${current.length}`,
            sender: participant?.name || participant?.identity || 'Participant',
            text: content.text.trim(),
            sentAt: new Date().toISOString(),
          },
        ])
      } catch {
        setError('Un message reçu dans le chat est illisible.')
      }
    }

    async function connect() {
      setLoading(true)
      setError('')
      setRoom(null)
      setSession(null)
      setCanPublish(false)
      setDisconnected(false)
      setWaitingRoomStatus('')
      setMicrophoneEnabled(false)
      setCameraEnabled(false)
      setMessages([])
      try {
        if (inviteToken) {
          const accessResponse = await liveSessionsApi.requestAccess(id, inviteToken)
          if (!active) return
          setSession(accessResponse.data.session)
          if (
            accessResponse.data.status === 'pending' ||
            accessResponse.data.status === 'rejected'
          ) {
            setWaitingRoomStatus(accessResponse.data.status)
            return
          }
        }
        const response = await liveSessionsApi.join(id, inviteToken)
        const data = response.data
        if (!active) return
        setSession(data.session)
        setCanPublish(data.can_publish === true)
        connectedRoom = new Room({ adaptiveStream: true, dynacast: true })
        connectedRoom.on(RoomEvent.TrackSubscribed, participantsChanged)
        connectedRoom.on(RoomEvent.TrackUnsubscribed, participantsChanged)
        connectedRoom.on(RoomEvent.LocalTrackPublished, participantsChanged)
        connectedRoom.on(RoomEvent.LocalTrackUnpublished, participantsChanged)
        connectedRoom.on(RoomEvent.ParticipantConnected, participantsChanged)
        connectedRoom.on(RoomEvent.ParticipantDisconnected, participantsChanged)
        connectedRoom.on(RoomEvent.DataReceived, receiveData)
        connectedRoom.on(RoomEvent.Disconnected, () => {
          if (!active) return
          setRoom(null)
          setDisconnected(connectedSuccessfully)
        })
        await connectedRoom.connect(data.server_url, data.token)
        connectedSuccessfully = true
        if (!active) {
          await connectedRoom.disconnect()
          return
        }
        setRoom(connectedRoom)
        setRevision((value) => value + 1)
      } catch (requestError) {
        if (active) {
          setDisconnected(false)
          setError(liveConnectionErrorMessage(requestError))
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    connect()
    return () => {
      active = false
      if (connectedRoom) void connectedRoom.disconnect()
    }
  }, [id, connectionAttempt, inviteToken])

  useEffect(() => {
    if (waitingRoomStatus !== 'pending') return undefined
    let active = true
    const checkRequest = async () => {
      try {
        const response = await liveSessionsApi.myJoinRequest(id)
        if (!active || response.data.status === 'pending') return
        setWaitingRoomStatus(response.data.status)
        if (response.data.status === 'accepted') {
          setConnectionAttempt((attempt) => attempt + 1)
        }
      } catch (requestError) {
        if (active) setError(requestError.message)
      }
    }
    const intervalId = window.setInterval(() => void checkRequest(), 3000)
    void checkRequest()
    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [id, waitingRoomStatus])

  useEffect(() => {
    if (!room || !canManage || session?.access_mode !== 'public_waiting') {
      return undefined
    }
    let active = true
    const loadRequests = async () => {
      try {
        const response = await liveSessionsApi.joinRequests(id)
        if (active) setJoinRequests(response.data)
      } catch (requestError) {
        if (active) setError(requestError.message)
      }
    }
    void loadRequests()
    const intervalId = window.setInterval(() => void loadRequests(), 3000)
    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [id, room, canManage, session?.access_mode])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function toggleMicrophone() {
    if (!room) return
    const enabled = !microphoneEnabled
    try {
      await room.localParticipant.setMicrophoneEnabled(enabled)
      setMicrophoneEnabled(enabled)
      setRevision((value) => value + 1)
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function toggleCamera() {
    if (!room) return
    const enabled = !cameraEnabled
    try {
      await room.localParticipant.setCameraEnabled(enabled)
      setCameraEnabled(enabled)
      setRevision((value) => value + 1)
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function sendMessage(event) {
    event.preventDefault()
    const text = message.trim()
    if (!room || !text || text.length > 500) return
    try {
      await room.localParticipant.publishData(
        new TextEncoder().encode(JSON.stringify({ type: 'chat', text })),
        { reliable: true, topic: 'forma-chat' },
      )
      setMessages((current) => [
        ...current.slice(-99),
        {
          id: `${Date.now()}-local`,
          sender: user?.name || 'Vous',
          text,
          sentAt: new Date().toISOString(),
        },
      ])
      setMessage('')
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function updateRecording(action) {
    setBusy(true)
    setError('')
    try {
      const response =
        action === 'start'
          ? await liveSessionsApi.startRecording(id)
          : await liveSessionsApi.stopRecording(id)
      setSession(response.data)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function decideJoinRequest(requestId, status) {
    setBusyRequestId(requestId)
    setError('')
    try {
      await liveSessionsApi.decideJoinRequest(id, requestId, status)
      setJoinRequests((current) => current.filter((request) => request.id !== requestId))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusyRequestId('')
    }
  }

  async function endSession() {
    setBusy(true)
    setError('')
    try {
      await liveSessionsApi.end(id)
      navigate('/live')
    } catch (requestError) {
      setError(requestError.message)
      setBusy(false)
    }
  }

  const participants = room
    ? [room.localParticipant, ...room.remoteParticipants.values()]
    : []

  return (
    <>
      <Header />
      <main className="live-room-page">
        <div className="live-room-heading">
          <div>
            <Link className="back" to="/live">← Retour aux lives</Link>
            <span className="kicker">SALLE DE COURS EN DIRECT</span>
            <h1>{session?.title || 'Connexion au live…'}</h1>
            <p>{session?.course?.title || 'Vidéo, audio et chat en direct'}</p>
          </div>
          <span className="live-room-indicator">
            <i />
            {loading
              ? 'CONNEXION…'
              : disconnected
                ? 'DÉCONNECTÉ'
                : room
                  ? 'EN DIRECT'
                  : 'NON CONNECTÉ'}
          </span>
        </div>

        {error && (
          <div className="alert" role="alert">
            {error}
            {!room && !loading && (
              <button
                type="button"
                onClick={() => setConnectionAttempt((attempt) => attempt + 1)}
              >
                Réessayer
              </button>
            )}
          </div>
        )}
        {disconnected && (
          <div className="alert" role="status">
            Le live est terminé ou la connexion a été interrompue.{' '}
            <Link to="/live">Retour aux lives</Link>
          </div>
        )}
        {session?.recording_status === 'recording' && (
          <div className="live-recording-notice" role="status">
            Cet échange est en cours d’enregistrement.
          </div>
        )}

        {loading ? (
          <div className="state"><i className="spinner" />Connexion à la salle…</div>
        ) : waitingRoomStatus === 'pending' ? (
          <section className="live-admission-state" role="status">
            <h2>Demande envoyée</h2>
            <p>Le formateur doit accepter votre demande avant votre entrée dans le live.</p>
            <span>Cette page se mettra à jour automatiquement.</span>
          </section>
        ) : waitingRoomStatus === 'rejected' ? (
          <section className="live-admission-state" role="status">
            <h2>Demande refusée</h2>
            <p>Le formateur n’a pas autorisé votre accès à ce live.</p>
          </section>
        ) : (
          <div className="live-room-layout">
            <section className="live-stage" aria-label="Participants au live">
              <div className="live-video-grid">
                {participants.map((participant) => (
                  <VideoTile
                    key={participant.identity}
                    participant={participant}
                    revision={revision}
                  />
                ))}
                {participants.filter((participant) => !participant.isLocal).map((participant) => (
                  <AudioOutput key={`audio-${participant.identity}`} participant={participant} />
                ))}
                {!participants.length && (
                  <div className="state">Aucun participant connecté.</div>
                )}
              </div>
              <div className="live-controls">
                {!canPublish && (
                  <p role="status">Vous suivez le cours en lecture seule.</p>
                )}
                {canPublish && <button type="button" disabled={!room} onClick={toggleMicrophone}>
                  {microphoneEnabled ? 'Couper le micro' : 'Activer le micro'}
                </button>}
                {canPublish && <button type="button" disabled={!room} onClick={toggleCamera}>
                  {cameraEnabled ? 'Couper la caméra' : 'Activer la caméra'}
                </button>}
                {canManage && session?.recording_status !== 'recording' && (
                  <button
                    type="button"
                    disabled={!room || busy}
                    onClick={() => updateRecording('start')}
                  >
                    {busy ? 'Patientez…' : 'Démarrer l’enregistrement'}
                  </button>
                )}
                {canManage && session?.recording_status === 'recording' && (
                  <button
                    type="button"
                    disabled={!room || busy}
                    onClick={() => updateRecording('stop')}
                  >
                    {busy ? 'Patientez…' : 'Arrêter l’enregistrement'}
                  </button>
                )}
                {canManage && (
                  <button
                    className="live-end-button"
                    type="button"
                    disabled={!room || busy}
                    onClick={endSession}
                  >
                    Terminer le live
                  </button>
                )}
              </div>
            </section>

            <aside className="live-chat">
              {canManage && session?.access_mode === 'public_waiting' && (
                <section className="live-admission-queue" aria-live="polite">
                  <h2>Demandes d’accès ({joinRequests.length})</h2>
                  {joinRequests.length ? (
                    joinRequests.map((request) => (
                      <article className="live-admission-request" key={request.id}>
                        <strong>{request.user?.name || 'Apprenant'}</strong>
                        <div>
                          <button
                            type="button"
                            disabled={busyRequestId === request.id}
                            onClick={() => decideJoinRequest(request.id, 'accepted')}
                          >
                            Accepter
                          </button>
                          <button
                            type="button"
                            disabled={busyRequestId === request.id}
                            onClick={() => decideJoinRequest(request.id, 'rejected')}
                          >
                            Refuser
                          </button>
                        </div>
                      </article>
                    ))
                  ) : (
                    <p className="live-chat-empty">Aucune demande en attente.</p>
                  )}
                </section>
              )}
              <h2>Chat du live</h2>
              <div className="live-chat-messages" aria-live="polite">
                {messages.map((item) => (
                  <article className="live-chat-message" key={item.id}>
                    <b>{item.sender}</b>
                    <p>{item.text}</p>
                    <time>
                      {new Intl.DateTimeFormat('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      }).format(new Date(item.sentAt))}
                    </time>
                  </article>
                ))}
                {!messages.length && (
                  <p className="live-chat-empty">Les messages apparaîtront ici pendant la séance.</p>
                )}
                <div ref={chatEndRef} />
              </div>
              <form className="live-chat-form" onSubmit={sendMessage}>
                <label className="sr-only" htmlFor="live-chat-message">Votre message</label>
                <input
                  id="live-chat-message"
                  value={message}
                  onChange={(event) => setMessage(event.target.value.slice(0, 500))}
                  maxLength={500}
                  placeholder="Écrire un message…"
                  disabled={!room}
                />
                <button type="submit" disabled={!room || !message.trim()}>
                  Envoyer
                </button>
              </form>
              <small>Le chat n’est pas conservé après le live.</small>
            </aside>
          </div>
        )}
      </main>
    </>
  )
}
