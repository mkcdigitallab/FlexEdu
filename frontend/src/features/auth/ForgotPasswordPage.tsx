import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Orbit } from 'lucide-react'
import { apiRequest } from '../../lib/api/client'
export function ForgotPasswordPage(){
 const [email,setEmail]=useState('');const [message,setMessage]=useState('');const [busy,setBusy]=useState(false)
 async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setMessage('');try{const result=await apiRequest<{message:string}>('/auth/forgot-password',{method:'POST',auth:false,body:{email}});setMessage(result.data.message)}catch(error){setMessage(error instanceof Error?error.message:'Demande impossible.')}finally{setBusy(false)}}
 return <section className="auth-wrap page-wrap"><div className="auth-card"><div className="auth-brand"><span className="brand-mark"><Orbit/></span><span>flex<span className="brand-accent">edu</span></span></div><div className="eyebrow">Récupération du compte</div><h1>Un nouveau<br/><span className="text-gradient">départ.</span></h1><p className="auth-intro">Saisissez votre adresse e-mail. Si elle correspond à un compte, un lien de réinitialisation vous sera envoyé.</p><form onSubmit={submit}><label className="field-label">Adresse e-mail<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label><button className="button button-primary auth-submit" disabled={busy}>{busy?'Envoi…':'Envoyer le lien'} <ArrowRight size={17}/></button>{message&&<p className="form-message" role="status">{message}</p>}</form><p className="auth-foot"><Link to="/login">Retour à la connexion</Link></p></div></section>
}