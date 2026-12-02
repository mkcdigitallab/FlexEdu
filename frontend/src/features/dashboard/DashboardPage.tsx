import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Clock3, Sparkles, Award, Settings, Compass, Zap } from 'lucide-react'
import { apiRequest } from '../../lib/api/client'
import { useAuth } from '../auth/AuthContext'
type LiveSession={id:string;title:string;starts_at:string;status:'scheduled'|'live'|'ended'|'cancelled';access_mode:'course'|'public'|'public_waiting';course?:{title:string}}
const accessLabels={course:'Élèves inscrits',public:'Lien public',public_waiting:'Lien public · salle d’attente'}
export function DashboardPage(){
 const {user}=useAuth()
 const livesQuery=useQuery({queryKey:['my-live-sessions'],queryFn:()=>apiRequest<LiveSession[]>('/live-sessions/mine'),refetchInterval:30_000,retry:false})
 const sessions=(livesQuery.data?.data??[]).filter(live=>live.status==='live'||live.status==='scheduled').sort((a,b)=>a.status===b.status?Date.parse(a.starts_at)-Date.parse(b.starts_at):a.status==='live'?-1:1)
 const nextSession=sessions[0]
 return <section className="page-wrap catalog-page dashboard-page">
  <div className="dashboard-welcome">
   <div><div className="eyebrow"><Sparkles size={15}/> ESPACE APPRENANT <span className="eyebrow-pulse"/></div>
    <h1>Bonjour {user?.name?.split(' ')[0]||'et bienvenue'}<span className="title-period">.</span></h1>
    <p className="page-lead">Votre prochain niveau commence ici. Continuez à apprendre, à pratiquer et à progresser.</p>
   </div>
   <div className="dashboard-date"><span>VOTRE ESPACE</span><strong>FlexEdu <Zap size={15}/></strong></div>
  </div>
  <div className="bento-grid learner-bento">
   <article className="bento-card bento-feature bento-gold"><div className="bento-card-top"><span className="bento-icon"><BookOpen/></span><span className="bento-kicker">01 / APPRENTISSAGE</span></div><div><p className="bento-overline">VOTRE BIBLIOTHÈQUE</p><h2>Mes cours</h2><p>Retrouvez vos formations et reprenez exactement là où vous vous êtes arrêté.</p><Link className="button button-primary" to="/my-courses">Explorer mes cours <ArrowUpRight size={16}/></Link></div><span className="bento-watermark">01</span></article>
   <article className="bento-card bento-live"><div className="bento-card-top"><span className="bento-icon emerald"><CalendarDays/></span><span className="bento-kicker">02 / EN DIRECT</span></div><p className="bento-overline">VOTRE AGENDA</p><h2>Prochains lives</h2>{livesQuery.isLoading?<p>Recherche des séances de vos cours…</p>:livesQuery.isError?<><p>Impossible de charger les prochains lives.</p><Link to="/my-courses">Réessayer <ArrowRight size={15}/></Link></>:nextSession?<><p className="dashboard-live-title">{nextSession.title}</p><p>{nextSession.course?.title||'Votre cours'} · <Clock3 size={13}/> {new Date(nextSession.starts_at).toLocaleString('fr-FR',{dateStyle:'medium',timeStyle:'short'})} · {accessLabels[nextSession.access_mode]}</p>{nextSession.status==='live'?<Link className="button button-emerald" to={`/live/${nextSession.id}`}>Rejoindre maintenant <ArrowRight size={16}/></Link>:<Link to="/my-courses">Voir les séances <ArrowRight size={15}/></Link>}</>:<><p>Vos prochaines classes apparaîtront ici. Explorez les formations et rejoignez une communauté qui apprend ensemble.</p><Link to="/courses">Explorer les cours <ArrowRight size={15}/></Link></>}</article>
   <article className="bento-card bento-compact"><div className="bento-card-top"><span className="bento-icon emerald"><Award/></span><span className="bento-kicker">03 / RÉUSSITES</span></div><h2>Mes certificats</h2><p>Vos réussites et attestations de parcours, réunies au même endroit.</p><Link to="/certificates" className="bento-link">Voir mes certificats <ArrowUpRight size={16}/></Link></article>
   <article className="bento-card bento-compact"><div className="bento-card-top"><span className="bento-icon"><Settings/></span><span className="bento-kicker">04 / PROFIL</span></div><h2>Mon compte</h2><p>Gérez vos informations personnelles et vos sessions actives.</p><Link to="/settings" className="bento-link">Paramètres <ArrowUpRight size={16}/></Link></article>
   <article className="bento-card bento-explore"><div className="bento-card-top"><span className="bento-icon"><Compass/></span><span className="bento-kicker">DÉCOUVERTE</span></div><h2>Un nouveau savoir à portée de main.</h2><p>Parcourez le catalogue et trouvez votre prochaine compétence.</p><Link className="button button-quiet" to="/courses">Découvrir le catalogue <ArrowRight size={16}/></Link><div className="geo-orbit" aria-hidden="true"/></article>
  </div>
 </section>
}