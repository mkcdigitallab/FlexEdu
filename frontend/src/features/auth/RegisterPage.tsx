import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Orbit } from 'lucide-react'
import { useAuth } from './AuthContext'

export function RegisterPage() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', password_confirmation: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setBusy(true)
    try {
      const result = await signUp(form)
      navigate('/dashboard', { replace: true, state: { notice: result.message } })
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Inscription impossible.') }
    finally { setBusy(false) }
  }
  return <section className="auth-wrap page-wrap"><div className="auth-card"><div className="auth-brand"><span className="brand-mark"><Orbit /></span><span>flex<span className="brand-accent">edu</span></span></div><div className="eyebrow">Votre prochaine étape</div><h1>Créez votre<br /><span className="text-gradient">espace.</span></h1><p className="auth-intro">Un compte suffit pour commencer à construire vos compétences.</p><form onSubmit={submit}><label className="field-label">Nom complet<input required minLength={2} maxLength={120} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} autoComplete="name" /></label><label className="field-label">Adresse e-mail<input type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} autoComplete="email" /></label><label className="field-label">Mot de passe<input type="password" required minLength={8} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} autoComplete="new-password" /></label><label className="field-label">Confirmer le mot de passe<input type="password" required minLength={8} value={form.password_confirmation} onChange={e => setForm({ ...form, password_confirmation: e.target.value })} autoComplete="new-password" /></label><button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Création…' : 'Créer mon compte'} <ArrowRight size={17} /></button>{error && <p className="form-message" role="alert">{error}</p>}</form><p className="auth-foot">Déjà inscrit ? <Link to="/login">Se connecter</Link></p></div></section>
}