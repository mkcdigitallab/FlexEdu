import { useEffect, useState } from 'react'
import { Link, NavLink, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { enrollmentsApi } from '../services/api.js'
import { Card } from '../components/Card.jsx'
import { Footer } from '../components/Footer.jsx'
import { Header } from '../components/Header.jsx'
import { Icon } from '../components/Icon.jsx'

const enrollmentStatuses = [
  { value: 'active', label: 'En cours' },
  { value: 'completed', label: 'Terminées' },
  { value: 'cancelled', label: 'Annulées' },
]

const statusLabels = Object.fromEntries(
  enrollmentStatuses.map(({ value, label }) => [value, label]),
)

export function LearnerSpace() {
  const [params, setParams] = useSearchParams()
  const { user } = useAuth()
  const [enrollments, setEnrollments] = useState([])
  const [meta, setMeta] = useState({ page: 1, total_pages: 1, total: 0 })
  const [loadedKey, setLoadedKey] = useState('')
  const [requestError, setRequestError] = useState({ key: '', message: '' })
  const [reloadKey, setReloadKey] = useState(0)
  const page = Number(params.get('page') || 1)
  const status = params.get('status') || ''
  const userName = user?.name || 'apprenant'
  const requestKey = JSON.stringify({ page, status, reloadKey })
  const loading = loadedKey !== requestKey
  const error = requestError.key === requestKey ? requestError.message : ''

  useEffect(() => {
    let live = true

    enrollmentsApi
      .mine({ page, per_page: 9, status })
      .then((response) => {
        if (!live) return
        const data = Array.isArray(response.data) ? response.data : []
        setEnrollments(data)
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

  return (
    <>
      <Header />
      <main className="workspace workspace-learner">
        <aside className="side side-learner">
          <small>MON ESPACE</small>
          <NavLink to="/my-courses">
            <Icon name="book" size={18} />
            Mes formations
          </NavLink>
          <NavLink to="/courses">
            <Icon name="search" size={18} />
            Explorer le catalogue
          </NavLink>
          <NavLink to="/live">
            <Icon name="spark" size={18} />
            Lives et replays
          </NavLink>
          <div className="profile">
            <b>{userName.slice(0, 1).toUpperCase()}</b>
            <span>
              {userName}
              <small>Apprenant</small>
            </span>
          </div>
        </aside>

        <section className="work-main">
          <div className="work-heading">
            <div>
              <span className="kicker">VOTRE ESPACE D’APPRENTISSAGE</span>
              <h1>Bonjour {userName}.</h1>
              <p>
                Retrouvez vos formations et accédez rapidement à vos séances en direct.
              </p>
            </div>
            <div className="work-heading-actions">
              <Link className="btn btn-outline" to="/live">
                Voir les lives
              </Link>
              <Link className="btn btn-primary" to="/courses">
                Explorer le catalogue <Icon name="arrow" size={16} />
              </Link>
            </div>
          </div>

          <div className="learner-list-heading">
            <div>
              <h2>Mes inscriptions</h2>
              <span>
                {meta.total} inscription{meta.total === 1 ? '' : 's'}
                {status ? ` · ${statusLabels[status] || status}` : ' au total'}
              </span>
            </div>
            <label className="dashboard-filter">
              <span>Filtrer par statut</span>
              <select
                value={status}
                onChange={(event) => updateFilters(event.target.value)}
              >
                <option value="">Tous les statuts</option>
                {enrollmentStatuses.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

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
          ) : enrollments.length ? (
            <div className="course-grid learner-course-grid">
              {enrollments.map((enrollment, index) => {
                if (!enrollment.course) {
                  return (
                    <div className="alert" role="alert" key={enrollment.id}>
                      Cette inscription ne contient plus les détails de sa
                      formation.
                    </div>
                  )
                }

                return (
                  <Card
                    key={enrollment.id}
                    course={enrollment.course}
                    index={index}
                    action={
                      <div className="learner-course-actions">
                        <span className="enrollment-status">
                          Statut de l’inscription :{' '}
                          <b className={`status status-${enrollment.status}`}>
                            {statusLabels[enrollment.status] || enrollment.status}
                          </b>
                        </span>
                        {enrollment.status === 'active' && (
                          <Link
                            className="btn btn-primary learner-lessons-link"
                            to={`/courses/${encodeURIComponent(enrollment.course.id)}`}
                          >
                            Accéder aux leçons <Icon name="arrow" size={15} />
                          </Link>
                        )}
                      </div>
                    }
                  />
                )
              })}
            </div>
          ) : (
            <div className="empty workspace-empty">
              <span>✳</span>
              <h3>
                {status
                  ? 'Aucune inscription ne correspond à ce filtre'
                  : 'Aucune formation pour le moment'}
              </h3>
              <p>
                {status
                  ? 'Essayez un autre statut ou affichez toutes vos inscriptions.'
                  : 'Explorez le catalogue et inscrivez-vous à une formation pour la retrouver ici.'}
              </p>
              {status ? (
                <button
                  className="btn btn-outline"
                  type="button"
                  onClick={() => updateFilters('', 1)}
                >
                  Afficher toutes les inscriptions
                </button>
              ) : (
                <Link className="btn btn-primary" to="/courses">
                  Explorer le catalogue <Icon name="arrow" size={16} />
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
