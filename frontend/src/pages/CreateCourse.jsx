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
        state: { notice: 'Votre formation a bien été créée. Vous pouvez maintenant préparer ses leçons.' },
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
          Retour à l’espace formateur
        </Link>
        <div className="page-heading">
          <span className="kicker">ESPACE FORMATEUR</span>
          <h1>Donnez vie à votre formation.</h1>
          <p>
            Définissez le sujet, le niveau et ce que vos apprenants sauront faire à la fin de cette formation.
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
            Nom de la formation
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
            Présentation de la formation
            <textarea
              name="description"
              value={values.description}
              onChange={change}
              maxLength={5000}
              rows={5}
              placeholder="Présentez les objectifs, les notions abordées et les compétences visées."
            />
            <span className="hint">
              {values.description.length}/5000 caractères
            </span>
          </label>

          <label className="field">
            Catégorie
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
            Niveau conseillé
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

          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? 'Création…' : 'Enregistrer la formation'}
            <Icon name="arrow" size={16} />
          </button>
        </form>
      </main>
      <Footer />
    </>
  )
}
