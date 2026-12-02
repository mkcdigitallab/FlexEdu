import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Orbit, Eye, EyeOff } from 'lucide-react'
import { apiRequest, tokenStore } from '../../lib/api/client'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage(''); setBusy(true)
    try {
      const result = await apiRequest<{ access_token: string; refresh_token: string }>('/auth/login', { method: 'POST', auth: false, body: { email, password } })
      tokenStore.set(result.data.access_token)
      localStorage.setItem('flexedu.refresh.v1', result.data.refresh_token)
      setMessage('Connexion réussie. Votre espace sera disponible prochainement.')
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Connexion impossible.') }
    finally { setBusy(false) }
  }
  return <section className="auth-wrap page-wrap"><div className="auth-card"><div className="auth-brand"><span className="brand-mark"><Orbit /></span><span>flex<span className="brand-accent">edu</span></span></div><div className="eyebrow">Ravi de vous revoir</div><h1>Reprenez votre<br /><span className="text-gradient">élan.</span></h1><p className="auth-intro">Connectez-vous pour retrouver vos cours et votre progression.</p><form onSubmit={submit}><label className="field-label">Adresse e-mail<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="vous@exemple.com" /></label><label className="field-label">Mot de passe<span className="password-field"><input type={visible ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Votre mot de passe" /><button type="button" aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label><button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'} <ArrowRight size={17} /></button>{message && <p className="form-message" role="status">{message}</p>}</form><p className="auth-foot">Pas encore de compte ? <Link to="/register">Créer un compte</Link></p></div></section>
}