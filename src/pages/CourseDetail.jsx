import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { courseCategories } from '../data/courseCategories.js'
import { levels } from '../data/coursePresentation.js'
import { coursesApi, enrollmentsApi, lessonsApi } from '../services/api.js'
import { Footer } from '../components/Footer.jsx'
import { Header } from '../components/Header.jsx'
import { Icon } from '../components/Icon.jsx'

const emptyLessonForm = {
  title: '',
  description: '',
  content: '',
  video_url: '',
  duration_minutes: '',
  is_published: true,
}

export function CourseDetail() {
  const { id } = useParams()
  const { isAuthenticated, user } = useAuth()
  const [course, setCourse] = useState(null)
  const [loadedKey, setLoadedKey] = useState('')
  const [requestError, setRequestError] = useState({ key: '', message: '' })
  const [reloadKey, setReloadKey] = useState(0)
  const [lessons, setLessons] = useState([])
  const [lessonsStatus, setLessonsStatus] = useState('idle')
  const [lessonsError, setLessonsError] = useState('')
  const [lessonsReloadKey, setLessonsReloadKey] = useState(0)
  const [selectedLessonId, setSelectedLessonId] = useState('')
  const [lessonForm, setLessonForm] = useState(emptyLessonForm)
  const [lessonFormError, setLessonFormError] = useState('')
  const [creatingLesson, setCreatingLesson] = useState(false)
  const [enrollment, setEnrollment] = useState({
    courseId: '',
    loading: false,
    success: false,
    error: '',
  })

  const requestKey = `${id}:${reloadKey}`
  const loading = loadedKey !== requestKey
  const error = requestError.key === requestKey ? requestError.message : ''
  const currentEnrollment =
    enrollment.courseId === course?.id
      ? enrollment
      : { loading: false, success: false, error: '' }
  const canManageLessons = ['teacher', 'admin'].includes(user?.role)
  const selectedLesson = useMemo(
    () => lessons.find((lesson) => lesson.id === selectedLessonId) || lessons[0] || null,
    [lessons, selectedLessonId],
  )

  useEffect(() => {
    let active = true
    setCourse(null)
    setLoadedKey('')

    coursesApi
      .get(id)
      .then((response) => {
        if (!response.data) {
          throw new Error('Les informations de cette formation sont indisponibles.')
        }
        if (active) setCourse(response.data)
      })
      .catch((requestError) => {
        if (active) setRequestError({ key: requestKey, message: requestError.message })
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey)
      })

    return () => {
      active = false
    }
  }, [id, requestKey])

  useEffect(() => {
    if (!course?.id || !isAuthenticated) {
      setLessons([])
      setLessonsStatus('idle')
      return undefined
    }

    let active = true
    setLessonsStatus('loading')
    setLessonsError('')

    lessonsApi
      .list(course.id)
      .then((response) => {
        if (!active) return
        const rows = Array.isArray(response.data) ? response.data : []
        setLessons(rows)
        setSelectedLessonId((current) =>
          rows.some((lesson) => lesson.id === current) ? current : rows[0]?.id || '',
        )
        setLessonsStatus('ready')
      })
      .catch((requestError) => {
        if (!active) return
        setLessons([])
        if (requestError.status === 403) {
          setLessonsStatus('locked')
        } else {
          setLessonsStatus('error')
          setLessonsError(requestError.message)
        }
      })

    return () => {
      active = false
    }
  }, [course?.id, isAuthenticated, user?.role, lessonsReloadKey])

  async function enroll() {
    setEnrollment({
      courseId: course.id,
      loading: true,
      success: false,
      error: '',
    })
    try {
      await enrollmentsApi.enroll(course.id)
      setEnrollment({
        courseId: course.id,
        loading: false,
        success: true,
        error: '',
      })
      setLessonsReloadKey((key) => key + 1)
    } catch (requestError) {
      setEnrollment({
        courseId: course.id,
        loading: false,
        success: false,
        error: requestError.message,
      })
    }
  }

  function updateLessonForm(event) {
    const { name, value, checked, type } = event.target
    setLessonForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  async function createLesson(event) {
    event.preventDefault()
    if (!course?.id) return

    setCreatingLesson(true)
    setLessonFormError('')
    try {
      const payload = {
        title: lessonForm.title.trim(),
        description: lessonForm.description.trim() || null,
        content: lessonForm.content.trim(),
        video_url: lessonForm.video_url.trim() || null,
        duration_minutes: lessonForm.duration_minutes
          ? Number(lessonForm.duration_minutes)
          : null,
        is_published: lessonForm.is_published,
      }
      const response = await lessonsApi.create(course.id, payload)
      setLessonForm(emptyLessonForm)
      setLessonsReloadKey((key) => key + 1)
      if (response.data?.id) setSelectedLessonId(response.data.id)
    } catch (requestError) {
      setLessonFormError(requestError.message)
    } finally {
      setCreatingLesson(false)
    }
  }

  const category =
    courseCategories.find(({ value }) => value === course?.category)?.label ||
    course?.category ||
    'Formation'
  const level = levels[course?.level] || course?.level || 'Tous niveaux'
  const teacherName =
    course?.teacher?.name || course?.teacher_name || 'Équipe FlexEdu'

  return (
    <>
      <Header />
      <main className="inner course-detail-page">
        <Link className="back course-detail-back" to="/courses">
          <Icon name="arrow" size={15} />
          Retour au catalogue
        </Link>

        {loading ? (
          <div className="state">
            <i className="spinner" />
            Chargement du détail de la formation…
          </div>
        ) : error ? (
          <div className="course-detail-error" role="alert">
            <h1>Impossible d’afficher cette formation.</h1>
            <p>{error}</p>
            <div>
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                Réessayer
              </button>
              <Link className="btn btn-outline" to="/courses">
                Retour au catalogue
              </Link>
            </div>
          </div>
        ) : (
          course && (
            <>
              <header className="course-detail-heading">
                <span className="kicker">{category} · Formation publiée</span>
                <h1>{course.title}</h1>
                <p className="lead">
                  {course.description ||
                    'Découvrez le programme et les informations de cette formation.'}
                </p>
                <div className="course-detail-facts">
                  <span>
                    <Icon name="book" size={17} />
                    {level}
                  </span>
                  <span>
                    <Icon name="spark" size={17} />
                    {category}
                  </span>
                  <span>
                    <span className="teacher-avatar" aria-hidden="true">
                      {teacherName.slice(0, 1).toUpperCase()}
                    </span>
                    {teacherName}
                  </span>
                </div>
              </header>

              <div className="detail-grid course-detail-grid">
                <section className="course-detail-content">
                  <div className="course-detail-visual" aria-hidden="true">
                    <span className="course-detail-visual-mark">
                      <Icon name="book" size={48} />
                    </span>
                    <span>APPRENDRE · PRATIQUER · PROGRESSER</span>
                  </div>
                  <h2>À propos de cette formation</h2>
                  <p>
                    {course.description ||
                      'Le formateur ajoutera bientôt plus d’informations sur cette formation.'}
                  </p>
                </section>

                <aside className="enroll-box course-detail-box">
                  <div>
                    <span className="course-detail-label">{category}</span>
                    <h3>Prêt à commencer ?</h3>
                    <p>
                      Retrouvez les leçons du parcours et avancez à votre rythme
                      avec {teacherName}.
                    </p>
                    {isAuthenticated && user?.role === 'learner' ? (
                      currentEnrollment.success ? (
                        <Link className="btn btn-primary" to="/my-courses">
                          Voir mes formations
                          <Icon name="arrow" size={15} />
                        </Link>
                      ) : (
                        <button
                          className="btn btn-primary course-detail-enroll-button"
                          type="button"
                          disabled={currentEnrollment.loading}
                          onClick={enroll}
                        >
                          {currentEnrollment.loading
                            ? 'Inscription…'
                            : 'Suivre cette formation'}
                          <Icon name="arrow" size={15} />
                        </button>
                      )
                    ) : !isAuthenticated ? (
                      <Link className="btn btn-primary" to="/login">
                        Se connecter pour s’inscrire
                        <Icon name="arrow" size={15} />
                      </Link>
                    ) : (
                      <Link
                        className="btn btn-outline"
                        to={user?.role === 'teacher' ? '/teacher' : '/courses'}
                      >
                        Retour à mon espace
                      </Link>
                    )}
                    {currentEnrollment.error && (
                      <p className="course-detail-enroll-error" role="alert">
                        {currentEnrollment.error}
                      </p>
                    )}
                    {currentEnrollment.success && (
                      <p className="course-detail-enroll-success" role="status">
                        Inscription confirmée. Les leçons sont maintenant accessibles.
                      </p>
                    )}
                    <small>
                      Niveau : {level}
                      <br />
                      Formateur : {teacherName}
                    </small>
                  </div>
                </aside>
              </div>

              <section className="course-lessons" aria-labelledby="course-lessons-title">
                <div className="course-lessons-heading">
                  <div>
                    <span className="kicker">LE PROGRAMME</span>
                    <h2 id="course-lessons-title">Les leçons de la formation</h2>
                    <p>
                      Un parcours organisé étape par étape pour apprendre et mettre
                      en pratique.
                    </p>
                  </div>
                  <span className="course-lessons-count">
                    {lessonsStatus === 'ready' ? lessons.length : '—'} leçon
                    {lessons.length > 1 ? 's' : ''}
                  </span>
                </div>

                {!isAuthenticated ? (
                  <div className="course-lessons-message">
                    <span className="course-lessons-message-icon">
                      <Icon name="book" size={22} />
                    </span>
                    <div>
                      <h3>Connectez-vous pour accéder au programme</h3>
                      <p>Les leçons sont réservées aux membres inscrits à cette formation.</p>
                    </div>
                    <Link className="btn btn-primary" to="/login">
                      Se connecter
                    </Link>
                  </div>
                ) : lessonsStatus === 'loading' || lessonsStatus === 'idle' ? (
                  <div className="course-lessons-loading">
                    <i className="spinner" />
                    Chargement des leçons…
                  </div>
                ) : lessonsStatus === 'locked' ? (
                  <div className="course-lessons-message">
                    <span className="course-lessons-message-icon">
                      <Icon name="book" size={22} />
                    </span>
                    <div>
                      <h3>Le programme est réservé aux apprenants inscrits</h3>
                      <p>Inscrivez-vous à cette formation pour déverrouiller ses leçons.</p>
                    </div>
                    {user?.role === 'learner' && (
                      <button
                        className="btn btn-primary"
                        type="button"
                        disabled={currentEnrollment.loading}
                        onClick={enroll}
                      >
                        {currentEnrollment.loading ? 'Inscription…' : 'Débloquer les leçons'}
                      </button>
                    )}
                  </div>
                ) : lessonsStatus === 'error' ? (
                  <div className="course-lessons-message is-error" role="alert">
                    <div>
                      <h3>Les leçons n’ont pas pu être chargées</h3>
                      <p>{lessonsError}</p>
                    </div>
                    <button
                      className="btn btn-outline"
                      type="button"
                      onClick={() => setLessonsReloadKey((key) => key + 1)}
                    >
                      Réessayer
                    </button>
                  </div>
                ) : (
                  <>
                    {lessons.length ? (
                      <div className="course-lessons-layout">
                        <div className="course-lessons-list" aria-label="Liste des leçons">
                          {lessons.map((lesson, index) => (
                            <button
                              className={selectedLesson?.id === lesson.id
                                ? 'course-lesson-item is-active'
                                : 'course-lesson-item'}
                              type="button"
                              key={lesson.id}
                              onClick={() => setSelectedLessonId(lesson.id)}
                            >
                              <span className="course-lesson-number">
                                {String(lesson.position || index + 1).padStart(2, '0')}
                              </span>
                              <span className="course-lesson-item-copy">
                                <strong>{lesson.title}</strong>
                                <small>
                                  {lesson.duration_minutes
                                    ? `${lesson.duration_minutes} min`
                                    : 'À votre rythme'}
                                  {canManageLessons && !lesson.is_published
                                    ? ' · Brouillon'
                                    : ''}
                                </small>
                              </span>
                              <Icon name="arrow" size={16} />
                            </button>
                          ))}
                        </div>

                        {selectedLesson && (
                          <article className="course-lesson-viewer">
                            <div className="course-lesson-viewer-top">
                              <span>LEÇON {String(selectedLesson.position).padStart(2, '0')}</span>
                              {canManageLessons && (
                                <span className={selectedLesson.is_published
                                  ? 'lesson-publication is-published'
                                  : 'lesson-publication'}
                                >
                                  {selectedLesson.is_published ? 'Publiée' : 'Brouillon'}
                                </span>
                              )}
                            </div>
                            <h3>{selectedLesson.title}</h3>
                            {selectedLesson.description && (
                              <p className="course-lesson-description">
                                {selectedLesson.description}
                              </p>
                            )}
                            {selectedLesson.video_url && (
                              <a
                                className="course-lesson-video"
                                href={selectedLesson.video_url}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <Icon name="spark" size={17} />
                                Ouvrir la vidéo de la leçon
                                <Icon name="arrow" size={14} />
                              </a>
                            )}
                            <div className="course-lesson-content">
                              {selectedLesson.content}
                            </div>
                          </article>
                        )}
                      </div>
                    ) : (
                      <div className="course-lessons-empty">
                        <span><Icon name="book" size={25} /></span>
                        <h3>Aucune leçon publiée pour le moment</h3>
                        <p>Le contenu pédagogique sera ajouté par le formateur.</p>
                      </div>
                    )}

                    {canManageLessons && (
                      <form className="lesson-create-form" onSubmit={createLesson}>
                        <div className="lesson-create-heading">
                          <div>
                            <span className="kicker">ESPACE FORMATEUR</span>
                            <h3>Ajouter une leçon</h3>
                          </div>
                          <span>Nouvelle étape du parcours</span>
                        </div>
                        {lessonFormError && (
                          <p className="lesson-form-error" role="alert">{lessonFormError}</p>
                        )}
                        <label>
                          Titre de la leçon
                          <input
                            name="title"
                            value={lessonForm.title}
                            onChange={updateLessonForm}
                            minLength={3}
                            maxLength={160}
                            required
                            placeholder="Ex. Comprendre les bases"
                          />
                        </label>
                        <label>
                          Courte description <span>(facultatif)</span>
                          <input
                            name="description"
                            value={lessonForm.description}
                            onChange={updateLessonForm}
                            maxLength={500}
                            placeholder="Ce que l'apprenant va découvrir"
                          />
                        </label>
                        <label>
                          Contenu de la leçon
                          <textarea
                            name="content"
                            value={lessonForm.content}
                            onChange={updateLessonForm}
                            minLength={1}
                            maxLength={100000}
                            rows={6}
                            required
                            placeholder="Rédigez le contenu pédagogique de cette leçon…"
                          />
                        </label>
                        <div className="lesson-form-row">
                          <label>
                            Lien vidéo <span>(facultatif)</span>
                            <input
                              name="video_url"
                              type="url"
                              value={lessonForm.video_url}
                              onChange={updateLessonForm}
                              placeholder="https://…"
                            />
                          </label>
                          <label>
                            Durée en minutes <span>(facultatif)</span>
                            <input
                              name="duration_minutes"
                              type="number"
                              min="1"
                              max="1000"
                              value={lessonForm.duration_minutes}
                              onChange={updateLessonForm}
                              placeholder="Ex. 15"
                            />
                          </label>
                        </div>
                        <label className="lesson-publish-toggle">
                          <input
                            name="is_published"
                            type="checkbox"
                            checked={lessonForm.is_published}
                            onChange={updateLessonForm}
                          />
                          Publier cette leçon dès sa création
                        </label>
                        <button className="btn btn-primary" type="submit" disabled={creatingLesson}>
                          {creatingLesson ? 'Enregistrement…' : 'Ajouter la leçon'}
                          <Icon name="arrow" size={15} />
                        </button>
                      </form>
                    )}
                  </>
                )}
              </section>
            </>
          )
        )}
      </main>
      <Footer />
    </>
  )
}
