import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight, BookOpen, Plus, RadioTower, Users, GraduationCap, Sparkles, Layers3, Archive } from 'lucide-react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../../lib/api/client'
type Course={id:string;title:string;status:'draft'|'published'|'archived';category:string}
export function TeacherDashboard(){
 const query=useQuery({queryKey:['teacher-courses'],queryFn:()=>apiRequest<Course[]>('/courses/mine?page=1&per_page=50')});const courses=query.data?.data??[]
 const published=courses.filter(course=>course.status==='published').length
 const drafts=courses.filter(course=>course.status==='draft').length
 const archived=courses.filter(course=>course.status==='archived').length
 return <section className="page-wrap catalog-page teacher-dashboard">
  <div className="dashboard-welcome"><div><div className="eyebrow"><Sparkles size={15}/> STUDIO FORMATEUR <span className="eyebrow-pulse"/></div><h1>Votre espace<br/><span className="text-gradient">de transmission.</span></h1><p className="page-lead">Transformez votre expertise en expériences qui font grandir.</p></div><Link className="button button-primary create-course-cta" to="/teacher/courses/new"><Plus size={17}/> Créer un cours <ArrowUpRight size={15}/></Link></div>
  <div className="bento-grid teacher-bento">
   <article className="bento-card bento-stat bento-gold"><span className="bento-icon"><BookOpen/></span><span className="bento-kicker">VOTRE BIBLIOTHÈQUE</span><strong className="stat-number">{courses.length.toString().padStart(2,'0')}</strong><h3>Formations créées</h3><p>Vos contenus pédagogiques.</p></article>
   <article className="bento-card bento-stat"><span className="bento-icon emerald"><GraduationCap/></span><span className="bento-kicker">EN LIGNE</span><strong className="stat-number">{published.toString().padStart(2,'0')}</strong><h3>Cours publiés</h3><p>Accessibles aux apprenants.</p></article>
   <article className="bento-card bento-stat"><span className="bento-icon"><Layers3/></span><span className="bento-kicker">EN PRÉPARATION</span><strong className="stat-number">{drafts.toString().padStart(2,'0')}</strong><h3>Brouillons</h3><p>À finaliser avant publication.</p></article>
   <article className="bento-card bento-stat"><span className="bento-icon"><Archive/></span><span className="bento-kicker">ARCHIVES</span><strong className="stat-number">{archived.toString().padStart(2,'0')}</strong><h3>Cours archivés</h3><p>Vos anciennes formations.</p></article>
   <article className="bento-card bento-live teacher-live-tile"><div className="bento-card-top"><span className="bento-icon emerald"><RadioTower/></span><span className="bento-kicker">CLASSES VIRTUELLES</span></div><h2>Le direct donne vie au savoir.</h2><p>Planifiez vos sessions, retrouvez vos salles et animez vos classes en temps réel.</p><Link className="button button-emerald" to="/teacher/lives">Gérer les lives <ArrowUpRight size={16}/></Link><span className="bento-watermark">LIVE</span></article>
   <article className="bento-card bento-explore teacher-people"><div className="bento-card-top"><span className="bento-icon"><Users/></span><span className="bento-kicker">COMMUNAUTÉ</span></div><h2>Vos apprenants</h2><p>Le suivi détaillé sera enrichi dans la prochaine phase.</p></article>
  </div>
  <div className="section-heading course-section-heading"><div><div className="eyebrow"><BookOpen size={14}/> CONTENUS PÉDAGOGIQUES</div><h2>Vos cours</h2></div><Link to="/teacher/courses/new" className="bento-link">Nouvelle formation <Plus size={16}/></Link></div>
  {query.isLoading&&<p>Chargement des cours…</p>}{query.isError&&<div className="state-card">Impossible de charger vos cours.</div>}
  <div className="course-grid">{courses.map(course=><article className="course-card" key={course.id}><div className="course-card-art"><span>{course.category}</span><BookOpen size={32}/></div><div className="course-card-body"><div className="course-meta"><span>{course.status}</span></div><h2>{course.title}</h2><div className="course-card-bottom"><span>Construire le programme</span><Link to={`/teacher/courses/${course.id}`} aria-label={`Gérer ${course.title}`}><ArrowUpRight/></Link></div></div></article>)}</div>
 </section>
}