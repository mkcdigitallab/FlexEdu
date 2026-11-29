import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { coursesApi, enrollmentsApi } from '../services/api.js'
import { Card } from '../components/Card.jsx'
import { Footer } from '../components/Footer.jsx'
import { Header } from '../components/Header.jsx'
import { Icon } from '../components/Icon.jsx'
import { courseCategories } from '../data/courseCategories.js'

export function Courses() {
  const [params, setParams] = useSearchParams()
  const { isAuthenticated, user } = useAuth()
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ page: 1, total_pages: 1, total: 0 })
  const [loadedKey, setLoadedKey] = useState('')
  const [error, setError] = useState('')
  const [enrollmentStates, setEnrollmentStates] = useState({})
  const search = params.get('search') || ''
  const level = params.get('level') || ''
  const category = params.get('category') || ''
  const page = Number(params.get('page') || 1)
  const requestKey = JSON.stringify({ page, search, level, category })
  const loading = loadedKey !== requestKey

  async function enroll(courseId) {
    setEnrollmentStates((current) => ({
      ...current,
      [courseId]: { loading: true, message: '' },
    }))

    try {
      await enrollmentsApi.enroll(courseId)
      setEnrollmentStates((current) => ({
        ...current,
        [courseId]: { loading: false, success: true, message: '' },
      }))
    } catch (requestError) {
      setEnrollmentStates((current) => ({
        ...current,
        [courseId]: {
          loading: false,
          success: false,
          message: requestError.message,
        },
      }))
    }
  }

  useEffect(() => {
    let live = true
    coursesApi
      .list({ page, per_page: 9, search, level, category })
      .then((response) => {
        if (!live) return
        const data = response.data?.items || response.data?.courses || response.data || []
        setRows(Array.isArray(data) ? data : [])
        setMeta(
          response.meta || {
            page: 1,
            total_pages: 1,
            total: Array.isArray(data) ? data.length : 0,
          },
        )
        setError('')
      })
      .catch((requestError) => {
        if (live) setError(requestError.message)
      })
      .finally(() => {
        if (live) setLoadedKey(requestKey)
      })

    return () => {
      live = false
    }
  }, [page, search, level, category, requestKey])

  function go(nextPage) {
    setParams({
      ...(search ? { search } : {}),
      ...(level ? { level } : {}),
      ...(category ? { category } : {}),
      page: String(nextPage),
    })
  }

  function updateFilters(
    nextSearch = search,
    nextLevel = level,
    nextCategory = category,
  ) {
    setParams({
      ...(nextSearch ? { search: nextSearch } : {}),
      ...(nextLevel ? { level: nextLevel } : {}),
      ...(nextCategory ? { category: nextCategory } : {}),
      page: '1',
    })
  }

  return (
    <>
      <Header />
      <main className="inner">
        <div className="page-heading">
          <span className="kicker">LA BIBLIOTHÈQUE FLEXEDU</span>
          <h1>
            Des idées à explorer.
            <br />
            <em>Des compétences à bâtir.</em>
          </h1>
          <p>Choisissez un sujet qui vous inspire. Le reste se construit en avançant.</p>
        </div>
        <div className="toolbar">
          <label>
            <Icon name="search" />
            <input
              value={search}
              onChange={(event) => updateFilters(event.target.value, level)}
              placeholder="Rechercher un cours…"
              aria-label="Rechercher un cours"
            />
          </label>
          <select
            aria-label="Filtrer par niveau"
            value={level}
            onChange={(event) => {
              updateFilters(search, event.target.value)
            }}
          >
            <option value="">Tous les niveaux</option>
            <option value="beginner">Débutant</option>
            <option value="intermediate">Intermédiaire</option>
            <option value="advanced">Avancé</option>
          </select>
          <select
            aria-label="Filtrer par catégorie"
            value={category}
            onChange={(event) => {
              updateFilters(search, level, event.target.value)
            }}
          >
            <option value="">Toutes les catégories</option>
            {courseCategories.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        {loading ? (
          <div className="state">
            <i className="spinner" />
            Chargement des cours…
          </div>
        ) : error ? (
          <div className="alert">
            <b>Impossible de charger les cours.</b>
            <p>{error}</p>
            <button onClick={() => go(page)}>Réessayer</button>
          </div>
        ) : rows.length ? (
          <div className="course-grid">
            {rows.map((course, index) => {
              const enrollment = enrollmentStates[course.id]
              const detailsLink = (
                <Link
                  className="btn btn-outline card-detail-button"
                  to={`/courses/${encodeURIComponent(course.id)}`}
                  aria-label={`Voir le détail de ${course.title}`}
                >
                  Voir le détail <Icon name="arrow" size={15} />
                </Link>
              )
              let action = detailsLink

              if (!isAuthenticated) {
                action = (
                  <>
                    {detailsLink}
                    <Link className="card-action-link" to="/login">
                      Connectez-vous pour vous inscrire
                    </Link>
                  </>
                )
              } else if (user?.role === 'learner') {
                action = enrollment?.success ? (
                  <>
                    {detailsLink}
                    <Link className="card-action-link" to="/my-courses">
                      Inscription confirmée · Voir mes formations
                    </Link>
                  </>
                ) : (
                  <>
                    {detailsLink}
                    <button
                      className="btn btn-primary card-enroll-button"
                      type="button"
                      disabled={enrollment?.loading}
                      onClick={() => enroll(course.id)}
                    >
                      {enrollment?.loading ? 'Inscription…' : 'Suivre ce cours'}
                      <Icon name="arrow" size={15} />
                    </button>
                    {enrollment?.message && (
                      <small className="card-action-error" role="alert">
                        {enrollment.message}
                      </small>
                    )}
                  </>
                )
              }

              return (
                <Card
                  key={course.id}
                  course={course}
                  index={index}
                  action={action}
                />
              )
            })}
          </div>
        ) : (
          <div className="empty">
            <span>✳</span>
            <h3>Aucun cours trouvé</h3>
            <p>Essayez un autre mot-clé ou modifiez vos filtres.</p>
            <button type="button" onClick={() => updateFilters('', '', '')}>
              Effacer les filtres
            </button>
          </div>
        )}
        <div className="pagination">
          <span>{meta.total || rows.length} parcours disponibles</span>
          <div>
            <button disabled={page <= 1} onClick={() => go(page - 1)}>
              ←
            </button>
            <b>
              {page} / {meta.total_pages || 1}
            </b>
            <button disabled={page >= (meta.total_pages || 1)} onClick={() => go(page + 1)}>
              →
            </button>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
