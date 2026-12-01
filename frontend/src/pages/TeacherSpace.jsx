import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { courseCategories } from '../data/courseCategories.js'
import { coursesApi, liveSessionsApi } from '../services/api.js'
import { fallbackCover, getCourseCover } from '../data/courseCover.js'
import { Footer } from '../components/Footer.jsx'
import { Header } from '../components/Header.jsx'
import { Icon } from '../components/Icon.jsx'

const courseStatuses = [
  { value: '', label: 'Toutes' },
  { value: 'published', label: 'Publiées' },
  { value: 'draft', label: 'Brouillons' },
  { value: 'archived', label: 'Archivées' },
]

const statusLabels = {
  draft: 'Brouillon',
  published: 'Publiée',
  archived: 'Archivée',
}

const levelLabels = {
  beginner: 'Débutant',
  intermediate: 'Intermédiaire',
  advanced: 'Avancé',
}

export function TeacherSpace() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const { user } = useAuth()
  const [courses, setCourses] = useState([])
  const [meta, setMeta] = useState({ page: 1, total_pages: 1, total: 0 })
  const [loadedKey, setLoadedKey] = useState('')
  const [requestError, setRequestError] = useState({ key: '', message: '' })
  const [actionError, setActionError] = useState('')
  const [publishingId, setPublishingId] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [sessions, setSessions] = useState([])
  const [sessionsLoading, setSessionsLoading] = useState(true)
  const [sessionsError, setSessionsError] = useState('')
  const [editingCourse, setEditingCourse] = useState(null)
  const [editValues, setEditValues] = useState({ title: '', description: '', category: 'Dev', level: 'beginner' })
  const [savingCourse, setSavingCourse] = useState(false)
  const [editError, setEditError] = useState('')
  const [courseActionId, setCourseActionId] = useState('')

  const page = Math.max(1, Number(params.get('page') || 1))
  const status = params.get('status') || ''
  const userName = user?.name || user?.full_name || 'Formateur'
  const requestKey = JSON.stringify({ page, status, reloadKey })
  const loading = loadedKey !== requestKey
  const error = requestError.key === requestKey ? requestError.message : ''

  useEffect(() => {
    let active = true

    coursesApi.mine({ page, per_page: 12, status })
      .then((response) => {
        if (!active) return
        const data = Array.isArray(response.data) ? response.data : []
        setCourses(data)
        setMeta(response.meta || { page, total_pages: 1, total: data.length })
      })
      .catch((requestError) => {
        if (active) setRequestError({ key: requestKey, message: requestError.message })
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey)
      })

    return () => { active = false }
  }, [page, status, reloadKey, requestKey])

  useEffect(() => {
    let active = true
    liveSessionsApi.mine()
      .then((response) => {
        if (active) setSessions(Array.isArray(response.data) ? response.data : [])
      })
      .catch((error) => {
        if (active) setSessionsError(error.message)
      })
      .finally(() => {
        if (active) setSessionsLoading(false)
      })
    return () => { active = false }
  }, [reloadKey])

  const publishedCount = courses.filter((course) => course.status === 'published').length
  const draftCount = courses.filter((course) => course.status === 'draft').length
  const upcomingSessions = sessions
    .filter((session) => session.status === 'scheduled' && new Date(session.starts_at) >= new Date())
    .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at))
    .slice(0, 3)
  const liveCount = sessions.filter((session) => session.status === 'live').length

  function openCourseEditor(course) {
    setEditingCourse(course)
    setEditValues({
      title: course.title || '',
      description: course.description || '',
      category: course.category || 'Dev',
      level: course.level || 'beginner',
    })
    setEditError('')
  }

  async function saveCourse(event) {
    event.preventDefault()
    if (!editingCourse) return
    setSavingCourse(true)
    setEditError('')
    try {
      const response = await coursesApi.update(editingCourse.id, {
        title: editValues.title.trim(),
        description: editValues.description.trim() || null,
        category: editValues.category,
        level: editValues.level,
      })
      const updated = response.data || { ...editingCourse, ...editValues }
      setCourses((current) => current.map((course) => course.id === editingCourse.id ? { ...course, ...updated } : course))
      setEditingCourse(null)
    } catch (error) {
      setEditError(error.message)
    } finally {
      setSavingCourse(false)
    }
  }

  async function changeCourseStatus(course) {
    const nextStatus = course.status === 'archived' ? 'draft' : 'archived'
    const confirmation = nextStatus === 'archived'
      ? `Archiver « ${course.title} » ? La formation ne sera plus proposée dans le catalogue.`
      : `Remettre « ${course.title} » en brouillon ?`
    if (!window.confirm(confirmation)) return
    setCourseActionId(course.id)
    setActionError('')
    try {
      await coursesApi.update(course.id, { status: nextStatus })
      if (status && status !== nextStatus) {
        setReloadKey((key) => key + 1)
      } else {
        setCourses((current) => current.map((item) => item.id === course.id ? { ...item, status: nextStatus } : item))
      }
    } catch (error) {
      setActionError(error.message)
    } finally {
      setCourseActionId('')
    }
  }

  function updateFilters(nextStatus = status, nextPage = 1) {
    setParams({
      ...(nextStatus ? { status: nextStatus } : {}),
      page: String(nextPage),
    })
  }

  async function publishCourse(courseId) {
    setPublishingId(courseId)
    setActionError('')
    try {
      await coursesApi.update(courseId, { status: 'published' })
      if (status === 'draft') {
        setReloadKey((key) => key + 1)
      } else {
        setCourses((current) => current.map((course) =>
          course.id === courseId ? { ...course, status: 'published' } : course,
        ))
      }
    } catch (requestError) {
      setActionError(requestError.message)
    } finally {
      setPublishingId('')
    }
  }

  return (
    <>
      <Header />
      <main className="teacher-workspace">
        <aside className="teacher-sidebar">
          <Link className="teacher-sidebar-brand" to="/">
            <span className="teacher-brand-mark">F</span>
            <span>Flex<strong>Edu</strong><small>ESPACE FORMATEUR</small></span>
          </Link>

          <div className="teacher-sidebar-label">VOTRE ESPACE</div>
          <nav className="teacher-sidebar-nav" aria-label="Navigation formateur">
            <NavLink to="/teacher" end className={({ isActive }) => isActive ? 'active' : ''}>
              <Icon name="grid" size={17} /> Tableau de bord
            </NavLink>
            <a href="#formations">
              <Icon name="book" size={17} /> Mes formations
            </a>
            <NavLink to="/create-course">
              <Icon name="plus" size={17} /> Créer une formation
            </NavLink>
            <NavLink to="/live">
              <Icon name="clock" size={17} /> Sessions en direct
            </NavLink>
          </nav>

          <div className="teacher-sidebar-help">
            <span><Icon name="spark" size={17} /></span>
            <strong>Un cours prend forme étape par étape.</strong>
            <p>Préparez vos leçons, puis partagez votre formation avec vos apprenants.</p>
            <Link to="/create-course">Créer un cours <Icon name="arrow" size={13} /></Link>
          </div>

          <div className="teacher-sidebar-user">
            <span className="teacher-avatar-large">{userName.slice(0, 1).toUpperCase()}</span>
            <span className="teacher-user-copy">{userName}<small>Compte formateur</small></span>
          </div>
        </aside>

        <section className="teacher-main">
          <div className="teacher-topline">
            <span>TABLEAU DE BORD <b>/</b> FORMATIONS</span>
            <Link to="/courses">Voir le catalogue <Icon name="arrow" size={14} /></Link>
          </div>

          <section className="teacher-welcome">
            <div className="teacher-welcome-copy">
              <span className="teacher-eyebrow"><i /> VOTRE ESPACE DE CRÉATION</span>
              <h1>Bonjour {userName.split(' ')[0]}.</h1>
              <p>Retrouvez vos formations et poursuivez leur préparation depuis un seul endroit.</p>
              <div className="teacher-welcome-actions">
                <Link className="teacher-primary-action" to="/create-course">
                  <Icon name="plus" size={17} /> Créer une formation
                </Link>
                <Link className="teacher-secondary-action" to="/live">
                  Programmer un live <Icon name="arrow" size={14} />
                </Link>
              </div>
            </div>
            <div className="teacher-welcome-art" aria-hidden="true">
              <div className="teacher-art-orbit teacher-art-orbit-one" />
              <div className="teacher-art-orbit teacher-art-orbit-two" />
              <div className="teacher-art-sheet teacher-art-sheet-back" />
              <div className="teacher-art-sheet teacher-art-sheet-front">
                <span className="teacher-art-icon"><Icon name="book" size={24} /></span>
                <i /><i /><i />
                <b>Votre prochain cours</b>
              </div>
              <span className="teacher-art-dot teacher-art-dot-one" />
              <span className="teacher-art-dot teacher-art-dot-two" />
            </div>
          </section>

          {location.state?.notice && (
            <div className="teacher-feedback teacher-feedback-success" role="status">
              <span>✓</span>{location.state.notice}
            </div>
          )}

          <section className="teacher-metrics-grid" aria-label="Vue d’ensemble">
            <article className="teacher-metric-card">
              <span className="teacher-metric-icon"><Icon name="book" size={19} /></span>
              <div><strong>{loading ? '—' : meta.total}</strong><span>Formations au total</span></div>
            </article>
            <article className="teacher-metric-card">
              <span className="teacher-metric-icon is-green"><Icon name="spark" size={19} /></span>
              <div><strong>{loading ? '—' : publishedCount}</strong><span>Publiées sur cette page</span></div>
            </article>
            <article className="teacher-metric-card">
              <span className="teacher-metric-icon is-amber"><Icon name="book" size={19} /></span>
              <div><strong>{loading ? '—' : draftCount}</strong><span>Brouillons sur cette page</span></div>
            </article>
            <article className="teacher-metric-card">
              <span className="teacher-metric-icon is-live"><Icon name="clock" size={19} /></span>
              <div><strong>{sessionsLoading ? '—' : liveCount}</strong><span>Lives en cours</span></div>
            </article>
          </section>

          <section className="teacher-upcoming-panel">
            <div className="teacher-upcoming-heading">
              <div><span className="teacher-section-kicker">À VENIR</span><h2>Vos prochaines séances</h2></div>
              <Link to="/live">Gérer les lives <Icon name="arrow" size={14} /></Link>
            </div>
            {sessionsLoading ? <p className="teacher-upcoming-muted">Chargement des séances…</p> :
              sessionsError ? <p className="teacher-upcoming-muted">{sessionsError}</p> :
              upcomingSessions.length ? (
                <div className="teacher-upcoming-list">
                  {upcomingSessions.map((session) => (
                    <article className="teacher-upcoming-item" key={session.id}>
                      <span className="teacher-upcoming-date">
                        <strong>{new Intl.DateTimeFormat('fr-FR', { day: '2-digit' }).format(new Date(session.starts_at))}</strong>
                        <small>{new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(new Date(session.starts_at))}</small>
                      </span>
                      <div><strong>{session.title}</strong><small>{session.course?.title || 'Formation'} · {new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date(session.starts_at))}</small></div>
                      <Link to="/live" aria-label={`Gérer ${session.title}`}><Icon name="arrow" size={15} /></Link>
                    </article>
                  ))}
                </div>
              ) : <p className="teacher-upcoming-muted">Aucune séance programmée. Vos prochains lives apparaîtront ici.</p>}
          </section>

          <section className="teacher-courses-section" id="formations">
            <div className="teacher-section-heading">
              <div>
                <span className="teacher-section-kicker">VOTRE BIBLIOTHÈQUE</span>
                <h2>Mes formations</h2>
                <p>Chaque formation peut être enrichie avec un programme de leçons.</p>
              </div>
              <Link className="teacher-create-link" to="/create-course">
                <Icon name="plus" size={16} /> Nouvelle formation
              </Link>
            </div>

            <div className="teacher-filter-row">
              <div className="teacher-status-filters" role="group" aria-label="Filtrer les formations">
                {courseStatuses.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={status === item.value ? 'is-selected' : ''}
                    aria-pressed={status === item.value}
                    onClick={() => updateFilters(item.value)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <span className="teacher-results-count">
                {loading ? 'Chargement…' : `${meta.total} résultat(s)`}
              </span>
            </div>

            {actionError && <div className="teacher-feedback teacher-feedback-error" role="alert">{actionError}</div>}

            {loading ? (
              <div className="teacher-loading"><i className="spinner" />Chargement de vos formations…</div>
            ) : error ? (
              <div className="teacher-empty-state">
                <span className="teacher-empty-icon">!</span>
                <h3>Vos formations ne sont pas accessibles.</h3>
                <p>{error}</p>
                <button type="button" className="teacher-primary-action" onClick={() => setReloadKey((key) => key + 1)}>Réessayer</button>
              </div>
            ) : courses.length ? (
              <div className="teacher-course-grid">
                {courses.map((course) => {
                  const category = courseCategories.find(({ value }) => value === course.category)?.label || course.category || 'Formation'
                  return (
                    <article className="teacher-course-card" key={course.id}>
                      <Link className="teacher-course-visual" to={`/courses/${encodeURIComponent(course.id)}`} aria-label={`Ouvrir ${course.title}`}>
                        <img src={getCourseCover(course)} alt="" loading="lazy" onError={(event) => { event.currentTarget.src = fallbackCover }} />
                        <span className={`teacher-course-status status-${course.status}`}>
                          <i />{statusLabels[course.status] || course.status}
                        </span>
                      </Link>
                      <div className="teacher-course-content">
                        <div className="teacher-course-meta">
                          <span>{category}</span><i /> <span>{levelLabels[course.level] || course.level || 'Tous niveaux'}</span>
                        </div>
                        <h3><Link to={`/courses/${encodeURIComponent(course.id)}`}>{course.title}</Link></h3>
                        <p>{course.description || 'Ajoutez des leçons pour présenter le contenu de cette formation.'}</p>
                        <div className="teacher-course-actions">
                          <Link className="teacher-manage-action" to={`/courses/${encodeURIComponent(course.id)}`}>
                            Gérer le programme <Icon name="arrow" size={14} />
                          </Link>
                          <button className="teacher-course-edit" type="button" onClick={() => openCourseEditor(course)}>
                            Modifier
                          </button>
                          {course.status === 'draft' ? (
                            <button
                              className="teacher-publish-action"
                              type="button"
                              disabled={publishingId === course.id}
                              onClick={() => publishCourse(course.id)}
                            >
                              {publishingId === course.id ? 'Publication…' : 'Publier'}
                            </button>
                          ) : course.status === 'published' ? (
                            <Link className="teacher-live-action" to={`/live?course=${encodeURIComponent(course.id)}`} title="Planifier un live">
                              <Icon name="clock" size={15} />
                            </Link>
                          ) : null}
                          <button
                            className="teacher-course-archive"
                            type="button"
                            disabled={courseActionId === course.id}
                            onClick={() => changeCourseStatus(course)}
                          >
                            {courseActionId === course.id ? '…' : course.status === 'archived' ? 'Restaurer' : 'Archiver'}
                          </button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="teacher-empty-state">
                <span className="teacher-empty-icon"><Icon name="book" size={22} /></span>
                <h3>{status ? `Aucune formation ${statusLabels[status]?.toLowerCase() || status}` : 'Votre espace commence ici.'}</h3>
                <p>{status ? 'Essayez un autre filtre pour retrouver vos formations.' : 'Créez votre première formation. Vous pourrez ensuite organiser les leçons et la rendre accessible aux apprenants.'}</p>
                {status ? (
                  <button type="button" className="teacher-secondary-action" onClick={() => updateFilters('')}>Afficher toutes les formations</button>
                ) : (
                  <Link className="teacher-primary-action" to="/create-course"><Icon name="plus" size={16} /> Créer ma première formation</Link>
                )}
              </div>
            )}

            {!loading && !error && meta.total_pages > 1 && (
              <div className="teacher-pagination">
                <span>Page {page} sur {meta.total_pages}</span>
                <div>
                  <button type="button" disabled={page <= 1} onClick={() => updateFilters(status, page - 1)} aria-label="Page précédente">←</button>
                  <strong>{page} / {meta.total_pages}</strong>
                  <button type="button" disabled={page >= meta.total_pages} onClick={() => updateFilters(status, page + 1)} aria-label="Page suivante">→</button>
                </div>
              </div>
            )}
          </section>
        </section>
      </main>
      {editingCourse && (
        <div className="teacher-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !savingCourse) setEditingCourse(null)
        }}>
          <section className="teacher-course-modal" role="dialog" aria-modal="true" aria-labelledby="teacher-edit-title">
            <div className="teacher-modal-heading">
              <div><span className="teacher-section-kicker">MODIFICATION</span><h2 id="teacher-edit-title">Modifier la formation</h2></div>
              <button type="button" onClick={() => setEditingCourse(null)} aria-label="Fermer" disabled={savingCourse}>×</button>
            </div>
            {editError && <div className="teacher-feedback teacher-feedback-error" role="alert">{editError}</div>}
            <form onSubmit={saveCourse}>
              <label className="field">Titre de la formation
                <input value={editValues.title} minLength={3} maxLength={64} required onChange={(event) => setEditValues((current) => ({ ...current, title: event.target.value }))} />
              </label>
              <label className="field">Description
                <textarea value={editValues.description} maxLength={5000} rows={5} onChange={(event) => setEditValues((current) => ({ ...current, description: event.target.value }))} />
              </label>
              <div className="teacher-modal-row">
                <label className="field">Catégorie
                  <select value={editValues.category} onChange={(event) => setEditValues((current) => ({ ...current, category: event.target.value }))}>
                    {courseCategories.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <label className="field">Niveau
                  <select value={editValues.level} onChange={(event) => setEditValues((current) => ({ ...current, level: event.target.value }))}>
                    {Object.entries(levelLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
              </div>
              <div className="teacher-modal-actions">
                <button className="teacher-secondary-action" type="button" onClick={() => setEditingCourse(null)} disabled={savingCourse}>Annuler</button>
                <button className="teacher-primary-action" type="submit" disabled={savingCourse}>{savingCourse ? 'Enregistrement…' : 'Enregistrer les modifications'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
      <Footer />
    </>
  )
}
