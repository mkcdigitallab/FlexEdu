import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { z } from 'zod'
import { ArrowRight, Orbit } from 'lucide-react'
import { useAuth } from './AuthContext'
import { registerSchema } from './auth.schemas'
import { getSafeReturnPath } from './returnPath'
type RegisterValues=z.infer<typeof registerSchema>
export function RegisterPage(){
 const {signUp}=useAuth();const location=useLocation();const navigate=useNavigate();const [error,setError]=useState('');const [busy,setBusy]=useState(false)
 const returnTo=getSafeReturnPath(location.state)
 const form=useForm<RegisterValues>({resolver:zodResolver(registerSchema),defaultValues:{name:'',email:'',password:'',password_confirmation:''}})
 async function submit(values:RegisterValues){setError('');setBusy(true);try{const result=await signUp(values);if(result.verification_required??true){navigate('/verify-email',{replace:true,state:{notice:result.message,from:returnTo}});return}navigate(returnTo||'/dashboard',{replace:true})}catch(cause){setError(cause instanceof Error?cause.message:'Inscription impossible.')}finally{setBusy(false)}}
 return <section className="auth-wrap page-wrap"><div className="auth-card"><div className="auth-brand"><span className="brand-mark"><Orbit/></span><span>flex<span className="brand-accent">edu</span></span></div><div className="eyebrow">Votre prochaine étape</div><h1>Créez votre<br/><span className="text-gradient">espace.</span></h1><p className="auth-intro">Un compte suffit pour commencer à construire vos compétences.</p><form onSubmit={form.handleSubmit(submit)} noValidate><label className="field-label">Nom complet<input required maxLength={160} {...form.register('name')} autoComplete="name"/>{form.formState.errors.name&&<small className="field-error">{form.formState.errors.name.message}</small>}</label><label className="field-label">Adresse e-mail<input type="email" {...form.register('email')} autoComplete="email"/>{form.formState.errors.email&&<small className="field-error">{form.formState.errors.email.message}</small>}</label><label className="field-label">Mot de passe<input type="password" {...form.register('password')} autoComplete="new-password"/>{form.formState.errors.password&&<small className="field-error">{form.formState.errors.password.message}</small>}</label><label className="field-label">Confirmer le mot de passe<input type="password" {...form.register('password_confirmation')} autoComplete="new-password"/>{form.formState.errors.password_confirmation&&<small className="field-error">{form.formState.errors.password_confirmation.message}</small>}</label><button className="button button-primary auth-submit" disabled={busy}>{busy?'Création…':'Créer mon compte'} <ArrowRight size={17}/></button>{error&&<p className="form-message" role="alert">{error}</p>}</form><p className="auth-foot">Déjà inscrit ? <Link to="/login" state={location.state}>Se connecter</Link></p></div></section>
}