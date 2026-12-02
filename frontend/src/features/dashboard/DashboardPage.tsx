import { Link } from 'react-router-dom'
import { ArrowUpRight, BookOpen, CalendarDays, Sparkles } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'

export function DashboardPage() {
  const { user } = useAuth()
  return <section className="page-wrap catalog-page"><div className="eyebrow"><Sparkles size={15} /> Votre espace</div><h1>Bonjour {user?.name?.split(' ')[0] || 'et bienvenue'}.</h1><p className="page-lead">Votre parcours reprend ici. Chaque petite étape compte.</p><div className="feature-grid dashboard-grid"><article className="feature-card"><span className="feature-icon"><BookOpen /></span><h3>Mes cours</h3><p>Retrouvez vos formations et poursuivez vos leçons.</p><Link className="button button-quiet" to="/my-courses">Voir mes cours <ArrowUpRight size={16} /></Link></article><article className="feature-card"><span className="feature-icon"><CalendarDays /></span><h3>Prochains lives</h3><p>Les prochaines classes en direct apparaîtront ici.</p><span className="feature-index">À VENIR</span></article><article className="feature-card"><span className="feature-icon"><Sparkles /></span><h3>Votre progression</h3><p>Vos étapes terminées formeront bientôt votre constellation.</p><span className="feature-index">ORBIT</span></article></div></section>
}