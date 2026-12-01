import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { BrandMark } from '../components/BrandMark.jsx'
import { Field } from '../components/Field.jsx'
import { Icon } from '../components/Icon.jsx'

export function Auth({ mode }) {
  const loginMode = mode === 'login'
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
  })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  function change(e) {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }))
    setErrors((v) => ({ ...v, [e.target.name]: '' }))
  }

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    setErrors({})

    try {
      if (loginMode) {
        const response = await login({
          email: values.email,
          password: values.password,
        })
        const role = response.data?.user?.role
        const returnTo = location.state?.from
        const fallback =
          role === 'teacher'
            ? '/teacher'
            : role === 'learner'
              ? '/my-courses'
              : '/courses'
        navigate(
          typeof returnTo === 'string' && returnTo.startsWith('/') && !returnTo.startsWith('//')
            ? returnTo
            : fallback,
          { replace: true },
        )
      } else {
        await register(values)
        setMessage('Compte créé. Vous pouvez maintenant vous connecter.')
      }
    } catch (err) {
      setMessage(err.message)
      setErrors(err.details?.fieldErrors || {})
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth">
      <aside className="auth-art">
        <Link to="/" className="logo logo-white">
          <BrandMark />
          <span className="brand-name">
            Flex<strong>Edu</strong>
          </span>
        </Link>

        <div>
          <span className="kicker">VOTRE APPRENTISSAGE</span>
          <h2>{loginMode ? 'Reprenez là où vous en étiez.' : 'Faites de votre envie un savoir-faire.'}</h2>
          <p>
            {loginMode
              ? 'Retrouvez vos formations et poursuivez votre progression.'
              : 'Créez votre compte pour découvrir des formations et apprendre à votre rythme.'}
          </p>
        </div>

        <small>APPRENDRE · PRATIQUER · PROGRESSER</small>
      </aside>

      <section className="auth-panel">
        <Link to="/" className="logo mobile-logo">
          <BrandMark />
          <span className="brand-name">
            Flex<strong>Edu</strong>
          </span>
        </Link>

        <div className="auth-form">
          <span className="kicker">{loginMode ? 'RAVI DE VOUS RETROUVER' : 'BIENVENUE SUR FLEXEDU'}</span>
          <h1>{loginMode ? 'Connectez-vous' : 'Créez votre compte'}</h1>
          <p>
            {loginMode
              ? 'Entrez vos identifiants pour continuer.'
              : 'Créez votre compte en quelques étapes.'}
          </p>

          {message && <div className="alert" role="alert" aria-live="assertive">{message}</div>}

          <form onSubmit={submit}>
            {!loginMode && (
              <Field
                label="Nom complet"
                name="name"
                value={values.name}
                onChange={change}
                error={errors.name}
                placeholder="Ex. Awa Diop"
              />
            )}

            <Field
              label="Adresse e-mail"
              name="email"
              type="email"
              value={values.email}
              onChange={change}
              error={errors.email}
              placeholder="vous@exemple.com"
            />

            <Field
              label="Mot de passe"
              name="password"
              type="password"
              value={values.password}
              onChange={change}
              error={errors.password}
              placeholder="••••••••"
            />

            {!loginMode && (
              <Field
                label="Confirmer le mot de passe"
                name="password_confirmation"
                type="password"
                value={values.password_confirmation}
                onChange={change}
                error={errors.password_confirmation}
                placeholder="Répétez le mot de passe"
              />
            )}

            <button className="btn btn-primary full" type="submit" disabled={busy} aria-busy={busy}>
              {busy ? 'Veuillez patienter…' : loginMode ? 'Se connecter' : 'Créer mon compte'}{' '}
              <Icon name="arrow" />
            </button>
          </form>

          <div className="switch">
            {loginMode ? (
              <>
                Pas encore de compte ?{' '}
                <Link to="/register" state={location.state}>Créer un compte</Link>
              </>
            ) : (
              <>
                Déjà membre ? <Link to="/login" state={location.state}>Se connecter</Link>
              </>
            )}
          </div>

          <Link to="/courses" className="back-center">
            Parcourir les formations
          </Link>
        </div>
      </section>
    </main>
  )
}
