import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { demo, levels } from '../data/coursePresentation.js'
import { courseCategories } from '../data/courseCategories.js'
import { Btn } from '../components/Btn.jsx'
import { Card } from '../components/Card.jsx'
import { Footer } from '../components/Footer.jsx'
import { Header } from '../components/Header.jsx'
import { Icon } from '../components/Icon.jsx'

export function Home() {
  const [searchTerm, setSearchTerm] = useState('')
  const navigate = useNavigate()

  function searchCourses(event) {
    event.preventDefault()
    const search = searchTerm.trim()
    navigate(search ? `/courses?search=${encodeURIComponent(search)}` : '/courses')
  }

  return (
    <>
      <Header />
      <main className="home-page">
        <section className="hero hero-modern">
          <div className="hero-copy">
            <span className="hero-badge">
              <span className="hero-badge-icon">
                <Icon name="spark" size={14} />
              </span>
              Des compétences utiles, tout simplement
            </span>
            <h1>
              Faites grandir vos compétences.
              <em> Passez à l’action.</em>
            </h1>
            <p>
              Trouvez une formation qui vous ressemble, apprenez avec des
              projets concrets et avancez à votre rythme.
            </p>
            <form className="home-course-search" onSubmit={searchCourses}>
              <Icon name="search" size={20} />
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Que souhaitez-vous apprendre ?"
                aria-label="Rechercher une formation"
              />
              <button type="submit">
                Explorer <Icon name="arrow" size={17} />
              </button>
            </form>
            <div className="hero-trust">
              <span>Explorer par thème</span>
              {courseCategories.map(({ value, label }) => (
                <Link
                  key={value}
                  to={`/courses?category=${encodeURIComponent(value)}`}
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>

          <div className="hero-visual">
            <figure className="hero-feature-photo">
              <img
                src="/images/learning-community.jpg"
                alt="Des étudiants collaborent autour d’un projet sur ordinateur"
                fetchPriority="high"
              />
              <figcaption>
                <span className="hero-image-kicker">APPRENDRE EN FAISANT</span>
                <strong>La prochaine étape de votre parcours commence ici.</strong>
              </figcaption>
            </figure>
            <Link
              className="hero-course-card"
              to="/courses"
              aria-label="Découvrir le catalogue de formations"
            >
              <span className="hero-course-thumbnail">
                <img src={demo[0].image} alt="" />
              </span>
              <span className="hero-course-copy">
                <small>UN PARCOURS POUR COMMENCER</small>
                <strong>{demo[0].title}</strong>
                <span>
                  {demo[0].category} · {levels[demo[0].level]} · {demo[0].duration}
                </span>
              </span>
              <span className="hero-course-arrow">
                <Icon name="arrow" size={18} />
              </span>
            </Link>
          </div>
        </section>

        <section className="section course-preview" id="parcours">
          <div className="section-title">
            <div>
              <span className="section-eyebrow">TROUVEZ VOTRE PROCHAIN DÉFI</span>
              <h2>
                Trouvez un parcours
                <br />
                <em>qui vous inspire.</em>
              </h2>
            </div>
            <Btn to="/courses" kind="outline">
              Voir toutes les formations <Icon name="arrow" size={16} />
            </Btn>
          </div>
          <div className="course-grid">
            {demo.map((course, index) => (
              <Link
                key={course.id}
                className="home-course-link"
                to="/courses"
                aria-label={`Découvrir le catalogue à partir de ${course.title}`}
              >
                <Card course={course} index={index} showArrow />
              </Link>
            ))}
          </div>
        </section>

        <section className="section features-section">
          <div className="section-title features-heading">
            <div>
              <span className="section-eyebrow">SIMPLE ET CONCRET</span>
              <h2>
                Votre prochain niveau,
                <br />
                <em>en trois étapes.</em>
              </h2>
            </div>
            <p>
              Une méthode claire pour passer de la curiosité à des compétences
              que vous pouvez vraiment mobiliser.
            </p>
          </div>

          <div className="features-grid">
            <article className="feature-card feature-card-wide">
              <div className="feature-topline">
                <span className="feature-number">01</span>
                <span className="feature-icon feature-icon-indigo">
                  <Icon name="search" size={22} />
                </span>
              </div>
              <div className="feature-content">
                <h3>Choisissez votre parcours</h3>
                <p>
                  Trouvez une formation adaptée à vos objectifs, votre niveau et
                  votre curiosité du moment.
                </p>
                <div className="path-chips" aria-label="Exemples de domaines">
                  {courseCategories.map(({ value, label }) => (
                    <span key={value}>{label}</span>
                  ))}
                </div>
              </div>
              <div className="feature-decoration" aria-hidden="true">
                <span className="decoration-card decoration-card-back">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="decoration-card decoration-card-front">
                  <b />
                  <i />
                  <i />
                </span>
              </div>
            </article>

            <article className="feature-card">
              <div className="feature-topline">
                <span className="feature-number">02</span>
                <span className="feature-icon feature-icon-emerald">
                  <Icon name="book" size={22} />
                </span>
              </div>
              <h3>Apprenez par la pratique</h3>
              <p>
                Avancez avec des leçons utiles et des exercices conçus pour
                apprendre en faisant.
              </p>
              <span className="feature-link">
                À votre rythme <Icon name="arrow" size={15} />
              </span>
            </article>

            <article className="feature-card">
              <div className="feature-topline">
                <span className="feature-number">03</span>
                <span className="feature-icon feature-icon-amber">
                  <Icon name="spark" size={22} />
                </span>
              </div>
              <h3>Validez vos acquis</h3>
              <p>
                Visualisez chaque étape franchie et valorisez les compétences
                que vous avez développées.
              </p>
              <span className="feature-link feature-link-success">
                <Icon name="spark" size={15} /> Progression visible
              </span>
            </article>
          </div>
        </section>

        <section className="closing home-cta">
          <div>
            <span className="section-eyebrow">PRÊT À VOUS LANCER ?</span>
            <h2>
              Chaque grande compétence
              <br />
              commence par <em>un premier pas.</em>
            </h2>
          </div>
          <Btn to="/courses">
            Découvrir le catalogue <Icon name="arrow" />
          </Btn>
        </section>
      </main>
      <Footer />
    </>
  )
}
