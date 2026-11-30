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
            
            <span className="home-eyebrow home-hero-eyebrow">APPRENDRE · PRATIQUER · PROGRESSER</span>
            <h1>Apprenez quelque chose qui <em>vous fait avancer.</em></h1>
            <p>Des formations pour découvrir de nouveaux sujets, développer vos compétences et passer à la pratique.</p>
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
              <div><strong>Votre prochaine compétence.</strong><small>Elle commence par une découverte.</small></div>
            </div>
            <div className="home-visual-index">FLEXEDU <span>·</span> LEARNING PLATFORM</div>
          </div>
          <div className="home-hero-orbit" aria-hidden="true" />
        </section>

        <section className="home-domain-section">
          <div className="home-section-heading">
            <div>
              <span className="home-eyebrow">VOTRE CURIOSITÉ, VOTRE DIRECTION</span>
              <h2>Quel sera votre <em>prochain défi ?</em></h2>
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

        <section className="home-journey-section" aria-labelledby="home-journey-title">
          <div className="home-journey-heading">
            <span className="home-eyebrow">SIMPLE ET CONCRET</span>
            <h2 id="home-journey-title">Votre apprentissage, <em>en trois étapes.</em></h2>
            <p>Pas besoin de tout prévoir. Choisissez un sujet, trouvez une formation et avancez à votre rythme.</p>
          </div>
          <div className="home-journey-grid">
            <article className="home-journey-card">
              <span className="home-journey-number">01</span>
              <span className="home-journey-icon"><Icon name="search" size={21} /></span>
              <h3>Explorez</h3>
              <p>Parcourez les domaines et repérez les formations qui correspondent à vos envies.</p>
            </article>
            <article className="home-journey-card home-journey-card-featured">
              <span className="home-journey-number">02</span>
              <span className="home-journey-icon"><Icon name="book" size={21} /></span>
              <h3>Choisissez</h3>
              <p>Consultez le contenu d’une formation et inscrivez-vous pour commencer.</p>
            </article>
            <article className="home-journey-card">
              <span className="home-journey-number">03</span>
              <span className="home-journey-icon"><Icon name="spark" size={21} /></span>
              <h3>Progressez</h3>
              <p>Retrouvez vos apprentissages dans votre espace et continuez étape après étape.</p>
            </article>
          </div>
        </section>

        <section className="home-catalog-section">
          <div className="home-section-heading">
            <div>
              <span className="home-eyebrow">PASSEZ À L’ACTION</span>
              <h2>Les formations à <em>découvrir.</em></h2>
              <p>Parcourez les formations publiées sur FlexEdu et trouvez votre prochain sujet d’apprentissage.</p>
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
            <span className="home-eyebrow">BIEN PLUS QU’UN CATALOGUE</span>
            <h2>Faites de votre envie d’apprendre <em>un vrai mouvement.</em></h2>
            <p>Que vous commenciez, approfondissiez un domaine ou prépariez une nouvelle étape, FlexEdu vous accompagne dans votre parcours.</p>
            <Link to="/register" className="home-benefits-cta btn-motion">Créer mon compte <Icon name="arrow" size={16} /></Link>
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

        <section className="home-final-cta">
          <div>
            <span className="home-eyebrow">VOTRE PARCOURS COMMENCE MAINTENANT</span>
            <h2>Le meilleur moment pour apprendre, <em>c’est maintenant.</em></h2>
          </div>
          <Link className="btn-motion" to="/courses">Découvrir les formations <Icon name="arrow" size={16} /></Link>
        </section>
      </main>
      <Footer />
    </>
  )
}
