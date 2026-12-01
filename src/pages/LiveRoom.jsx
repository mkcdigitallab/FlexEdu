import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Room, RoomEvent, Track } from 'livekit-client'
import { useAuth } from '../context/useAuth.js'
import { liveSessionsApi } from '../services/api.js'
import { Header } from '../components/Header.jsx'


function LiveIcon({ name, size = 19 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }
  const paths = {
    mic: <><rect x="9" y="2.5" width="6" height="12" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3m-4 0h8" /></>,
    micOff: <><path d="M9 9v2.5a3 3 0 0 0 5.1 2.1M15 9V5.5a3 3 0 0 0-5.8-1M5.5 11.5a6.5 6.5 0 0 0 11 4.6M12 18v3m-4 0h8M3 3l18 18" /></>,
    camera: <><rect x="3" y="6" width="13" height="12" rx="2.5" /><path d="m16 10 5-3v10l-5-3z" /></>,
    cameraOff: <><path d="m3 3 18 18M10 6h4a2 2 0 0 1 2 2v2l5-3v10l-3.2-1.9M7 6.5 3 6v12h13" /></>,
    screen: <><rect x="3" y="3" width="18" height="14" rx="2" /><path d="M8 21h8m-4-4v4m-3-10 3-3 3 3" /></>,
    users: <><path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20" /><circle cx="10" cy="8" r="3.5" /><path d="M17 4.7a3.5 3.5 0 0 1 0 6.6M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.3" /></>,
    chat: <><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-6.5A7.5 7.5 0 1 1 20 11.5Z" /><path d="M8 11h8m-8 3h5" /></>,
    expand: <><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" /></>,
    phone: <><path d="M7 3H4a1 1 0 0 0-1 1c0 9.4 7.6 17 17 17a1 1 0 0 0 1-1v-3l-5-2-2 2a14 14 0 0 1-8-8l2-2-2-5Z" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    record: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" /></>,
  }
  return <svg {...common}>{paths[name] || paths.chat}</svg>
}

function participantDisplayName(participant, localName) {
  if (participant.isLocal) return localName || 'Vous'
  return participant.name?.trim() || 'Participant'
}

function participantRole(participant) {
  try {
    return JSON.parse(participant.metadata || '{}').role || 'learner'
  } catch {
    return 'learner'
  }
}

function pushLiveReaction(setReactionFeed, timersRef, emoji, sender) {
  const reaction = { id: `${Date.now()}-${Math.random()}`, emoji, sender }
  setReactionFeed((current) => [...current.slice(-5), reaction])
  const timer = window.setTimeout(() => {
    setReactionFeed((current) => current.filter((item) => item.id !== reaction.id))
    timersRef.current.delete(timer)
  }, 2800)
  timersRef.current.add(timer)
}

function formatElapsedTime(seconds) {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainingSeconds = seconds % 60
  return [hours, minutes, remainingSeconds].map((value) => String(value).padStart(2, '0')).join(':')
}

