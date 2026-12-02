import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { z } from 'zod'
import { ArrowRight, Orbit, Eye, EyeOff } from 'lucide-react'
import { useAuth } from './AuthContext'
import { ApiError } from '../../lib/api/client'
import { loginSchema } from './auth.schemas'
import { getSafeReturnPath } from './returnPath'
type LoginValues=z.infer<typeof loginSchema>
export function LoginPage(){
 const {signIn}=useAuth();const location=useLocation();const navigate=useNavigate();const [visible,setVisible]=useState(false);const [message,setMessage]=useState((location.state as {reason?:string}|null)?.reason||'');const [busy,setBusy]=useState(false)
 const returnTo=getSafeReturnPath(location.state)
 const form=useForm<LoginValues>({resolver:zodResolver(loginSchema),defaultValues:{email:'',password:''}})
 async function submit(values:LoginValues){setMessage('');setBusy(true);try{const result=await signIn(values.email,values.password);const user=result.user;if((result.verification_required??true)&&!user.email_verified){navigate('/verify-email',{replace:true,state:{from:returnTo}});return}navigate(returnTo||(user.role==='teacher'?'/teacher':user.role==='admin'?'/admin':'/dashboard'),{replace:true})}catch(error){setMessage(error instanceof ApiError&&error.requestId?error.message+' (Référence : '+error.requestId+')':error instanceof Error?error.message:'Connexion impossible.')}finally{setBusy(false)}}
 return <section className="reference-login-wrap">
  <div className="reference-login-card">
   <h1>Connexion</h1>
   <form onSubmit={form.handleSubmit(submit)} noValidate>
    <label className="reference-field">Adresse e-mail<input type="email" autoComplete="email" {...form.register('email')} aria-invalid={!!form.formState.errors.email}/>{form.formState.errors.email&&<small className="field-error">{form.formState.errors.email.message}</small>}</label>
    <label className="reference-field">Mot de passe<span className="password-field"><input type={visible?'text':'password'} autoComplete="current-password" {...form.register('password')} aria-invalid={!!form.formState.errors.password}/><button type="button" aria-label={visible?'Masquer le mot de passe':'Afficher le mot de passe'} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={16}/>:<Eye size={16}/>}</button></span>{form.formState.errors.password&&<small className="field-error">{form.formState.errors.password.message}</small>}</label>
    <div className="forgot-row"><Link to="/forgot-password">Mot de passe oublié ?</Link></div>
    <button className="button button-primary auth-submit" disabled={busy}>{busy?'Connexion…':'Se connecter'}</button>
    {message&&<p className="form-message" role="alert">{message}</p>}
   </form>
   <p className="auth-foot">Pas encore de compte ? <Link to="/register" state={location.state}>Créer un compte</Link></p>
  </div>
 </section>
}
