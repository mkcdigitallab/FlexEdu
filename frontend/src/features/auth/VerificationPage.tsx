import { useEffect, useState } from 'react'
import { useLocation, Link } from 'react-router-dom'
import { CheckCircle2, Mail, Orbit } from 'lucide-react'
import { apiRequest } from '../../lib/api/client'
import { useAuth } from './AuthContext'
import { getSafeReturnPath } from './returnPath'
export function VerificationPage(){
 const location=useLocation();const {user}=useAuth();const token=new URLSearchParams(location.search).get('token')
 const returnTo=getSafeReturnPath(location.state)
 const [message,setMessage]=useState((location.state as {notice?:string}|null)?.notice||'Consultez votre boîte mail pour trouver le lien de vérification.');const [busy,setBusy]=useState(false);const [done,setDone]=useState(false)
 useEffect(()=>{if(!token)return;let active=true;void apiRequest('/auth/email/verify',{method:'POST',auth:false,body:{token}}).then(()=>{if(active){setDone(true);setMessage('Votre adresse e-mail est maintenant vérifiée.')}}).catch(error=>{if(active)setMessage(error instanceof Error?error.message:'Lien de vérification invalide.')});return()=>{active=false}},[token])
 async function resend(){setBusy(true);try{const result=await apiRequest<{message:string}>('/auth/email/verification-notification',{method:'POST'});setMessage(result.data.message)}catch(error){setMessage(error instanceof Error?error.message:'Envoi impossible.')}finally{setBusy(false)}}
 return <section className="auth-wrap page-wrap"><div className="auth-card"><div className="auth-brand"><span className="brand-mark"><Orbit/></span><span>flex<span className="brand-accent">edu</span></span></div><span className="feature-icon">{done?<CheckCircle2/>:<Mail/>}</span><h1>{done?'Adresse vérifiée.':'Vérifiez votre e-mail.'}</h1><p className="auth-intro">{message}</p>{user&&!user.email_verified&&!done&&<button className="button button-primary auth-submit" onClick={resend} disabled={busy}>{busy?'Envoi…':'Renvoyer le lien'}</button>}<p className="auth-foot"><Link to={done&&returnTo&&user?returnTo:'/login'} state={returnTo&&!user?{from:returnTo}:undefined}>{done&&returnTo&&user?'Continuer':'Retour à la connexion'}</Link></p></div></section>
}