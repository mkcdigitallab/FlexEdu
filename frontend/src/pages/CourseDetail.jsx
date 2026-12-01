import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { courseCategories } from '../data/courseCategories.js'
import { levels } from '../data/coursePresentation.js'
import { coursesApi, enrollmentsApi, lessonsApi } from '../services/api.js'
import { fallbackCover, getCourseCover } from '../data/courseCover.js'
import { Footer } from '../components/Footer.jsx'
import { Header } from '../components/Header.jsx'
import { Icon } from '../components/Icon.jsx'

const blankLesson = {
  module_title: 'Module 1',
  title: '',
  description: '',
  content: '',
  video_url: '',
  duration_minutes: '',
  position: '',
  is_published: false,
}

function getYoutubeEmbed(url) {
  if (!url) return ''
  try {
    const parsed = new URL(url)
    if (parsed.hostname === 'youtu.be') {
      return `https://www.youtube-nocookie.com/embed/${parsed.pathname.slice(1)}`
    }
    if (parsed.hostname.endsWith('youtube.com')) {
      const videoId = parsed.searchParams.get('v')
      if (videoId) return `https://www.youtube-nocookie.com/embed/${videoId}`
      if (parsed.pathname.startsWith('/embed/')) {
        return `https://www.youtube-nocookie.com${parsed.pathname}`
      }
    }
  } catch {
    return ''
  }
  return ''
}

