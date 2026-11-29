import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { courseCategories } from '../data/courseCategories.js'
import { levels } from '../data/coursePresentation.js'
import { coursesApi, enrollmentsApi } from '../services/api.js'
import { Footer } from '../components/Footer.jsx'
import { Header } from '../components/Header.jsx'
import { Icon } from '../components/Icon.jsx'

export function CourseDetail() {
  const { id } = useParams()
  const { isAuthenticated, user } = useAuth()
  const [course, setCourse] = useState(null)
  const [loadedKey, setLoadedKey] = useState('')
  const [requestError, setRequestError] = useState({ key: '', message: '' })
  const [reloadKey, setReloadKey] = useState(0)
  const [enrollment, setEnrollment] = useState({
    courseId: '',
    loading: false,
    success: false,
    error: '',
  })
  const requestKey = `${id}:${reloadKey}`
  const loading = loadedKey !== requestKey
  const error = requestError.key === requestKey ? requestError.message : ''
  const currentEnrollment =
    enrollment.courseId === course?.id
      ? enrollment
      : { loading: false, success: false, error: '' }

  useEffect(() => {
    let active = true

    coursesApi
      .get(id)
      .then((response) => {
        if (!response.data) {
          throw new Error('Les informations de cette formation sont indisponibles.')
        }
        if (active) setCourse(response.data)
      })
      .catch((error) => {
        if (active) setRequestError({ key: requestKey, message: error.message })
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey)
      })

    return () => {
      active = false
    }
  }, [id, requestKey])

  async function enroll() {
    setEnrollment({
      courseId: course.id,
      loading: true,
      success: false,
      error: '',
    })
    try {
      await enrollmentsApi.enroll(course.id)
      setEnrollment({
        courseId: course.id,
        loading: false,
        success: true,
        error: '',
      })
    } catch (error) {
      setEnrollment({
        courseId: course.id,
        loading: false,
        success: false,
        error: error.message,
      })
    }
  }

  const category =
    courseCategories.find(({ value }) => value === course?.category)?.label ||
    course?.category ||
    'Formation'
  const level = levels[course?.level] || course?.level || 'Tous niveaux'
  const teacherName =
    course?.teacher?.name || course?.teacher_name || 'Équipe FlexEdu'

  return (
    <>
      <Header />
      <main className="inner course-detail-page">
        <Link className="back course-detail-back" to="/courses">
          <Icon name="arrow" size={15} />
          Retour au catalogue
        </Link>

        {loading ? (
          <div className="state">
            <i className="spinner" />
            Chargement du détail de la formation…
          </div>
        ) : error ? (
          <div className="course-detail-error" role="alert">
            <h1>Impossible d’afficher cette formation.</h1>
            <p>{error}</p>
            <div>
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                Réessayer
              </button>
              <Link className="btn btn-outline" to="/courses">
                Retour au catalogue
              </Link>
            </div>
          </div>
        ) : (
          course && (
            <>
              <header className="course-detail-heading">
                <span className="kicker">{category} · Formation publiée</span>
                <h1>{course.title}</h1>
                <p className="lead">
                  {course.description ||
                    'Découvrez le programme et les informations de cette formation.'}
                </p>
                <div className="course-detail-facts">
                  <span>
                    <Icon name="book" size={17} />
                    {level}
                  </span>
                  <span>
                    <Icon name="spark" size={17} />
                    {category}
                  </span>
                  <span>
                    <span className="teacher-avatar" aria-hidden="true">
                      {teacherName.slice(0, 1).toUpperCase()}
                    </span>
                    {teacherName}
                  </span>
                </div>
              </header>

              <div className="detail-grid course-detail-grid">
                <section className="course-detail-content">
                  <div className="course-detail-visual" aria-hidden="true">
                    <span className="course-detail-visual-mark">
                      <Icon name="book" size={48} />
                    </span>
                    <span>APPRENDRE · PRATIQUER · PROGRESSER</span>
                  </div>
                  <h2>À propos de cette formation</h2>
                  <p>
                    {course.description ||
                      'Le formateur ajoutera bientôt plus d’informations sur cette formation.'}
                  </p>
                </section>

                <aside className="enroll-box course-detail-box">
                  <div>
                    <span className="course-detail-label">{category}</span>
                    <h3>Prêt à commencer ?</h3>
                    <p>
                      Retrouvez les détails du parcours et avancez à votre rythme
                      avec {teacherName}.
                    </p>
                    {isAuthenticated && user?.role === 'learner' ? (
                      currentEnrollment.success ? (
                        <Link className="btn btn-primary" to="/my-courses">
                          Voir mes formations
                          <Icon name="arrow" size={15} />
                        </Link>
                      ) : (
                        <button
                          className="btn btn-primary course-detail-enroll-button"
                          type="button"
                          disabled={currentEnrollment.loading}
                          onClick={enroll}
                        >
                          {currentEnrollment.loading
                            ? 'Inscription…'
                            : 'Suivre cette formation'}
                          <Icon name="arrow" size={15} />
                        </button>
                      )
                    ) : !isAuthenticated ? (
                      <Link className="btn btn-primary" to="/login">
                        Se connecter pour s’inscrire
                        <Icon name="arrow" size={15} />
                      </Link>
                    ) : (
                      <Link
                        className="btn btn-outline"
                        to={user?.role === 'teacher' ? '/teacher' : '/courses'}
                      >
                        Retour à mon espace
                      </Link>
                    )}
                    {currentEnrollment.error && (
                      <p className="course-detail-enroll-error" role="alert">
                        {currentEnrollment.error}
                      </p>
                    )}
                    {currentEnrollment.success && (
                      <p className="course-detail-enroll-success" role="status">
                        Inscription confirmée.
                      </p>
                    )}
                    <small>
                      Niveau : {level}
                      <br />
                      Formateur : {teacherName}
                    </small>
                  </div>
                </aside>
              </div>
            </>
          )
        )}
      </main>
      <Footer />
    </>
  )
}
