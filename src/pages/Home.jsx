import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { coursesApi } from '../services/api.js'
import { courseCategories } from '../data/courseCategories.js'
import { Card } from '../components/Card.jsx'
import { Footer } from '../components/Footer.jsx'
import { Header } from '../components/Header.jsx'
import { Icon } from '../components/Icon.jsx'

export function Home() {
  const [searchTerm, setSearchTerm] = useState('')
  const [courses, setCourses] = useState([])
  const [coursesState, setCoursesState] = useState('loading')
  const navigate = useNavigate()

  useEffect(() => {
    let active = true

    coursesApi
      .list({ page: 1, per_page: 6 })
      .then((response) => {
        if (!active) return
        const data = Array.isArray(response.data)
          ? response.data
          : response.data?.items || response.data?.courses || []
        setCourses(data.slice(0, 6))
        setCoursesState('ready')
      })
      .catch(() => {
        if (active) setCoursesState('error')
      })

    return () => {
      active = false
    }
  }, [])

  function searchCourses(event) {
    event.preventDefault()
    const search = searchTerm.trim()
    navigate(search ? `/courses?search=${encodeURIComponent(search)}` : '/courses')
  }

  return (
    <>
      <Header />
      <main className="home-page">
        <section className="home-dashboard-intro">
          <div className="home-intro-copy">
            <span className="home-eyebrow"><span /> PLATEFORME D’APPRENTISSAGE</span>
            <h1>Apprenez. <span>Progressez.</span></h1>
            <p>Accédez aux formations, développez vos compétences et avancez à votre rythme.</p>
          </div>
          <div className="home-intro-mark" aria-hidden="true">
            <span><Icon name="book" size={25} /></span>
            <div><strong>FlexEdu</strong><small>Votre espace de formation</small></div>
          </div>
        </section>

        <section className="home-discovery" aria-label="Rechercher une formation">
          <div className="home-discovery-heading">
            <div>
              <span className="home-eyebrow">TROUVER UNE FORMATION</span>
              <h2>Que souhaitez-vous apprendre ?</h2>
            </div>
            <Link to="/courses" className="home-text-link">Voir le catalogue <Icon name="arrow" size={15} /></Link>
          </div>
          <form className="home-search" onSubmit={searchCourses}>
            <Icon name="search" size={20} />
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Ex. développement web, analyse de données…"
              aria-label="Rechercher une formation"
            />
            <button type="submit">Rechercher <Icon name="arrow" size={16} /></button>
          </form>
          <div className="home-domain-row">
            <span>Explorer par domaine</span>
            <div>
              {courseCategories.map(({ value, label }) => (
                <Link key={value} to={`/courses?category=${encodeURIComponent(value)}`}>
                  {label}<Icon name="arrow" size={13} />
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="home-catalog-section">
          <div className="home-section-heading">
            <div>
              <span className="home-eyebrow">À DÉCOUVRIR</span>
              <h2>Les formations disponibles</h2>
              <p>Choisissez un sujet et commencez à apprendre.</p>
            </div>
            <Link to="/courses" className="home-catalog-link">Tout le catalogue <Icon name="arrow" size={16} /></Link>
          </div>

          {coursesState === 'loading' ? (
            <div className="home-courses-state"><i className="spinner" />Chargement des formations…</div>
          ) : coursesState === 'error' ? (
            <div className="home-courses-state home-state-error">
              <p>Impossible de charger le catalogue pour le moment.</p>
              <button type="button" onClick={() => window.location.reload()}>Réessayer</button>
            </div>
          ) : courses.length ? (
            <div className="course-grid home-course-grid">
              {courses.map((course, index) => (
                <Card
                  key={course.id}
                  course={course}
                  index={index}
                  action={
                    <Link className="btn btn-outline" to={`/courses/${encodeURIComponent(course.id)}`}>
                      Consulter <Icon name="arrow" size={15} />
                    </Link>
                  }
                />
              ))}
            </div>
          ) : (
            <div className="home-courses-empty">
              <span><Icon name="book" size={25} /></span>
              <h3>Aucune formation publiée pour le moment</h3>
              <p>Les nouvelles formations apparaîtront ici dès leur publication.</p>
            </div>
          )}
        </section>

        <section className="home-platform-note">
          <div className="home-platform-icon"><Icon name="spark" size={20} /></div>
          <div>
            <strong>Apprendre, étape par étape</strong>
            <p>Retrouvez vos formations et construisez vos compétences à votre rythme.</p>
          </div>
          <Link to="/courses">Commencer <Icon name="arrow" size={15} /></Link>
        </section>
      </main>
      <Footer />
    </>
  )
}
