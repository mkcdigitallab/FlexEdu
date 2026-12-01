import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { coursesApi, liveSessionsApi } from '../services/api.js'
import { Footer } from '../components/Footer.jsx'
import { Header } from '../components/Header.jsx'

const localDateTime = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16)

const formatDate = (value) =>
  new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(value))

const statusLabels = {
  scheduled: 'Planifié',
  live: 'En direct',
  ended: 'Terminé',
  cancelled: 'Annulé',
}

const accessModeLabels = {
  course: 'Réservé aux apprenants inscrits',
  public: 'Lien public · accès direct',
  public_waiting: 'Lien public · validation requise',
}

export function LiveSessions() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const presetCourseId = searchParams.get('course')
  const navigate = useNavigate()
  const isTeacher = user?.role === 'teacher'
  const [sessions, setSessions] = useState([])
  const [courses, setCourses] = useState([])
  const [courseId, setCourseId] = useState('')
  const [title, setTitle] = useState('')
  const [startsAt, setStartsAt] = useState('')
  const [duration, setDuration] = useState('60')
  const [accessMode, setAccessMode] = useState('course')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [publicLinks, setPublicLinks] = useState({})

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      setLoadError('')
      try {
        const [sessionsResponse, coursesResponse] = await Promise.all([
          liveSessionsApi.mine(),
          isTeacher
            ? coursesApi.mine({ page: 1, per_page: 50, status: 'published' })
            : Promise.resolve({ data: [] }),
        ])
        if (!active) return
        setSessions(Array.isArray(sessionsResponse.data) ? sessionsResponse.data : [])
        const publishedCourses = Array.isArray(coursesResponse.data)
          ? coursesResponse.data.filter((course) => course.status === 'published')
          : []
        setCourses(publishedCourses)
        setCourseId((current) =>
          publishedCourses.find((course) => course.id === presetCourseId)?.id ||
          publishedCourses.find((course) => course.id === current)?.id ||
          publishedCourses[0]?.id ||
          '',
        )
      } catch (requestError) {
        if (active) setLoadError(requestError.message)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [isTeacher, presetCourseId, reloadKey])

  async function schedule(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    try {
      const response = await liveSessionsApi.create({
        course_id: courseId,
        title: title.trim(),
        starts_at: new Date(startsAt).toISOString(),
        duration_minutes: Number(duration),
        access_mode: accessMode,
      })
      setSessions((current) =>
        [...current, response.data].sort(
          (a, b) => new Date(a.starts_at) - new Date(b.starts_at),
        ),
      )
      setTitle('')
      setStartsAt('')
      setNotice('Le live a été planifié.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function createPublicLink(sessionId) {
    setBusyId(sessionId)
    setError('')
    setNotice('')
    try {
      const response = await liveSessionsApi.createPublicLink(sessionId)
      const url = new URL(`/live/${sessionId}`, window.location.origin)
      url.searchParams.set('invite', response.data.invite_token)
      const publicLink = url.toString()
      setPublicLinks((current) => ({ ...current, [sessionId]: publicLink }))
      try {
        await navigator.clipboard.writeText(publicLink)
        setNotice('Lien public copié. Seuls les comptes connectés peuvent le rejoindre.')
      } catch {
        setNotice('Lien créé. Copiez-le depuis le champ affiché sous la séance.')
      }
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusyId('')
    }
  }

  async function startSession(sessionId) {
    setBusyId(sessionId)
    setError('')
    try {
      await liveSessionsApi.start(sessionId)
      navigate(`/live/${sessionId}`)
    } catch (requestError) {
      setError(requestError.message)
      setBusyId('')
    }
  }

  async function cancelSession(sessionId) {
    setBusyId(sessionId)
    setError('')
    try {
      const response = await liveSessionsApi.cancel(sessionId)
      setSessions((current) =>
        current.map((session) =>
          session.id === sessionId ? response.data : session,
        ),
      )
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusyId('')
    }
  }

  async function openRecording(sessionId) {
    setBusyId(sessionId)
    setError('')
    try {
      const response = await liveSessionsApi.recordingUrl(sessionId)
      window.open(response.data.url, '_blank', 'noopener,noreferrer')
      setSessions((current) =>
        current.map((session) =>
          session.id === sessionId
            ? { ...session, recording_status: 'ready' }
            : session,
        ),
      )
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusyId('')
    }
  }

  return (
    <>
      <Header />
      <main className="inner live-sessions-page">
        <Link className="back" to={isTeacher ? '/teacher' : '/my-courses'}>
          ← Retour à mon espace
        </Link>
        <div className="page-heading">
          <span className="kicker">{isTeacher ? 'ESPACE FORMATEUR' : 'APPRENTISSAGE EN DIRECT'}</span>
          <h1>{isTeacher ? 'Vos lives.' : 'Lives et replays.'}</h1>
          <p>
            {isTeacher
              ? 'Planifiez une séance en direct pour les apprenants inscrits à vos formations.'
              : 'Retrouvez les séances en direct et les enregistrements de vos formations.'}
          </p>
        </div>

        {error && <div className="alert" role="alert">{error}</div>}
        {notice && <div className="workspace-notice" role="status">{notice}</div>}

        {isTeacher && (
          <form className="create-form live-schedule-form" onSubmit={schedule}>
            <h2>Planifier un live</h2>
            {courses.length ? (
              <>
                <label className="field">
                  Formation
                  <select
                    value={courseId}
                    onChange={(event) => setCourseId(event.target.value)}
                    required
                  >
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>{course.title}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  Accès au live
                  <select
                    value={accessMode}
                    onChange={(event) => setAccessMode(event.target.value)}
                  >
                    <option value="course">Apprenants inscrits — accès direct</option>
                    <option value="public">Lien public — accès direct, sans salle d’attente</option>
                    <option value="public_waiting">Lien public — le formateur accepte les demandes</option>
                  </select>
                  {accessMode !== 'course' && (
                    <small className="hint">
                      Les personnes invitées doivent être connectées à un compte FlexEdu.
                      Renouveler le lien invalide le précédent.
                    </small>
                  )}
                </label>
                <label className="field">
                  Titre de la séance
                  <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    minLength={3}
                    maxLength={120}
                    required
                    placeholder="Ex. Questions et réponses"
                  />
                </label>
                <div className="live-form-row">
                  <label className="field">
                    Date et heure
                    <input
                      type="datetime-local"
                      value={startsAt}
                      min={localDateTime()}
                      onChange={(event) => setStartsAt(event.target.value)}
                      required
                    />
                  </label>
                  <label className="field">
                    Durée
                    <select
                      value={duration}
                      onChange={(event) => setDuration(event.target.value)}
                    >
                      {[30, 45, 60, 90, 120, 180, 240].map((minutes) => (
                        <option key={minutes} value={minutes}>{minutes} minutes</option>
                      ))}
                    </select>
                  </label>
                </div>
                <button className="btn btn-primary" type="submit">
                  Planifier la séance
                </button>
              </>
            ) : (
              <p className="hint">
                Publiez d’abord une formation pour pouvoir planifier un live.
              </p>
            )}
          </form>
        )}

        <section className="live-session-list">
          <div className="list-heading">
            <h2>{isTeacher ? 'Séances planifiées et passées' : 'Séances de mes formations'}</h2>
          </div>
          {loading ? (
            <div className="state"><i className="spinner" />Chargement des lives…</div>
          ) : loadError ? (
            <div className="alert" role="alert">
              <b>Impossible de charger les lives.</b>
              <p>{loadError}</p>
              <button
                className="btn btn-outline"
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                Réessayer
              </button>
            </div>
          ) : sessions.length ? (
            <div className="live-session-cards">
              {sessions.map((session) => (
                <article className="live-session-card" key={session.id}>
                  <div className="live-session-info">
                    <span className={`status status-${session.status}`}>
                      {statusLabels[session.status] || session.status}
                    </span>
                    <h3>{session.title}</h3>
                    <p>{session.course?.title || 'Formation'} · {formatDate(session.starts_at)}</p>
                    <p className="live-access-label">
                      {accessModeLabels[session.access_mode] || accessModeLabels.course}
                    </p>
                    {!isTeacher && session.teacher?.name && (
                      <p>Avec {session.teacher.name}</p>
                    )}
                    <small>{session.duration_minutes} minutes</small>
                    {isTeacher &&
                      session.access_mode !== 'course' &&
                      publicLinks[session.id] && (
                        <label className="live-share-link">
                          Lien d’invitation (comptes connectés uniquement)
                          <input readOnly value={publicLinks[session.id]} />
                          <small>La création d’un nouveau lien invalide celui-ci.</small>
                        </label>
                      )}
                  </div>
                  <div className="live-session-actions">
                    {isTeacher && session.access_mode !== 'course' && (
                      <button
                        className="btn btn-outline"
                        type="button"
                        disabled={busyId === session.id}
                        onClick={() => createPublicLink(session.id)}
                      >
                        {busyId === session.id
                          ? 'Création…'
                          : publicLinks[session.id]
                            ? 'Renouveler / copier le lien'
                            : 'Créer le lien public'}
                      </button>
                    )}
                    {isTeacher && session.status === 'scheduled' && (
                      <>
                        <button
                          className="btn btn-primary"
                          type="button"
                          disabled={busyId === session.id}
                          onClick={() => startSession(session.id)}
                        >
                          Démarrer le live
                        </button>
                        <button
                          className="live-text-button"
                          type="button"
                          disabled={busyId === session.id}
                          onClick={() => cancelSession(session.id)}
                        >
                          Annuler la séance
                        </button>
                      </>
                    )}
                    {session.status === 'live' && (
                      <Link className="btn btn-primary" to={`/live/${session.id}`}>
                        Rejoindre le live
                      </Link>
                    )}
                    {session.status === 'ended' && session.recording_status !== 'idle' && (
                      <button
                        className="btn btn-secondary"
                        type="button"
                        disabled={busyId === session.id}
                        onClick={() => openRecording(session.id)}
                      >
                        {session.recording_status === 'ready'
                          ? 'Ouvrir le replay'
                          : 'Vérifier la disponibilité du replay'}
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty workspace-empty">
              <span>✳</span>
              <h3>Aucun live pour le moment</h3>
              <p>
                {isTeacher
                  ? 'Planifiez une séance pour vos apprenants.'
                  : 'Les séances de vos formations apparaîtront ici.'}
              </p>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  )
}
