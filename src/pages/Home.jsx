import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { coursesApi } from '../services/api.js'
import { courseCategories } from '../data/courseCategories.js'
import { Card } from '../components/Card.jsx'
import { Footer } from '../components/Footer.jsx'
import { Header } from '../components/Header.jsx'
import { Icon } from '../components/Icon.jsx'

const learningBenefits = [
  {
    number: '01',
    title: 'Apprenez à votre rythme',
    description: 'Organisez votre apprentissage selon vos objectifs, votre emploi du temps et votre niveau.',
    icon: 'book',
  },
  {
    number: '02',
    title: 'Développez des compétences utiles',
    description: 'Explorez des formations conçues pour vous aider à progresser et à passer à la pratique.',
    icon: 'spark',
  },
  {
    number: '03',
    title: 'Gardez le cap',
    description: 'Retrouvez vos formations au même endroit et avancez étape après étape.',
    icon: 'arrow',
  },
]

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
      <main className="home-page home-premium">
        <section className="home-hero">
          <div className="home-hero-copy">
            
            <span className="home-eyebrow home-hero-eyebrow">FORMATIONS · COMPÉTENCES · APPRENTISSAGE</span>
            <h1>Développez vos compétences <em>à votre rythme.</em></h1>
            <p>Explorez les formations, choisissez votre prochain sujet et avancez pas à pas, selon vos objectifs.</p>
            <form className="home-search home-hero-search" onSubmit={searchCourses}>
              <Icon name="search" size={20} />
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Que souhaitez-vous apprendre ?"
                aria-label="Rechercher une formation"
              />
              <button className="home-search-submit btn-motion" type="submit">Explorer <Icon name="arrow" size={16} /></button>
            </form>
            <div className="home-hero-foot">
              <span><b /> Apprenez quand vous le souhaitez</span>
              <span><b /> Progressez à votre rythme</span>
            </div>
          </div>

          <div className="home-hero-visual" aria-label="Une personne qui apprend et travaille sur son ordinateur">
            <img
              className="home-hero-photo"
              src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1400&q=90"
              alt="Espace de travail et apprentissage numérique"
              fetchPriority="high"
            />
            <div className="home-visual-shade" />
            <div className="home-visual-label">
              <span className="home-visual-mark"><Icon name="spark" size={19} /></span>
              <div><strong>Un sujet à découvrir.</strong><small>Choisissez ce que vous voulez apprendre.</small></div>
            </div>
            <div className="home-visual-index">FLEXEDU <span>·</span> LEARNING PLATFORM</div>
          </div>
          <div className="home-hero-orbit" aria-hidden="true" />
        </section>

        <section className="home-domain-section">
          <div className="home-section-heading">
            <div>
              <span className="home-eyebrow">TROUVEZ VOTRE POINT DE DÉPART</span>
              <h2>Explorez les <em>domaines.</em></h2>
            </div>
            <Link to="/courses" className="home-text-link btn-motion">Explorer toutes les formations <Icon name="arrow" size={15} /></Link>
          </div>
          <div className="home-domain-grid">
            {courseCategories.map(({ value, label }, index) => (
              <Link
                key={value}
                to={`/courses?category=${encodeURIComponent(value)}`}
                className={`home-domain-card home-domain-${index + 1}`}
              >
                <span className="home-domain-number">0{index + 1}</span>
                <span className="home-domain-title">{label}</span>
                <span className="home-domain-action"><Icon name="arrow" size={17} /></span>
              </Link>
            ))}
          </div>
        </section>

        <section className="home-catalog-section">
          <div className="home-section-heading">
            <div>
              <span className="home-eyebrow">LE CATALOGUE FLEXEDU</span>
              <h2>Des formations pour <em>progresser.</em></h2>
              <p>Découvrez les formations disponibles et choisissez celle qui correspond à vos objectifs.</p>
            </div>
            <Link to="/courses" className="home-text-link btn-motion">Voir le catalogue <Icon name="arrow" size={15} /></Link>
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
                    <Link className="btn btn-outline btn-motion" to={`/courses/${encodeURIComponent(course.id)}`}>
                      Découvrir <Icon name="arrow" size={15} />
                    </Link>
                  }
                />
              ))}
            </div>
          ) : (
            <div className="home-courses-empty">
              <span><Icon name="book" size={25} /></span>
              <h3>Les premières formations arrivent.</h3>
              <p>Le catalogue affichera ici les formations dès leur publication.</p>
              <Link to="/courses" className="home-text-link">Accéder au catalogue <Icon name="arrow" size={15} /></Link>
            </div>
          )}
        </section>

        <section className="home-benefits-section">
          <div className="home-benefits-intro">
            <span className="home-eyebrow">APPRENDRE AVEC FLEXEDU</span>
            <h2>Avancez dans votre apprentissage <em>à votre façon.</em></h2>
            <p>Explorez de nouveaux sujets, retrouvez vos formations et construisez vos compétences étape après étape.</p>
            <Link to="/courses" className="home-benefits-cta btn-motion">Explorer les formations <Icon name="arrow" size={16} /></Link>
          </div>
          <div className="home-benefits-list">
            {learningBenefits.map((benefit) => (
              <article className="home-benefit" key={benefit.number}>
                <span className="home-benefit-number">{benefit.number}</span>
                <div className="home-benefit-icon"><Icon name={benefit.icon} size={19} /></div>
                <div><h3>{benefit.title}</h3><p>{benefit.description}</p></div>
                <Icon name="arrow" size={17} />
              </article>
            ))}
          </div>
        </section>


      </main>
      <Footer />
    </>
  )
}
