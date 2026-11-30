import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { coursesApi } from '../services/api.js'
import { courseCategories } from '../data/courseCategories.js'
import { Card } from '../components/Card.jsx'
import { Footer } from '../components/Footer.jsx'
import { Header } from '../components/Header.jsx'
import { Icon } from '../components/Icon.jsx'

const heroImage =
  'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1500&q=88'

export function Home() {
  const [searchTerm, setSearchTerm] = useState('')
  const [featuredCourses, setFeaturedCourses] = useState([])
  const [coursesState, setCoursesState] = useState('loading')
  const navigate = useNavigate()

  useEffect(() => {
    let active = true

    coursesApi
      .list({ page: 1, per_page: 3 })
      .then((response) => {
        if (!active) return
        const data = Array.isArray(response.data)
          ? response.data
          : response.data?.items || response.data?.courses || []
        setFeaturedCourses(data.slice(0, 3))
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
        <section className="hero hero-refresh">
          <div className="hero-copy">
            <span className="kicker"><i /> APPRENDRE, À VOTRE FAÇON</span>
            <h1>
              Les bonnes compétences ouvrent <em>de nouvelles portes.</em>
            </h1>
            <p>
              Explorez des formations, apprenez à votre rythme et transformez
              vos idées en compétences concrètes.
            </p>
            <form className="home-course-search" onSubmit={searchCourses}>
              <Icon name="search" size={19} />
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Que souhaitez-vous apprendre ?"
                aria-label="Rechercher une formation"
              />
              <button type="submit">
                Trouver une formation <Icon name="arrow" size={16} />
              </button>
            </form>
            <div className="hero-categories">
              <span>Explorer par domaine</span>
              {courseCategories.map(({ value, label }) => (
                <Link key={value} to={`/courses?category=${encodeURIComponent(value)}`}>
                  {label}
                </Link>
              ))}
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-photo-wrap">
              <img
                src={heroImage}
                alt="Des apprenants échangent et travaillent ensemble autour d'un ordinateur"
                fetchPriority="high"
              />
              <div className="hero-photo-caption">
                <span>APPRENDRE ENSEMBLE</span>
                <strong>Chaque étape compte.</strong>
              </div>
            </div>
            <div className="hero-note">
              <span className="hero-note-icon"><Icon name="book" size={19} /></span>
              <span><strong>Un parcours à la fois</strong><small>Avancez sans vous comparer.</small></span>
            </div>
          </div>
        </section>

        <section className="section home-catalog-section">
          <div className="section-title">
            <div>
              <span className="section-eyebrow">LE CATALOGUE</span>
              <h2>Apprenez quelque chose <em>qui compte.</em></h2>
              <p className="home-section-intro">
                Des formations conçues pour vous aider à comprendre, pratiquer et progresser.
              </p>
            </div>
            <Link className="btn btn-outline" to="/courses">
              Toutes les formations <Icon name="arrow" size={16} />
            </Link>
          </div>

          {coursesState === 'loading' ? (
            <div className="home-courses-state"><i className="spinner" />Chargement des formations…</div>
          ) : coursesState === 'error' ? (
            <div className="home-courses-state">
              <p>Le catalogue est momentanément indisponible.</p>
              <Link to="/courses">Accéder au catalogue</Link>
            </div>
          ) : featuredCourses.length ? (
            <div className="course-grid">
              {featuredCourses.map((course, index) => (
                <Card
                  key={course.id}
                  course={course}
                  index={index}
                  action={
                    <Link className="btn btn-outline" to={`/courses/${encodeURIComponent(course.id)}`}>
                      Voir la formation <Icon name="arrow" size={15} />
                    </Link>
                  }
                />
              ))}
            </div>
          ) : (
            <div className="home-courses-empty">
              <span><Icon name="book" size={25} /></span>
              <h3>Le catalogue se prépare.</h3>
              <p>Les formations publiées apparaîtront ici dès qu'elles seront disponibles.</p>
              <Link className="btn btn-outline" to="/courses">Parcourir le catalogue</Link>
            </div>
          )}
        </section>

        <section className="home-method-section">
          <div className="section home-method-inner">
            <div className="home-method-heading">
              <span className="section-eyebrow">UNE MÉTHODE QUI A DU SENS</span>
              <h2>Comprendre. <em>Pratiquer.</em> Progresser.</h2>
              <p>
                Apprendre ne consiste pas à accumuler des vidéos. C'est avancer
                étape par étape, mettre ses connaissances en pratique et voir
                ce que l'on sait faire de mieux.
              </p>
            </div>
            <div className="home-method-steps">
              <article>
                <span>01</span>
                <div><Icon name="search" size={21} /><h3>Choisissez</h3><p>Trouvez une formation qui correspond à votre objectif.</p></div>
              </article>
              <article>
                <span>02</span>
                <div><Icon name="book" size={21} /><h3>Apprenez</h3><p>Suivez les leçons et prenez le temps de comprendre.</p></div>
              </article>
              <article>
                <span>03</span>
                <div><Icon name="spark" size={21} /><h3>Mettez en pratique</h3><p>Transformez vos nouvelles connaissances en savoir-faire.</p></div>
              </article>
            </div>
          </div>
        </section>

        <section className="closing home-cta">
          <div>
            <span className="section-eyebrow">VOTRE PROCHAINE ÉTAPE</span>
            <h2>Un nouvel apprentissage peut <em>tout changer.</em></h2>
          </div>
          <Link className="btn btn-dark" to="/courses">
            Explorer les formations <Icon name="arrow" size={16} />
          </Link>
        </section>
      </main>
      <Footer />
    </>
  )
}