function VideoTile({ participant, revision, source = Track.Source.Camera, displayName, isSpeaking, isPinned }) {
  const videoRef = useRef(null)
  const publication = participant.getTrackPublication(source)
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
    <article className={`${source === Track.Source.ScreenShare ? 'live-video-tile live-screen-tile' : 'live-video-tile'}${isSpeaking ? ' is-speaking' : ''}${isPinned ? ' is-pinned' : ''}`}>
      {track ? (
        <video ref={videoRef} autoPlay playsInline muted={participant.isLocal} />
      ) : (
        <div className="live-video-placeholder">
          {displayName.slice(0, 1).toUpperCase()}
        </div>
      )}
      <span>{source === Track.Source.ScreenShare ? 'Partage d’écran · ' : ''}{displayName}</span>
      {isSpeaking && <b className="live-speaking-badge">Prend la parole</b>}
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
  const [screenShareEnabled, setScreenShareEnabled] = useState(false)
  const [screenShareAllowed, setScreenShareAllowed] = useState(false)
  const [screenShareRequestPending, setScreenShareRequestPending] = useState(false)
  const [screenShareRequests, setScreenShareRequests] = useState({})
  const [activePanel, setActivePanel] = useState('chat')
  const [raisedHands, setRaisedHands] = useState({})
  const [reactionFeed, setReactionFeed] = useState([])
  const [activeSpeakerIds, setActiveSpeakerIds] = useState([])
  const [pinnedIdentity, setPinnedIdentity] = useState('')
  const [handRaised, setHandRaised] = useState(false)
  const [connectedAt, setConnectedAt] = useState(null)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [notice, setNotice] = useState('')
  const [moderatingIdentity, setModeratingIdentity] = useState('')
  const [canPublish, setCanPublish] = useState(false)
  const [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(true)
  const [connectionAttempt, setConnectionAttempt] = useState(0)
  const [entryConfirmed, setEntryConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [disconnected, setDisconnected] = useState(false)
  const [waitingRoomStatus, setWaitingRoomStatus] = useState('')
  const [joinRequests, setJoinRequests] = useState([])
  const [busyRequestId, setBusyRequestId] = useState('')
  const chatEndRef = useRef(null)
  const stageRef = useRef(null)
  const reactionTimersRef = useRef(new Set())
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
      try {
        const content = JSON.parse(new TextDecoder().decode(payload))
        if (topic === 'forma-chat') {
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
              sender: participant?.name?.trim() || 'Participant',
              text: content.text.trim(),
              sentAt: new Date().toISOString(),
            },
          ])
          return
        }
        if (topic !== 'forma-live-control' || !participant) return
        if (content?.type === 'screen_share_request') {
          setScreenShareRequests((current) => ({ ...current, [participant.identity]: participant.name?.trim() || 'Apprenant' }))
          return
        }
        if (content?.type === 'screen_share_decision') {
          if (content.targetIdentity === room?.localParticipant?.identity) {
            setScreenShareRequestPending(false)
            setScreenShareAllowed(content.allowed === true)
            setNotice(content.allowed ? 'Le professeur a autorisé votre partage d’écran.' : 'Le professeur a refusé votre demande de partage.')
          }
          return
        }
        if (content?.type === 'raise_hand' && typeof content.active === 'boolean') {
          setRaisedHands((current) => {
            const next = { ...current }
            if (content.active) {
              next[participant.identity] = participant.name?.trim() || 'Participant'
            } else {
              delete next[participant.identity]
            }
            return next
          })
        }
        if (
          content?.type === 'reaction' &&
          typeof content.emoji === 'string' &&
          ['👍', '👏', '❤️', '😂', '🎉', '🤔'].includes(content.emoji)
        ) {
          pushLiveReaction(setReactionFeed, reactionTimersRef, content.emoji, participant.name?.trim() || 'Participant')
        }
      } catch {
        setError('Un message reçu dans la salle est illisible.')
      }
    }

    async function connect() {
      if (!entryConfirmed) {
        setLoading(false)
        return
      }
      setLoading(true)
      setError('')
      setRoom(null)
      setSession(null)
      setCanPublish(false)
      setScreenShareAllowed(false)
      setScreenShareRequestPending(false)
      setScreenShareRequests({})
      setDisconnected(false)
      setWaitingRoomStatus('')
      setMicrophoneEnabled(false)
      setCameraEnabled(false)
      setScreenShareEnabled(false)
      setMessages([])
      setRaisedHands({})
      setReactionFeed([])
      setActiveSpeakerIds([])
      setHandRaised(false)
      setConnectedAt(null)
      setElapsedSeconds(0)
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
        setScreenShareAllowed(data.can_share_screen === true)
        connectedRoom = new Room({ adaptiveStream: true, dynacast: true })
        connectedRoom.on(RoomEvent.TrackSubscribed, participantsChanged)
        connectedRoom.on(RoomEvent.TrackUnsubscribed, participantsChanged)
        connectedRoom.on(RoomEvent.TrackMuted, participantsChanged)
        connectedRoom.on(RoomEvent.TrackUnmuted, participantsChanged)
        connectedRoom.on(RoomEvent.LocalTrackPublished, participantsChanged)
        connectedRoom.on(RoomEvent.LocalTrackUnpublished, (publication) => {
          participantsChanged()
          if (publication.source === Track.Source.ScreenShare) {
            setScreenShareEnabled(false)
          }
        })
        connectedRoom.on(RoomEvent.ParticipantConnected, participantsChanged)
        connectedRoom.on(RoomEvent.ParticipantDisconnected, (participant) => {
          participantsChanged()
          setRaisedHands((current) => {
            const next = { ...current }
            delete next[participant.identity]
            return next
          })
          setPinnedIdentity((current) => current === participant.identity ? '' : current)
        })
        connectedRoom.on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
          setActiveSpeakerIds(speakers.map((speaker) => speaker.identity))
        })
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
        setConnectedAt(Date.now())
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
  }, [id, connectionAttempt, inviteToken, entryConfirmed])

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

  useEffect(() => {
    if (!room || !connectedAt) return undefined
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - connectedAt) / 1000))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [room, connectedAt])

  useEffect(() => () => {
    reactionTimersRef.current.forEach((timer) => window.clearTimeout(timer))
    reactionTimersRef.current.clear()
  }, [])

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

  async function requestScreenShare() {
    if (!room || canManage || screenShareAllowed || screenShareRequestPending) return
    try {
      await publishLiveControl({ type: 'screen_share_request' })
      setScreenShareRequestPending(true)
      setNotice('Votre demande de partage a été envoyée au professeur.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function decideScreenShareRequest(identity, allowed) {
    setModeratingIdentity(identity)
    setError('')
    try {
      await liveSessionsApi.setScreenSharePermission(id, identity, allowed)
      await room.localParticipant.publishData(
        new TextEncoder().encode(JSON.stringify({ type: 'screen_share_decision', targetIdentity: identity, allowed })),
        { reliable: true, topic: 'forma-live-control', destinationIdentities: [identity] },
      )
      setScreenShareRequests((current) => {
        const next = { ...current }
        delete next[identity]
        return next
      })
      setNotice(allowed ? 'Partage d’écran autorisé.' : 'Demande de partage refusée.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setModeratingIdentity('')
    }
  }

  async function toggleScreenShare() {
    if (!room || !canPublish) return
    const enabled = !screenShareEnabled
    try {
      await room.localParticipant.setScreenShareEnabled(enabled)
      setScreenShareEnabled(enabled)
      setRevision((value) => value + 1)
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function publishLiveControl(payload) {
    if (!room) return
    await room.localParticipant.publishData(
      new TextEncoder().encode(JSON.stringify(payload)),
      { reliable: true, topic: 'forma-live-control' },
    )
  }

  async function toggleHandRaise() {
    const next = !handRaised
    try {
      await publishLiveControl({ type: 'raise_hand', active: next })
      setHandRaised(next)
      setRaisedHands((current) => {
        const updated = { ...current }
        if (next) updated[room.localParticipant.identity] = user?.name || 'Vous'
        else delete updated[room.localParticipant.identity]
        return updated
      })
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function sendReaction(emoji) {
    try {
      await publishLiveControl({ type: 'reaction', emoji })
      pushLiveReaction(setReactionFeed, reactionTimersRef, emoji, user?.name || 'Vous')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function copyMeetingLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setNotice('Lien de la salle copié.')
      window.setTimeout(() => setNotice(''), 2600)
    } catch {
      setError('Impossible de copier le lien sur cet appareil.')
    }
  }

  async function muteAllParticipants() {
    const targets = participants
      .filter((participant) => !participant.isLocal)
      .map((participant) => ({
        identity: participant.identity,
        publication: participant.getTrackPublication(Track.Source.Microphone),
      }))
      .filter(({ publication }) => publication?.trackSid && !publication.isMuted)

    if (!targets.length) {
      setNotice('Aucun micro actif à couper.')
      window.setTimeout(() => setNotice(''), 2400)
      return
    }

    setModeratingIdentity('all')
    setError('')
    const results = await Promise.allSettled(
      targets.map(({ identity, publication }) =>
        liveSessionsApi.muteParticipant(id, identity, publication.trackSid),
      ),
    )
    const mutedCount = results.filter((result) => result.status === 'fulfilled').length
    if (mutedCount) {
      setNotice(mutedCount === 1 ? 'Un micro a été coupé.' : `${mutedCount} micros ont été coupés.`)
      window.setTimeout(() => setNotice(''), 2800)
    }
    if (mutedCount !== targets.length) {
      setError('Certains micros n’ont pas pu être coupés. Réessayez depuis la liste des participants.')
    }
    setModeratingIdentity('')
  }

  async function muteParticipant(identity, trackSid) {
    setModeratingIdentity(identity)
    setError('')
    try {
      await liveSessionsApi.muteParticipant(id, identity, trackSid)
      setNotice('Le micro du participant a été coupé.')
      window.setTimeout(() => setNotice(''), 2600)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setModeratingIdentity('')
    }
  }

  async function removeParticipant(identity) {
    setModeratingIdentity(identity)
    setError('')
    try {
      await liveSessionsApi.removeParticipant(id, identity)
      setNotice('Le participant a été retiré de la salle.')
      window.setTimeout(() => setNotice(''), 2800)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setModeratingIdentity('')
    }
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await stageRef.current?.requestFullscreen?.()
      } else {
        await document.exitFullscreen()
      }
    } catch {
      setError('Le mode plein écran n’est pas disponible sur cet appareil.')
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

  async function leaveSession() {
    if (room) await room.disconnect()
    navigate('/live')
  }

  const participants = room
    ? [room.localParticipant, ...room.remoteParticipants.values()]
    : []
  const videoTiles = participants.flatMap((participant) => {
    const screenTrack = participant.getTrackPublication(Track.Source.ScreenShare)?.track
    return [
      ...(screenTrack ? [{ participant, source: Track.Source.ScreenShare }] : []),
      { participant, source: Track.Source.Camera },
    ]
  }).sort((first, second) => {
    if (first.source === Track.Source.ScreenShare) return -1
    if (second.source === Track.Source.ScreenShare) return 1
    if (first.participant.identity === pinnedIdentity) return -1
    if (second.participant.identity === pinnedIdentity) return 1
    return 0
  })
   return (
    <>
      <style>{`
        .live-prejoin-card {
          width: min(100%, 650px);
          margin: 36px auto 64px;
          padding: clamp(24px, 5vw, 42px);
          border: 1px solid var(--line);
          border-radius: 22px;
          background: linear-gradient(145deg, rgba(255,255,255,.98), rgba(239,243,255,.82));
          box-shadow: 0 22px 65px rgba(33, 53, 100, .09);
          text-align: left;
        }
        .live-prejoin-icon {
          display: grid; place-items: center; width: 54px; height: 54px;
          margin-bottom: 22px; border-radius: 17px; color: #536fda;
          background: rgba(112,136,240,.13);
        }
        .live-prejoin-kicker { color: #657acb; font-size: 10px; font-weight: 800; letter-spacing: 1.7px; }
        .live-prejoin-card h2 { margin: 9px 0 10px; color: var(--ink); font-size: clamp(25px, 4vw, 34px); letter-spacing: -1px; }
        .live-prejoin-intro { max-width: 530px; color: var(--muted); font-size: 14px; line-height: 1.75; }
        .live-prejoin-device-list { display: grid; gap: 10px; margin: 25px 0 18px; }
        .live-prejoin-device {
          display: flex; align-items: center; gap: 13px; padding: 14px;
          border: 1px solid #e4e9f5; border-radius: 13px; background: rgba(255,255,255,.85);
        }
        .live-prejoin-device-icon { display: grid; place-items: center; width: 40px; height: 40px; flex: 0 0 auto; border-radius: 12px; background: #f0f2f7; color: #657087; }
        .live-prejoin-device span:nth-child(2) { display: grid; gap: 4px; min-width: 0; }
        .live-prejoin-device strong { color: var(--ink); font-size: 13px; }
        .live-prejoin-device small { color: var(--muted); font-size: 11px; line-height: 1.5; }
        .live-prejoin-device>b { margin-left: auto; color: #68758a; font-size: 9px; letter-spacing: .7px; white-space: nowrap; }
        .live-prejoin-privacy { padding: 14px 16px; border-left: 3px solid #7088f0; border-radius: 0 11px 11px 0; background: rgba(112,136,240,.09); }
        .live-prejoin-privacy strong { color: var(--ink); font-size: 12px; }
        .live-prejoin-privacy p { margin-top: 5px; color: var(--muted); font-size: 11px; line-height: 1.7; }
        .live-prejoin-enter { width: 100%; margin-top: 22px; min-height: 52px; border-radius: 11px; }
        .live-prejoin-enter span { margin-left: 5px; font-size: 17px; }
        .live-prejoin-back { display: block; margin-top: 16px; text-align: center; color: var(--muted); font-size: 12px; }
        .live-prejoin-back:hover { color: #536fda; }
        @media (max-width: 600px) {
          .live-prejoin-card { margin: 20px auto 38px; padding: 22px 17px; border-radius: 17px; }
          .live-prejoin-device { gap: 9px; padding: 11px 9px; }
          .live-prejoin-device-icon { width: 35px; height: 35px; }
          .live-prejoin-device>b { font-size: 8px; }
        }
        .live-meet-page .live-meet-stage .live-video-tile:not(.live-screen-tile) {
          aspect-ratio: 4 / 3;
          min-height: 0;
          overflow: hidden;
          border-radius: 22px;
        }
        .live-meet-page .live-meet-stage .live-video-tile:not(.live-screen-tile) video {
          width: 100%;
          height: 100%;
          min-height: 0;
          aspect-ratio: 4 / 3;
          object-fit: cover;
          border-radius: inherit;
        }
        @media (max-width: 600px) {
          .live-meet-page .live-meet-stage .live-video-tile:not(.live-screen-tile),
          .live-meet-page .live-meet-stage .live-video-tile:not(.live-screen-tile) video {
            min-height: 0;
            aspect-ratio: 4 / 3;
          }
        }
      `}</style>
      <Header />
      <main className="live-room-page live-meet-page">
        <div className="live-room-heading live-meet-heading">
          <div className="live-meet-title">
            <Link className="back live-back-link" to="/live">
              <span aria-hidden="true">←</span> Mes sessions
            </Link>
            <div className="live-meet-eyebrow">
              <span className={room ? 'live-pulse is-active' : 'live-pulse'} />
              {loading ? 'Connexion à la salle' : disconnected ? 'Connexion interrompue' : room ? 'Session en direct' : 'Salle de cours'}
            </div>
            <h1>{session?.title || 'Connexion au live…'}</h1>
            <p>{session?.course?.title || 'Votre espace de cours en direct'}</p>
          </div>
          <div className="live-meet-heading-meta">
            <span className="live-secure-badge"><i /> Connexion sécurisée</span>
            {room && <span className="live-meet-duration">{formatElapsedTime(elapsedSeconds)}</span>}
            {room && <button className="live-copy-link" type="button" onClick={copyMeetingLink}>Copier le lien</button>}
            <span className="live-room-indicator">
              <i />
              {loading ? 'CONNEXION…' : disconnected ? 'DÉCONNECTÉ' : room ? 'EN DIRECT' : 'NON CONNECTÉ'}
            </span>
          </div>
        </div>

        {error && (
          <div className="alert live-meet-alert" role="alert">
            <span>{error}</span>
            {!room && !loading && (
              <button type="button" onClick={() => setConnectionAttempt((attempt) => attempt + 1)}>
                Réessayer
              </button>
            )}
          </div>
        )}
        {disconnected && (
          <div className="alert live-meet-alert" role="status">
            <span>Le live est terminé ou la connexion a été interrompue.</span>
            <Link to="/live">Retour aux sessions</Link>
          </div>
        )}
        {notice && <div className="live-meet-notice" role="status">{notice}</div>}
        {session?.recording_status === 'recording' && (
          <div className="live-recording-notice live-meet-recording" role="status">
            <i /> Enregistrement en cours
          </div>
        )}

        {!entryConfirmed ? (
          <section className="live-prejoin-card" aria-labelledby="live-prejoin-title">
            <div className="live-prejoin-icon"><LiveIcon name="users" size={27} /></div>
            <span className="live-prejoin-kicker">AVANT DE REJOINDRE</span>
            <h2 id="live-prejoin-title">Préparez votre entrée</h2>
            <p className="live-prejoin-intro">
              Vous allez rejoindre une session en direct. Prenez un instant pour vérifier
              les règles de confidentialité avant d’entrer.
            </p>
            <div className="live-prejoin-device-list">
              <div className="live-prejoin-device">
                <span className="live-prejoin-device-icon"><LiveIcon name="cameraOff" size={21} /></span>
                <span><strong>Caméra désactivée</strong><small>Aucune image ne sera diffusée à votre arrivée.</small></span>
                <b>DÉSACTIVÉE</b>
              </div>
              <div className="live-prejoin-device">
                <span className="live-prejoin-device-icon"><LiveIcon name="micOff" size={21} /></span>
                <span><strong>Micro désactivé</strong><small>Aucun son ne sera transmis à votre arrivée.</small></span>
                <b>DÉSACTIVÉ</b>
              </div>
            </div>
            <div className="live-prejoin-privacy">
              <strong>Vous gardez le contrôle.</strong>
              <p>Votre caméra et votre micro ne s’activent que si vous appuyez volontairement sur leurs boutons dans la salle. Le navigateur pourra alors vous demander une autorisation.</p>
            </div>
            <button className="btn btn-primary live-prejoin-enter" type="button" onClick={() => setEntryConfirmed(true)}>
              Entrer dans le live <span aria-hidden="true">→</span>
            </button>
            <Link className="live-prejoin-back" to="/live">Pas maintenant · Retour aux sessions</Link>
          </section>
        ) : loading ? (
          <div className="live-meet-loading"><i className="spinner" />Connexion à la salle…</div>
        ) : waitingRoomStatus === 'pending' ? (
          <section className="live-admission-state live-meet-admission" role="status">
            <span className="live-admission-symbol"><LiveIcon name="users" size={28} /></span>
            <h2>Votre demande a bien été envoyée</h2>
            <p>Le formateur doit autoriser votre entrée. Gardez cette page ouverte, nous vous préviendrons dès qu’une décision sera prise.</p>
            <span className="live-waiting-indicator"><i /> En attente de validation</span>
          </section>
        ) : waitingRoomStatus === 'rejected' ? (
          <section className="live-admission-state live-meet-admission" role="status">
            <span className="live-admission-symbol"><LiveIcon name="close" size={28} /></span>
            <h2>Accès non autorisé</h2>
            <p>Le formateur n’a pas autorisé votre accès à cette session.</p>
            <Link className="btn btn-outline" to="/live">Revenir aux sessions</Link>
          </section>
        ) : (
          <div className="live-room-layout live-meet-layout">
            <section className="live-stage live-meet-stage" ref={stageRef} aria-label="Salle vidéo">
              <div className="live-stage-topbar">
                <div>
                  <span className="live-stage-live"><i /> EN DIRECT</span>
                  <span className="live-stage-course">{session?.course?.title || 'Salle de cours'}</span>
                </div>
                <div className="live-stage-count">
                  <LiveIcon name="users" size={16} />
                  <strong>{participants.length}</strong>
                  <span>{participants.length > 1 ? 'participants' : 'participant'}</span>
                </div>
              </div>

              {reactionFeed.length > 0 && (
                <div className="live-reaction-feed" aria-live="polite">
                  {reactionFeed.map((reaction) => (
                    <span className="live-reaction-bubble" key={reaction.id}><b>{reaction.emoji}</b><small>{reaction.sender}</small></span>
                  ))}
                </div>
              )}
              <div className={videoTiles.some((tile) => tile.source === Track.Source.ScreenShare) ? 'live-video-grid live-video-grid-screen' : 'live-video-grid live-video-grid-meet'}>
                {videoTiles.map(({ participant, source }) => (
                  <VideoTile
                    key={`${participant.identity}-${source}`}
                    participant={participant}
                    source={source}
                    revision={revision}
                    displayName={participantDisplayName(participant, user?.name)}
                    isSpeaking={activeSpeakerIds.includes(participant.identity)}
                    isPinned={pinnedIdentity === participant.identity}
                  />
                ))}
                {participants.filter((participant) => !participant.isLocal).map((participant) => (
                  <AudioOutput key={`audio-${participant.identity}`} participant={participant} />
                ))}
                {!participants.length && (
                  <div className="live-stage-empty">
                    <span><LiveIcon name="users" size={30} /></span>
                    <h2>Votre salle est prête</h2>
                    <p>Les participants apparaîtront ici dès leur arrivée.</p>
                  </div>
                )}
              </div>

              <div className="live-stage-footer">
                {!canPublish && <span className="live-viewer-note">Vous participez en mode écoute.</span>}
                {canPublish && <span className="live-viewer-note">Vos commandes de participation</span>}
                <button className="live-fullscreen-button" type="button" onClick={toggleFullscreen} title="Plein écran" aria-label="Afficher la vidéo en plein écran">
                  <LiveIcon name="expand" size={17} />
                </button>
              </div>

              {canManage && Object.keys(screenShareRequests).length > 0 && (
                <section className="live-admission-queue live-screen-share-requests" aria-live="polite">
                  <div className="live-sidebar-section-heading"><h2>Demandes de partage d’écran</h2><span>{Object.keys(screenShareRequests).length}</span></div>
                  {Object.entries(screenShareRequests).map(([identity, name]) => (
                    <article className="live-admission-request" key={identity}>
                      <strong>{name}</strong>
                      <div>
                        <button type="button" disabled={moderatingIdentity === identity} onClick={() => decideScreenShareRequest(identity, true)}>Autoriser</button>
                        <button type="button" disabled={moderatingIdentity === identity} onClick={() => decideScreenShareRequest(identity, false)}>Refuser</button>
                      </div>
                    </article>
                  ))}
                </section>
              )}
              <div className="live-social-controls">
                {canManage && participants.some((participant) => !participant.isLocal && participant.getTrackPublication(Track.Source.Microphone)?.trackSid && !participant.getTrackPublication(Track.Source.Microphone)?.isMuted) && (
                  <button className="live-social-button" type="button" disabled={!room || moderatingIdentity === 'all'} onClick={muteAllParticipants}>
                    <LiveIcon name="micOff" size={16} /> {moderatingIdentity === 'all' ? 'En cours…' : 'Couper tous les micros'}
                  </button>
                )}
                <button className={handRaised ? 'live-social-button is-raised' : 'live-social-button'} type="button" disabled={!room} onClick={toggleHandRaise}>
                  <span>✋</span>{handRaised ? 'Baisser la main' : 'Lever la main'}
                </button>
                <div className="live-reaction-picker" aria-label="Envoyer une réaction">
                  {['👍', '👏', '❤️', '😂', '🎉', '🤔'].map((emoji) => (
                    <button key={emoji} type="button" disabled={!room} onClick={() => sendReaction(emoji)} aria-label={`Réagir ${emoji}`}>{emoji}</button>
                  ))}
                </div>
              </div>
              <div className="live-controls live-meet-controls">
                <div className="live-control-group">
                  {canPublish && (
                    <>
                      <button className={microphoneEnabled ? 'live-control-button is-on' : 'live-control-button'} type="button" disabled={!room} onClick={toggleMicrophone} aria-label={microphoneEnabled ? 'Couper le micro' : 'Activer le micro'}>
                        <span className="live-control-icon"><LiveIcon name={microphoneEnabled ? 'mic' : 'micOff'} /></span>
                        <small>{microphoneEnabled ? 'Micro actif' : 'Micro coupé'}</small>
                      </button>
                      <button className={cameraEnabled ? 'live-control-button is-on' : 'live-control-button'} type="button" disabled={!room} onClick={toggleCamera} aria-label={cameraEnabled ? 'Couper la caméra' : 'Activer la caméra'}>
                        <span className="live-control-icon"><LiveIcon name={cameraEnabled ? 'camera' : 'cameraOff'} /></span>
                        <small>{cameraEnabled ? 'Caméra active' : 'Caméra coupée'}</small>
                      </button>
                      {canManage || screenShareAllowed ? (
                        <button className={screenShareEnabled ? 'live-control-button is-on' : 'live-control-button'} type="button" disabled={!room} onClick={toggleScreenShare} aria-label={screenShareEnabled ? 'Arrêter le partage d’écran' : 'Partager l’écran'}>
                          <span className="live-control-icon"><LiveIcon name="screen" /></span>
                          <small>{screenShareEnabled ? 'Partage actif' : 'Partager l’écran'}</small>
                        </button>
                      ) : (
                        <button className={screenShareRequestPending ? 'live-control-button is-on' : 'live-control-button'} type="button" disabled={!room || screenShareRequestPending} onClick={requestScreenShare} aria-label="Demander l’autorisation de partager l’écran">
                          <span className="live-control-icon"><LiveIcon name="screen" /></span>
                          <small>{screenShareRequestPending ? 'Demande envoyée' : 'Demander à partager'}</small>
                        </button>
                      )}
                    </>
                  )}
                  {canManage && session?.recording_status !== 'recording' && (
                    <button className="live-control-button" type="button" disabled={!room || busy} onClick={() => updateRecording('start')} aria-label="Démarrer l’enregistrement">
                      <span className="live-control-icon"><LiveIcon name="record" /></span>
                      <small>{busy ? 'Patientez…' : 'Enregistrer'}</small>
                    </button>
                  )}
                  {canManage && session?.recording_status === 'recording' && (
                    <button className="live-control-button is-recording" type="button" disabled={!room || busy} onClick={() => updateRecording('stop')} aria-label="Arrêter l’enregistrement">
                      <span className="live-control-icon"><LiveIcon name="record" /></span>
                      <small>{busy ? 'Patientez…' : 'Arrêter rec.'}</small>
                    </button>
                  )}
                </div>
                {room && (
                  <button className="live-hangup-button" type="button" disabled={!room || (canManage && busy)} onClick={canManage ? endSession : leaveSession} aria-label={canManage ? 'Terminer le live' : 'Quitter le live'}>
                    <LiveIcon name="phone" size={19} />
                    <span>{canManage ? 'Terminer' : 'Quitter'}</span>
                  </button>
                )}
              </div>
            </section>

            <aside className="live-chat live-meet-sidebar">
              {canManage && session?.access_mode === 'public_waiting' && (
                <section className="live-admission-queue live-meet-queue" aria-live="polite">
                  <div className="live-sidebar-section-heading">
                    <h2>Demandes d’accès</h2>
                    <span>{joinRequests.length}</span>
                  </div>
                  {joinRequests.length ? (
                    joinRequests.map((request) => (
                      <article className="live-admission-request" key={request.id}>
                        <strong>{request.user?.name || 'Apprenant'}</strong>
                        <div>
                          <button type="button" disabled={busyRequestId === request.id} onClick={() => decideJoinRequest(request.id, 'accepted')}>Accepter</button>
                          <button type="button" disabled={busyRequestId === request.id} onClick={() => decideJoinRequest(request.id, 'rejected')}>Refuser</button>
                        </div>
                      </article>
                    ))
                  ) : (
                    <p className="live-chat-empty">Aucune demande en attente.</p>
                  )}
                </section>
              )}
              <div className="live-sidebar-tabs" role="tablist" aria-label="Panneau latéral">
                <button className={activePanel === 'chat' ? 'is-active' : ''} type="button" role="tab" aria-selected={activePanel === 'chat'} onClick={() => setActivePanel('chat')}>
                  <LiveIcon name="chat" size={16} /> Discussion
                </button>
                <button className={activePanel === 'people' ? 'is-active' : ''} type="button" role="tab" aria-selected={activePanel === 'people'} onClick={() => setActivePanel('people')}>
                  <LiveIcon name="users" size={16} /> Participants <span>{participants.length}</span>
                </button>
              </div>

              {activePanel === 'people' ? (
                <section className="live-people-panel" role="tabpanel">
                  <div className="live-sidebar-panel-title">
                    <h2>Dans cette session</h2>
                    <p>{participants.length} personne{participants.length > 1 ? 's' : ''} connectée{participants.length > 1 ? 's' : ''}</p>
                  </div>
                  <div className="live-people-list">
                    {participants.map((participant) => (
                      <article className="live-person-row" key={participant.identity}>
                        <span className="live-person-avatar">{participantDisplayName(participant, user?.name).slice(0, 1).toUpperCase()}</span>
                        <span className="live-person-name"><strong>{participant.isLocal ? 'Vous' : participantDisplayName(participant, user?.name)}</strong><small>{participant.isLocal ? 'Votre compte' : participantRole(participant) === 'teacher' ? 'Formateur' : 'Apprenant'}{activeSpeakerIds.includes(participant.identity) ? ' · Parle' : ''}{participant.getTrackPublication(Track.Source.Microphone)?.isMuted ? ' · Micro coupé' : ''}</small></span>
                        {raisedHands[participant.identity] && <span className="live-raised-hand" title="Main levée">✋</span>}
                        <span className="live-person-status" title="Connecté"><i /></span>
                        <div className="live-person-actions">
                          <button type="button" onClick={() => setPinnedIdentity((current) => current === participant.identity ? '' : participant.identity)}>{pinnedIdentity === participant.identity ? 'Désépingler' : 'Épingler'}</button>
                          {canManage && !participant.isLocal && (
                            <>
                              {participant.getTrackPublication(Track.Source.Microphone)?.trackSid && !participant.getTrackPublication(Track.Source.Microphone)?.isMuted && (
                                <button type="button" disabled={moderatingIdentity === participant.identity} onClick={() => muteParticipant(participant.identity, participant.getTrackPublication(Track.Source.Microphone).trackSid)}>Couper le micro</button>
                              )}
                              <button className="is-danger" type="button" disabled={moderatingIdentity === participant.identity} onClick={() => removeParticipant(participant.identity)}>{moderatingIdentity === participant.identity ? 'Action…' : 'Retirer'}</button>
                            </>
                          )}
                        </div>
                      </article>
                    ))}
                    {!participants.length && <p className="live-chat-empty">Aucun participant pour le moment.</p>}
                  </div>
                </section>
              ) : (
                <>
                  <div className="live-chat-messages live-meet-messages" role="tabpanel" aria-label="Messages de la discussion">
                    {messages.map((item) => (
                      <article className="live-chat-message live-meet-message" key={item.id}>
                        <b>{item.sender}</b>
                        <p>{item.text}</p>
                        <time>{new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date(item.sentAt))}</time>
                      </article>
                    ))}
                    {!messages.length && (
                      <div className="live-chat-empty live-chat-empty-meet">
                        <span><LiveIcon name="chat" size={25} /></span>
                        <strong>La discussion commence ici</strong>
                        <p>Échangez avec les participants pendant la séance.</p>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>
                  <form className="live-chat-form live-meet-chat-form" onSubmit={sendMessage}>
                    <label className="sr-only" htmlFor="live-chat-message">Votre message</label>
                    <input id="live-chat-message" value={message} onChange={(event) => setMessage(event.target.value.slice(0, 500))} maxLength={500} placeholder="Écrire un message…" disabled={!room} />
                    <button type="submit" disabled={!room || !message.trim()} aria-label="Envoyer le message"><span>Envoyer</span><b>↗</b></button>
                  </form>
                  <small className="live-chat-retention">Les messages ne sont pas conservés après le live.</small>
                </>
              )}
            </aside>
          </div>
        )}
      </main>
    </>
  )
}
