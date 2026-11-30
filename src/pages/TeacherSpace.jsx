import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { courseCategories } from '../data/courseCategories.js'
import { coursesApi } from '../services/api.js'
import { getCourseCover } from '../components/Card.jsx'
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
              <Icon name="grid" size={17} /> Vue d’ensemble
            </NavLink>
            <a className="active" href="#formations">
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

          <section className="teacher-overview-strip" aria-label="Résumé des formations">
            <div className="teacher-overview-icon"><Icon name="book" size={20} /></div>
            <div className="teacher-overview-copy">
              <strong>{loading ? '—' : meta.total}</strong>
              <span>{status ? `Formation(s) ${statusLabels[status]?.toLowerCase() || status}` : 'Formation(s) dans votre espace'}</span>
            </div>
            <div className="teacher-overview-divider" />
            <p>Gérez vos contenus, suivez leur état et préparez les prochaines séances.</p>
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
                        <img src={getCourseCover(course)} alt="" loading="lazy" />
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
      <Footer />
    </>
  )
}