export function CourseDetail() {
  const { id } = useParams()
  const { isAuthenticated, user } = useAuth()
  const [course, setCourse] = useState(null)
  const [courseResult, setCourseResult] = useState({ id: '', state: 'loading', error: '' })
  const [lessons, setLessons] = useState([])
  const [lessonResult, setLessonResult] = useState({ courseId: '', refresh: -1, state: 'idle', error: '' })
  const [lessonActionError, setLessonActionError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [selectedId, setSelectedId] = useState('')
  const [enrolling, setEnrolling] = useState(false)
  const [enrollmentError, setEnrollmentError] = useState('')
  const [enrolled, setEnrolled] = useState(false)
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingId, setEditingId] = useState('')
  const [form, setForm] = useState(blankLesson)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState('')
  const [completionError, setCompletionError] = useState('')
  const [completing, setCompleting] = useState(false)
  const [outlineSearch, setOutlineSearch] = useState('')

  const selectedLesson = useMemo(
    () => lessons.find((lesson) => lesson.id === selectedId) || lessons[0] || null,
    [lessons, selectedId],
  )
  const selectedIndex = lessons.findIndex((lesson) => lesson.id === selectedLesson?.id)
  const moduleGroups = useMemo(() => {
    const groups = new Map()
    lessons.forEach((lesson, index) => {
      const title = lesson.module_title?.trim() || 'Module 1'
      if (!groups.has(title)) groups.set(title, [])
      groups.get(title).push({ lesson, index })
    })
    const normalizedSearch = outlineSearch.trim().toLocaleLowerCase('fr')
    return [...groups.entries()]
      .map(([title, rows]) => ({
        title,
        rows: rows.filter(({ lesson }) =>
          `${title} ${lesson.title}`.toLocaleLowerCase('fr').includes(normalizedSearch),
        ),
      }))
      .filter(({ rows }) => rows.length)
  }, [lessons, outlineSearch])
  const completedLessons = lessons.filter((lesson) => lesson.is_completed).length
  const progressPercent = lessons.length
    ? Math.round((completedLessons / lessons.length) * 100)
    : 0
  const courseState = courseResult.id === id ? courseResult.state : 'loading'
  const courseError = courseResult.id === id ? courseResult.error : ''
  const lessonRequestMatches = lessonResult.courseId === course?.id && lessonResult.refresh === refresh
  const lessonsState = !course?.id || !isAuthenticated
    ? 'idle'
    : lessonRequestMatches
      ? lessonResult.state
      : 'loading'
  const lessonsError = lessonRequestMatches ? lessonResult.error : ''
  const isAdmin = user?.role === 'admin'
  const requesterId = user?.id || user?.user_id
  const isCourseOwner = user?.role === 'teacher' && course?.teacher_id === requesterId
  const canManageLessons = isAdmin || isCourseOwner
  const category =
    courseCategories.find(({ value }) => value === course?.category)?.label || 'Formation'
  const level = levels[course?.level] || 'Tous niveaux'
  const teacherName = course?.teacher?.name || ''

  useEffect(() => {
    let active = true
    coursesApi.get(id)
      .then((response) => {
        if (!active) return
        setCourse(response.data)
        setCourseResult({ id, state: 'ready', error: '' })
      })
      .catch((error) => {
        if (!active) return
        setCourseResult({ id, state: 'error', error: error.message })
      })
    return () => { active = false }
  }, [id])

  useEffect(() => {
    if (!course?.id || !isAuthenticated) return undefined
    let active = true
    lessonsApi.list(course.id)
      .then((response) => {
        if (!active) return
        const rows = Array.isArray(response.data) ? response.data : []
        setLessons(rows)
        setSelectedId((current) =>
          rows.some((lesson) => lesson.id === current)
            ? current
            : rows.find((lesson) => !lesson.is_completed && !lesson.is_locked)?.id ||
              rows[0]?.id ||
              '',
        )
        setLessonResult({ courseId: course.id, refresh, state: 'ready', error: '' })
      })
      .catch((error) => {
        if (!active) return
        setLessons([])
        setLessonResult({
          courseId: course.id,
          refresh,
          state: error.status === 403 ? 'locked' : 'error',
          error: error.message,
        })
      })
    return () => { active = false }
  }, [course?.id, isAuthenticated, refresh])

  async function enroll() {
    setEnrolling(true)
    setEnrollmentError('')
    try {
      await enrollmentsApi.enroll(course.id)
      setEnrolled(true)
      setRefresh((value) => value + 1)
    } catch (error) {
      setEnrollmentError(error.message)
    } finally {
      setEnrolling(false)
    }
  }

  function openCreateForm() {
    setEditingId('')
    setForm(blankLesson)
    setFormError('')
    setEditorOpen(true)
  }

  function openEditForm(lesson) {
    setEditingId(lesson.id)
    setForm({
      module_title: lesson.module_title || 'Module 1',
      title: lesson.title || '',
      description: lesson.description || '',
      content: lesson.content || '',
      video_url: lesson.video_url || '',
      duration_minutes: lesson.duration_minutes ?? '',
      position: lesson.position ?? '',
      is_published: lesson.is_published,
    })
    setFormError('')
    setEditorOpen(true)
  }

  function changeForm(event) {
    const { name, value, checked, type } = event.target
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
  }

  async function saveLesson(event) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    const payload = {
      module_title: form.module_title.trim() || 'Module 1',
      title: form.title.trim(),
      description: form.description.trim() || null,
      content: form.content.trim(),
      video_url: form.video_url.trim() || null,
      duration_minutes: form.duration_minutes === '' ? null : Number(form.duration_minutes),
      ...(form.position !== '' ? { position: Number(form.position) } : {}),
      is_published: form.is_published,
    }
    try {
      const response = editingId
        ? await lessonsApi.update(course.id, editingId, payload)
        : await lessonsApi.create(course.id, payload)
      const savedId = response.data?.id || editingId
      setEditorOpen(false)
      setEditingId('')
      setForm(blankLesson)
      setSelectedId(savedId)
      setRefresh((value) => value + 1)
    } catch (error) {
      setFormError(error.message)
    } finally {
      setSaving(false)
    }
  }

  async function deleteLesson(lesson) {
    if (!window.confirm(`Supprimer la leçon « ${lesson.title} » ? Cette action est définitive.`)) return
    setDeletingId(lesson.id)
    try {
      await lessonsApi.remove(course.id, lesson.id)
      if (selectedId === lesson.id) setSelectedId('')
      setRefresh((value) => value + 1)
    } catch (error) {
      setLessonActionError(error.message)
    } finally {
      setDeletingId('')
    }
  }

  async function completeLesson() {
    if (!selectedLesson) return
    setCompleting(true)
    setCompletionError('')
    try {
      await lessonsApi.complete(course.id, selectedLesson.id)
      const nextLesson = lessons[selectedIndex + 1]
      setLessons((current) => current.map((lesson) => ({
        ...lesson,
        is_completed: lesson.id === selectedLesson.id ? true : lesson.is_completed,
        is_locked: nextLesson?.id === lesson.id ? false : lesson.is_locked,
      })))
      if (nextLesson) setSelectedId(nextLesson.id)
    } catch (error) {
      setCompletionError(error.message)
    } finally {
      setCompleting(false)
    }
  }

  const cover = getCourseCover(course)

  return (
    <>
      <Header />
      <main className="inner course-detail-page course-learning-page">
        <Link className="back course-detail-back" to={canManageLessons ? '/teacher' : '/courses'}>
          <Icon name="arrow" size={15} /> {canManageLessons ? 'Retour à mes formations' : 'Retour aux formations'}
        </Link>

        {courseState === 'loading' ? (
          <div className="state"><i className="spinner" />Chargement de la formation…</div>
        ) : courseState === 'error' ? (
          <div className="course-detail-error" role="alert">
            <h1>Cette formation est inaccessible.</h1>
            <p>{courseError}</p>
            <Link className="btn btn-primary" to="/courses">Retour au catalogue</Link>
          </div>
        ) : course && (
          <>
            <section className="course-hero">
              <div className="course-hero-copy">
                <div className="course-breadcrumb"><span>{category}</span><i /> <span>{level}</span></div>
                <h1>{course.title}</h1>
                <p>{course.description || 'Découvrez le programme et les leçons de cette formation.'}</p>
                <div className="course-hero-meta">
                  {teacherName && (
                    <>
                      <span className="course-teacher-avatar">{teacherName.slice(0, 1).toUpperCase()}</span>
                      <span>Proposé par <strong>{teacherName}</strong></span>
                      <span className="course-meta-divider" />
                    </>
                  )}
                  <span>{lessonsState === 'ready' ? lessons.length : '—'} leçon(s)</span>
                </div>
              </div>
              <div className="course-hero-image">
                <img src={cover} alt="" onError={(event) => { event.currentTarget.src = fallbackCover }} />
                <span className="course-image-label">FLEXEDU · FORMATION</span>
              </div>
            </section>

            <section className="course-learning-section">
              <div className="course-learning-heading">
                <div>
                  <span className="section-eyebrow">VOTRE PARCOURS</span>
                  <h2>Votre parcours par modules</h2>
                  <p>Terminez chaque leçon pour déverrouiller la suivante.</p>
                </div>
                {canManageLessons && (
                  <button className="btn btn-primary" type="button" onClick={openCreateForm}>
                    <Icon name="plus" size={16} /> Ajouter une leçon
                  </button>
                )}
              </div>

              {!isAuthenticated ? (
                <div className="course-access-panel">
                  <div className="course-access-icon"><Icon name="book" size={23} /></div>
                  <div><h3>Connectez-vous pour commencer</h3><p>Créez un compte ou connectez-vous pour vous inscrire à cette formation.</p></div>
                  <Link className="btn btn-primary" to="/login">Se connecter <Icon name="arrow" size={15} /></Link>
                </div>
              ) : lessonsState === 'loading' || lessonsState === 'idle' ? (
                <div className="course-loading"><i className="spinner" />Préparation du programme…</div>
              ) : lessonsState === 'locked' ? (
                <div className="course-access-panel">
                  <div className="course-access-icon"><Icon name="book" size={23} /></div>
                  <div><h3>Inscrivez-vous pour accéder aux leçons</h3><p>Le contenu pédagogique est réservé aux apprenants inscrits à cette formation.</p></div>
                  {user?.role === 'learner' && (
                    <button className="btn btn-primary" type="button" disabled={enrolling} onClick={enroll}>
                      {enrolling ? 'Inscription…' : 'M’inscrire à la formation'} <Icon name="arrow" size={15} />
                    </button>
                  )}
                </div>
              ) : lessonsState === 'error' ? (
                <div className="course-access-panel is-error" role="alert">
                  <div><h3>Le programme n’a pas pu être chargé</h3><p>{lessonsError}</p></div>
                  <button className="btn btn-outline" type="button" onClick={() => setRefresh((value) => value + 1)}>Réessayer</button>
                </div>
              ) : (
                <>
                  {lessons.length ? (
                    <div className="course-learning-layout">
                      <nav className="lesson-outline" aria-label="Programme des leçons">
                        <div className="lesson-outline-heading">
                          <strong>Programme du cours</strong>
                          <span>{completedLessons}/{lessons.length} terminées</span>
                        </div>
                        <div
                          className="lesson-progress-track"
                          role="progressbar"
                          aria-label="Progression du cours"
                          aria-valuenow={progressPercent}
                          aria-valuemin="0"
                          aria-valuemax="100"
                        >
                          <span style={{ width: `${progressPercent}%` }} />
                        </div>
                        <label className="lesson-search">
                          <Icon name="search" size={16} />
                          <input
                            type="search"
                            value={outlineSearch}
                            onChange={(event) => setOutlineSearch(event.target.value)}
                            placeholder="Rechercher une leçon"
                            aria-label="Rechercher une leçon"
                          />
                        </label>
                        {moduleGroups.length ? moduleGroups.map(({ title, rows }) => (
                          <section className="lesson-module" key={title}>
                            <h4>{title}</h4>
                            {rows.map(({ lesson, index }) => (
                              <button
                                className={[
                                  'lesson-outline-item',
                                  selectedLesson?.id === lesson.id ? 'is-active' : '',
                                  lesson.is_locked ? 'is-locked' : '',
                                  lesson.is_completed ? 'is-completed' : '',
                                ].filter(Boolean).join(' ')}
                                key={lesson.id}
                                type="button"
                                disabled={lesson.is_locked}
                                onClick={() => setSelectedId(lesson.id)}
                                aria-label={`${lesson.title}${lesson.is_locked ? ', verrouillée' : lesson.is_completed ? ', terminée' : ''}`}
                              >
                                <span className="lesson-outline-number">
                                  {lesson.is_locked ? <Icon name="lock" size={14} /> : lesson.is_completed ? '✓' : String(lesson.position || index + 1).padStart(2, '0')}
                                </span>
                                <span className="lesson-outline-copy"><strong>{lesson.title}</strong><small>{lesson.duration_minutes ? `${lesson.duration_minutes} min` : 'Leçon'}</small></span>
                                {canManageLessons && !lesson.is_published && <em>Brouillon</em>}
                              </button>
                            ))}
                          </section>
                        )) : (
                          <p className="lesson-search-empty">Aucune leçon ne correspond à cette recherche.</p>
                        )}
                      </nav>

                      {selectedLesson && (
                        <article className="lesson-reading-panel">
                          <div className="lesson-reading-topline">
                            <span>LEÇON {String(selectedLesson.position || 1).padStart(2, '0')}</span>
                            {canManageLessons && (
                              <div className="lesson-manage-actions">
                                <button type="button" onClick={() => openEditForm(selectedLesson)}>Modifier</button>
                                <button type="button" disabled={deletingId === selectedLesson.id} onClick={() => deleteLesson(selectedLesson)}>
                                  {deletingId === selectedLesson.id ? 'Suppression…' : 'Supprimer'}
                                </button>
                              </div>
                            )}
                          </div>
                          <h3>{selectedLesson.title}</h3>
                          {selectedLesson.description && <p className="lesson-reading-description">{selectedLesson.description}</p>}
                          {getYoutubeEmbed(selectedLesson.video_url) ? (
                            <div className="lesson-video-frame">
                              <iframe
                                src={getYoutubeEmbed(selectedLesson.video_url)}
                                title={`Vidéo : ${selectedLesson.title}`}
                                loading="lazy"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                referrerPolicy="strict-origin-when-cross-origin"
                                allowFullScreen
                              />
                            </div>
                          ) : selectedLesson.video_url ? (
                            <a className="lesson-video-link" href={selectedLesson.video_url} target="_blank" rel="noreferrer">
                              <Icon name="spark" size={17} /> Voir la ressource vidéo <Icon name="arrow" size={14} />
                            </a>
                          ) : null}
                          <div className="lesson-reading-content">{selectedLesson.content}</div>
                          {completionError && <p className="course-inline-error" role="alert">{completionError}</p>}
                          {!canManageLessons && !selectedLesson.is_completed && (
                            <button
                              className="lesson-next-button"
                              type="button"
                              disabled={completing}
                              onClick={completeLesson}
                            >
                              {completing ? 'Enregistrement…' : selectedIndex === lessons.length - 1 ? 'Terminer la formation' : 'Leçon terminée, continuer'}
                              <Icon name="arrow" size={16} />
                            </button>
                          )}
                          {selectedLesson.is_completed && (
                            <p className="lesson-completed-note" role="status">Leçon terminée. Vous pouvez la revoir quand vous le souhaitez.</p>
                          )}
                          {canManageLessons && selectedIndex >= 0 && selectedIndex < lessons.length - 1 && (
                            <button
                              className="lesson-next-button"
                              type="button"
                              onClick={() => setSelectedId(lessons[selectedIndex + 1].id)}
                            >
                              Leçon suivante <Icon name="arrow" size={16} />
                            </button>
                          )}
                        </article>
                      )}
                    </div>
                  ) : (
                    <div className="course-empty-program">
                      <span><Icon name="book" size={25} /></span>
                      <h3>Le programme arrive bientôt.</h3>
                      <p>Les leçons de cette formation seront ajoutées par le formateur.</p>
                    </div>
                  )}
                </>
              )}

              {canManageLessons && editorOpen && (
                <form className="lesson-editor" onSubmit={saveLesson}>
                  <div className="lesson-editor-heading">
                    <div><span className="section-eyebrow">ESPACE FORMATEUR</span><h3>{editingId ? 'Modifier la leçon' : 'Préparer une nouvelle leçon'}</h3></div>
                    <button type="button" className="lesson-editor-close" onClick={() => setEditorOpen(false)} aria-label="Fermer">×</button>
                  </div>
                  {formError && <div className="alert" role="alert">{formError}</div>}
                  <label className="field">Titre de la leçon
                    <input name="title" value={form.title} onChange={changeForm} minLength={3} maxLength={160} required placeholder="Ex. Découvrir les bases" />
                  </label>
                  <div className="lesson-editor-row">
                    <label className="field">Module
                      <input name="module_title" value={form.module_title} onChange={changeForm} maxLength={120} required placeholder="Ex. Module 1 — Fondamentaux" />
                    </label>
                    <label className="field">Ordre dans le parcours
                      <input type="number" name="position" value={form.position} onChange={changeForm} min="1" max="10000" placeholder="Automatique" />
                    </label>
                  </div>
                  <label className="field">Résumé <span className="field-optional">— facultatif</span>
                    <input name="description" value={form.description} onChange={changeForm} maxLength={500} placeholder="En quelques mots, ce que l’apprenant va découvrir" />
                  </label>
                  <label className="field">Contenu pédagogique
                    <textarea name="content" value={form.content} onChange={changeForm} minLength={1} maxLength={100000} rows={7} required placeholder="Expliquez la notion, ajoutez des exemples et les points à retenir…" />
                  </label>
                  <div className="lesson-editor-row">
                    <label className="field">Lien vidéo <span className="field-optional">— facultatif</span>
                      <input type="url" name="video_url" value={form.video_url} onChange={changeForm} placeholder="https://…" />
                    </label>
                    <label className="field">Durée (minutes) <span className="field-optional">— facultatif</span>
                      <input type="number" name="duration_minutes" value={form.duration_minutes} onChange={changeForm} min="1" max="1000" placeholder="15" />
                    </label>
                  </div>
                  <label className="lesson-publish-control">
                    <input type="checkbox" name="is_published" checked={form.is_published} onChange={changeForm} />
                    <span><strong>Publier cette leçon</strong><small>Si cette option est désactivée, la leçon reste visible uniquement par l’équipe pédagogique.</small></span>
                  </label>
                  <div className="lesson-editor-footer">
                    <button className="btn btn-outline" type="button" onClick={() => setEditorOpen(false)}>Annuler</button>
                    <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Enregistrement…' : editingId ? 'Enregistrer les changements' : 'Enregistrer la leçon'}</button>
                  </div>
                </form>
              )}

              {lessonActionError && <p className="course-inline-error" role="alert">{lessonActionError}</p>}
              {enrollmentError && <p className="course-inline-error" role="alert">{enrollmentError}</p>}
              {enrolled && <p className="course-inline-success" role="status">Votre inscription est confirmée. Le programme est maintenant accessible.</p>}
            </section>
          </>
        )}
      </main>
      <Footer />
    </>
  )
}
