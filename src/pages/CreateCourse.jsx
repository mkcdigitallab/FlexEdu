import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { courseCategories } from '../data/courseCategories.js'
import { coursesApi } from '../services/api.js'
import { Footer } from '../components/Footer.jsx'
import { Header } from '../components/Header.jsx'
import { Icon } from '../components/Icon.jsx'

const levels = [
  { value: 'beginner', label: 'Débutant' },
  { value: 'intermediate', label: 'Intermédiaire' },
  { value: 'advanced', label: 'Avancé' },
]

export function CreateCourse() {
  const navigate = useNavigate()
  const [values, setValues] = useState({
    title: '',
    description: '',
    level: 'beginner',
    category: 'Dev',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function change(event) {
    setValues((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }))
  }

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')

    try {
      await coursesApi.create(values)
      navigate('/teacher', {
        state: { notice: 'Formation créée en brouillon.' },
      })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Header />
      <main className="inner create">
        <Link className="back" to="/teacher">
          ← Retour à mon espace
        </Link>
        <div className="page-heading">
          <span className="kicker">ESPACE FORMATEUR</span>
          <h1>Créer une formation.</h1>
          <p>
            Présentez votre parcours. Il sera d’abord enregistré en brouillon.
          </p>
        </div>

        {error && (
          <div className="alert" role="alert">
            <b>La formation n’a pas pu être créée.</b>
            <p>{error}</p>
          </div>
        )}

        <form className="create-form" onSubmit={submit}>
          <label className="field">
            Titre de la formation
            <input
              name="title"
              value={values.title}
              onChange={change}
              minLength={3}
              maxLength={64}
              required
              placeholder="Ex. Les bases du développement web"
            />
          </label>

          <label className="field">
            Description
            <textarea
              name="description"
              value={values.description}
              onChange={change}
              maxLength={5000}
              rows={5}
              placeholder="Décrivez ce que les apprenants vont découvrir."
            />
            <span className="hint">
              {values.description.length}/5000 caractères
            </span>
          </label>

          <label className="field">
            Domaine
            <select
              name="category"
              value={values.category}
              onChange={change}
              required
            >
              {courseCategories.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            Niveau
            <select
              name="level"
              value={values.level}
              onChange={change}
              required
            >
              {levels.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <p className="hint create-course-note">
            L’API actuelle ne prend pas encore en charge l’envoi d’une image de
            couverture. Cette fonctionnalité pourra être ajoutée ensuite.
          </p>

          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? 'Création…' : 'Créer en brouillon'}
            <Icon name="arrow" size={16} />
          </button>
        </form>
      </main>
      <Footer />
    </>
  )
}
