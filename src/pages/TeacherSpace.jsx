import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { courseCategories } from '../data/courseCategories.js'
import { coursesApi } from '../services/api.js'
import { Btn } from '../components/Btn.jsx'
import { getCourseCover } from '../components/Card.jsx'
import { Footer } from '../components/Footer.jsx'
import { Header } from '../components/Header.jsx'
import { Icon } from '../components/Icon.jsx'

const courseStatuses = [
  { value: 'draft', label: 'Brouillon' },
  { value: 'published', label: 'Publié' },
  { value: 'archived', label: 'Archivé' },
]

const statusLabels = Object.fromEntries(
  courseStatuses.map(({ value, label }) => [value, label]),
)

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
  const page = Number(params.get('page') || 1)
  const status = params.get('status') || ''
  const userName = user?.name || 'formateur'
  const requestKey = JSON.stringify({ page, status, reloadKey })
  const loading = loadedKey !== requestKey
  const error = requestError.key === requestKey ? requestError.message : ''

  useEffect(() => {
    let live = true

    coursesApi
      .mine({ page, per_page: 20, status })
      .then((response) => {
        if (!live) return
        const data = Array.isArray(response.data) ? response.data : []
        setCourses(data)
        setMeta(
          response.meta || {
            page,
            total_pages: 1,
            total: data.length,
          },
        )
      })
      .catch((requestError) => {
        if (live) {
          setRequestError({ key: requestKey, message: requestError.message })
        }
      })
      .finally(() => {
        if (live) setLoadedKey(requestKey)
      })

    return () => {
      live = false
    }
  }, [page, status, reloadKey, requestKey])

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
        setCourses((current) =>
          current.map((course) =>
            course.id === courseId ? { ...course, status: 'published' } : course,
          ),
        )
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
      <main className="workspace">
        <aside className="side side-teacher">
          <small>ESPACE FORMATEUR</small>
          <NavLink to="/teacher">
            <Icon name="book" size={18} />
            Mes formations
          </NavLink>
          <NavLink to="/create-course">
            <Icon name="spark" size={18} />
            Créer une formation
          </NavLink>
          <NavLink to="/live">
            <Icon name="spark" size={18} />
            Programmer une session
          </NavLink>
          <div className="profile">
            <b>{userName.slice(0, 1).toUpperCase()}</b>
            <span>
              {userName}
              <small>Formateur</small>
            </span>
          </div>
        </aside>

        <section className="work-main">
          <div className="work-heading">
            <div>
              <span className="kicker">VOTRE ESPACE FORMATEUR</span>
              <h1>Bonjour {userName}.</h1>
              <p>Créez vos contenus, organisez vos leçons et accompagnez vos apprenants.</p>
            </div>
            <div className="work-heading-actions">
              <Btn to="/live" kind="outline">Planifier un live</Btn>
              <Btn to="/create-course">
                Créer une formation <Icon name="arrow" size={16} />
              </Btn>
            </div>
          </div>

          {location.state?.notice && (
            <div className="workspace-notice" role="status">
              {location.state.notice}
            </div>
          )}

          <div className="stats stats-summary">
            <div className="stat-card">
              <small>VOS FORMATIONS</small>
              <strong>{meta.total}</strong>
              <span>
                {status
                  ? `État : ${statusLabels[status] || status}`
                  : 'Tous les statuts'}
              </span>
            </div>
          </div>

          <div className="list-heading teacher-list-heading">
            <h2>Votre catalogue</h2>
            <label className="dashboard-filter">
              <span>Filtrer par statut</span>
              <select
                value={status}
                onChange={(event) => updateFilters(event.target.value)}
              >
                <option value="">Tous les statuts</option>
                {courseStatuses.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {actionError && (
            <div className="alert" role="alert">
              {actionError}
            </div>
          )}

          {loading ? (
            <div className="state">
              <i className="spinner" />
              Chargement de vos formations…
            </div>
          ) : error ? (
            <div className="alert" role="alert">
              <b>Impossible de charger vos formations.</b>
              <p>{error}</p>
              <button type="button" onClick={() => setReloadKey((key) => key + 1)}>
                Réessayer
              </button>
            </div>
          ) : courses.length ? (
            <div className="work-list teacher-course-list">
              {courses.map((course) => {
                const category =
                  courseCategories.find(
                    ({ value }) => value === course.category,
                  )?.label || course.category

                return (
                  <article className="teacher-course-row" key={course.id}>
                    <div className="teacher-course-cover">
                      <img src={getCourseCover(course)} alt="" loading="lazy" />
                    </div>
                    <div className="teacher-course-copy">
                      <h3>{course.title}</h3>
                      <p>
                        {category} · {levelLabels[course.level] || course.level}
                        {course.description ? ` · ${course.description}` : ''}
                      </p>
                    </div>
                    <span className={`status status-${course.status}`}>
                      {statusLabels[course.status] || course.status}
                    </span>
                    {course.status === 'draft' ? (
                      <button
                        className="teacher-publish-button"
                        type="button"
                        disabled={publishingId === course.id}
                        onClick={() => publishCourse(course.id)}
                      >
                        {publishingId === course.id
                          ? 'Publication en cours…'
                          : 'Publier cette formation'}
                      </button>
                    ) : (
                      course.status === 'published' && (
                        <Link
                          className="teacher-live-link"
                          to={`/live?course=${encodeURIComponent(course.id)}`}
                        >
                          Planifier un live
                        </Link>
                      )
                    )}
                    <Link
                      className="teacher-lessons-link"
                      to={`/courses/${encodeURIComponent(course.id)}`}
                    >
                      Organiser le programme <Icon name="arrow" size={14} />
                    </Link>
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="empty workspace-empty">
              <span>✳</span>
              <h3>
                {status
                  ? `Aucune formation à l’état « ${statusLabels[status] || status} »`
                  : 'Aucune formation pour le moment'}
              </h3>
              <p>
                {status
                  ? 'Changez le filtre pour consulter les autres formations.'
                  : 'Créez votre première formation, puis ajoutez les leçons qui guideront vos apprenants.'}
              </p>
              {status ? (
                <button
                  className="btn btn-outline"
                  type="button"
                  onClick={() => updateFilters('', 1)}
                >
                  Afficher toutes les formations
                </button>
              ) : (
                <Link className="btn btn-primary" to="/create-course">
                  Créer une formation <Icon name="arrow" size={16} />
                </Link>
              )}
            </div>
          )}

          {!loading && !error && meta.total_pages > 1 && (
            <div className="pagination">
              <span>Page {page} sur {meta.total_pages}</span>
              <div>
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => updateFilters(status, page - 1)}
                  aria-label="Page précédente"
                >
                  ←
                </button>
                <b>{page} / {meta.total_pages}</b>
                <button
                  type="button"
                  disabled={page >= meta.total_pages}
                  onClick={() => updateFilters(status, page + 1)}
                  aria-label="Page suivante"
                >
                  →
                </button>
              </div>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  )
}
