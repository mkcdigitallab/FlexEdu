import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { coursesApi, enrollmentsApi } from '../services/api.js'
import { Card } from '../components/Card.jsx'
import { Footer } from '../components/Footer.jsx'
import { Header } from '../components/Header.jsx'
import { Icon } from '../components/Icon.jsx'
import { courseCategories } from '../data/courseCategories.js'

const levelOptions = [
  { value: 'beginner', label: 'Débutant' },
  { value: 'intermediate', label: 'Intermédiaire' },
  { value: 'advanced', label: 'Avancé' },
]

export function Courses() {
  const [params, setParams] = useSearchParams()
  const { isAuthenticated, user } = useAuth()
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ page: 1, total_pages: 1, total: 0 })
  const [loadedKey, setLoadedKey] = useState('')
  const [error, setError] = useState('')
  const [enrollmentStates, setEnrollmentStates] = useState({})
  const search = params.get('search') || ''
  const [draftSearch, setDraftSearch] = useState(search)
  const level = params.get('level') || ''
  const category = params.get('category') || ''
  const page = Number(params.get('page') || 1)
  const requestKey = JSON.stringify({ page, search, level, category })
  const loading = loadedKey !== requestKey

  useEffect(() => {
    setDraftSearch(search)
  }, [search])

  useEffect(() => {
    let active = true
    coursesApi.list({ page, per_page: 9, search, level, category })
      .then((response) => {
        if (!active) return
        const data = Array.isArray(response.data)
          ? response.data
          : response.data?.items || response.data?.courses || []
        setRows(data)
        setMeta(response.meta || { page, total_pages: 1, total: data.length })
        setError('')
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey)
      })
    return () => { active = false }
  }, [page, search, level, category, requestKey])

  function updateFilters(next = {}) {
    const values = {
      search,
      level,
      category,
      ...next,
      page: '1',
    }
    setParams(Object.fromEntries(Object.entries(values).filter(([, value]) => value)))
  }

  function go(nextPage) {
    setParams({
      ...(search ? { search } : {}),
      ...(level ? { level } : {}),
      ...(category ? { category } : {}),
      page: String(nextPage),
    })
  }

  async function enroll(courseId) {
    setEnrollmentStates((current) => ({ ...current, [courseId]: { loading: true } }))
    try {
      await enrollmentsApi.enroll(courseId)
      setEnrollmentStates((current) => ({ ...current, [courseId]: { success: true } }))
    } catch (requestError) {
      setEnrollmentStates((current) => ({
        ...current,
        [courseId]: { error: requestError.message },
      }))
    }
  }

  return (
    <>
      <Header />
      <main className="inner catalog-page">
        <section className="catalog-intro">
          <span className="kicker"><i /> LE CATALOGUE FLEXEDU</span>
          <h1>La prochaine compétence que vous développez <em>commence ici.</em></h1>
          <p>Parcourez les formations disponibles et choisissez celle qui vous aidera à atteindre votre prochain objectif.</p>
        </section>

        <section className="catalog-tools" aria-label="Filtres du catalogue">
          <form className="catalog-search" onSubmit={(event) => { event.preventDefault(); updateFilters({ search: draftSearch.trim() }) }}>
            <Icon name="search" size={19} />
            <input
              type="search"
              value={draftSearch}
              onChange={(event) => setDraftSearch(event.target.value)}}
              placeholder="Rechercher une formation ou un sujet"
              aria-label="Rechercher une formation"
            />
            <button type="submit" aria-label="Lancer la recherche"><Icon name="arrow" size={16} /></button>
          </form>
          <label className="catalog-select">
            <span>Niveau</span>
            <select value={level} onChange={(event) => updateFilters({ level: event.target.value })}>
              <option value="">Tous les niveaux</option>
              {levelOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
          <label className="catalog-select">
            <span>Domaine</span>
            <select value={category} onChange={(event) => updateFilters({ category: event.target.value })}>
              <option value="">Tous les domaines</option>
              {courseCategories.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          {(search || level || category) && (
            <button className="catalog-reset" type="button" onClick={() => setParams({})}>
              Effacer les filtres
            </button>
          )}
        </section>

        <div className="catalog-results-heading">
          <div><strong>{loading ? '…' : meta.total ?? rows.length}</strong><span> formations disponibles</span></div>
          {(search || level || category) && <p>Résultats filtrés selon votre recherche</p>}
        </div>

        {loading ? (
          <div className="state"><i className="spinner" />Recherche des formations…</div>
        ) : error ? (
          <div className="catalog-feedback" role="alert">
            <h2>Le catalogue ne répond pas pour le moment.</h2>
            <p>{error}</p>
            <button className="btn btn-outline" type="button" onClick={() => go(page)}>Réessayer</button>
          </div>
        ) : rows.length ? (
          <div className="course-grid catalog-grid">
            {rows.map((course, index) => {
              const enrollment = enrollmentStates[course.id]
              const details = (
                <Link className="btn btn-outline card-detail-button" to={`/courses/${encodeURIComponent(course.id)}`}>
                  Voir la formation <Icon name="arrow" size={15} />
                </Link>
              )
              let action = details
              if (isAuthenticated && user?.role === 'learner') {
                action = enrollment?.success ? (
                  <><span className="catalog-enrolled">Inscription confirmée</span><Link className="btn btn-primary" to="/my-courses">Ouvrir mes formations <Icon name="arrow" size={15} /></Link></>
                ) : (
                  <>{details}<button className="btn btn-primary card-enroll-button" type="button" disabled={enrollment?.loading} onClick={() => enroll(course.id)}>{enrollment?.loading ? 'Inscription…' : 'M’inscrire'} <Icon name="arrow" size={15} /></button>{enrollment?.error && <small className="card-action-error" role="alert">{enrollment.error}</small>}</>
                )
              } else if (!isAuthenticated) {
                action = <>{details}<Link className="catalog-signin-link" to="/login">Connectez-vous pour vous inscrire</Link></>
              }
              return <Card key={course.id} course={course} index={index} action={action} />
            })}
          </div>
        ) : (
          <div className="catalog-empty">
            <span><Icon name="search" size={24} /></span>
            <h2>Aucune formation ne correspond à votre recherche.</h2>
            <p>Essayez un autre terme ou élargissez les filtres.</p>
            <button className="btn btn-outline" type="button" onClick={() => setParams({})}>Voir toutes les formations</button>
          </div>
        )}

        {!loading && !error && meta.total_pages > 1 && (
          <nav className="pagination catalog-pagination" aria-label="Pagination du catalogue">
            <span>Page {page} sur {meta.total_pages}</span>
            <div>
              <button type="button" disabled={page <= 1} onClick={() => go(page - 1)} aria-label="Page précédente">←</button>
              <b>{page} / {meta.total_pages}</b>
              <button type="button" disabled={page >= meta.total_pages} onClick={() => go(page + 1)} aria-label="Page suivante">→</button>
            </div>
          </nav>
        )}
      </main>
      <Footer />
    </>
  )
}
