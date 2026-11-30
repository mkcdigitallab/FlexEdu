import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { courseCategories } from '../data/courseCategories.js'
import { levels } from '../data/coursePresentation.js'
import { coursesApi, enrollmentsApi, lessonsApi } from '../services/api.js'
import { getCourseCover } from '../components/Card.jsx'
import { Footer } from '../components/Footer.jsx'
import { Header } from '../components/Header.jsx'
import { Icon } from '../components/Icon.jsx'

const blankLesson = {
  title: '',
  description: '',
  content: '',
  video_url: '',
  duration_minutes: '',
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
  const [courseState, setCourseState] = useState('loading')
  const [courseError, setCourseError] = useState('')
  const [lessons, setLessons] = useState([])
  const [lessonsState, setLessonsState] = useState('idle')
  const [lessonsError, setLessonsError] = useState('')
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

  const selectedLesson = useMemo(
    () => lessons.find((lesson) => lesson.id === selectedId) || lessons[0] || null,
    [lessons, selectedId],
  )
  const selectedIndex = lessons.findIndex((lesson) => lesson.id === selectedLesson?.id)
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
    setCourseState('loading')
    setCourseError('')
    coursesApi.get(id)
      .then((response) => {
        if (!active) return
        setCourse(response.data)
        setCourseState('ready')
      })
      .catch((error) => {
        if (!active) return
        setCourseError(error.message)
        setCourseState('error')
      })
    return () => { active = false }
  }, [id])

  useEffect(() => {
    if (!course?.id || !isAuthenticated) {
      setLessons([])
      setLessonsState('idle')
      return undefined
    }
    let active = true
    setLessonsState('loading')
    setLessonsError('')
    lessonsApi.list(course.id)
      .then((response) => {
        if (!active) return
        const rows = Array.isArray(response.data) ? response.data : []
        setLessons(rows)
        setSelectedId((current) =>
          rows.some((lesson) => lesson.id === current) ? current : rows[0]?.id || '',
        )
        setLessonsState('ready')
      })
      .catch((error) => {
        if (!active) return
        setLessons([])
        setLessonsState(error.status === 403 ? 'locked' : 'error')
        setLessonsError(error.message)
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
      title: lesson.title || '',
      description: lesson.description || '',
      content: lesson.content || '',
      video_url: lesson.video_url || '',
      duration_minutes: lesson.duration_minutes ?? '',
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
      title: form.title.trim(),
      description: form.description.trim() || null,
      content: form.content.trim(),
      video_url: form.video_url.trim() || null,
      duration_minutes: form.duration_minutes === '' ? null : Number(form.duration_minutes),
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
      setLessonsError(error.message)
    } finally {
      setDeletingId('')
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
                <img src={cover} alt="" />
                <span className="course-image-label">FLEXEDU · FORMATION</span>
              </div>
            </section>

            <section className="course-learning-section">
              <div className="course-learning-heading">
                <div>
                  <span className="section-eyebrow">VOTRE PARCOURS</span>
                  <h2>Le programme de la formation</h2>
                  <p>Suivez les leçons dans l’ordre et avancez à votre rythme.</p>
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
                        <div className="lesson-outline-heading"><strong>Contenu du cours</strong><span>{lessons.length} leçon(s)</span></div>
                        {lessons.map((lesson, index) => (
                          <button
                            className={selectedLesson?.id === lesson.id ? 'lesson-outline-item is-active' : 'lesson-outline-item'}
                            key={lesson.id}
                            type="button"
                            onClick={() => setSelectedId(lesson.id)}
                          >
                            <span className="lesson-outline-number">{String(lesson.position || index + 1).padStart(2, '0')}</span>
                            <span className="lesson-outline-copy"><strong>{lesson.title}</strong><small>{lesson.duration_minutes ? `${lesson.duration_minutes} min` : 'Leçon'}</small></span>
                            {canManageLessons && !lesson.is_published && <em>Brouillon</em>}
                          </button>
                        ))}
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
                          {selectedIndex >= 0 && selectedIndex < lessons.length - 1 && (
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
