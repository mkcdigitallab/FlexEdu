import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, GraduationCap, LockKeyhole, RadioTower } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiRequest } from '../../lib/api/client'
import { useAuth } from '../auth/AuthContext'
type Course={id:string;title:string;description:string|null;level:'beginner'|'intermediate'|'advanced';category:string;status:string;teacher?:{id:string;name:string}}
const levels={beginner:'Débutant',intermediate:'Intermédiaire',advanced:'Avancé'}
export function CourseDetailPage(){
 const {courseId=''}=useParams();const {user}=useAuth();const navigate=useNavigate();const qc=useQueryClient()
 const query=useQuery({queryKey:['course',courseId],queryFn:()=>apiRequest<Course>(`/courses/${courseId}`,{auth:false})})
 const myEnrollments=useQuery({queryKey:['my-courses',user?.id],queryFn:()=>apiRequest<{id:string;status:'active'|'completed'|'cancelled';course:{id:string}}[]>('/enrollments/me'),enabled:user?.role==='learner'})
 const enrollment=useMutation({mutationFn:()=>apiRequest(`/enrollments/${courseId}`,{method:'POST'}),onSuccess:()=>{void qc.invalidateQueries({queryKey:['my-courses']});void qc.invalidateQueries({queryKey:['my-live-sessions']});navigate('/my-courses')}})
 const course=query.data?.data
 const existingEnrollment=myEnrollments.data?.data.find(item=>item.course.id===courseId)
 let enrollmentAction=null
 if(user?.role==='learner'){
  if(myEnrollments.isLoading) enrollmentAction=<button type="button" className="button button-primary" disabled>Vérification…</button>
  else if(myEnrollments.isError) enrollmentAction=<button type="button" className="button button-primary" disabled>Inscription indisponible</button>
  else if(existingEnrollment&&existingEnrollment.status!=='cancelled') enrollmentAction=<Link className="button button-primary" to={`/learn/${courseId}`}>{existingEnrollment.status==='completed'?'Revoir le cours':'Accéder au cours'} <ArrowRight size={17}/></Link>
  else enrollmentAction=<button type="button" className="button button-primary" onClick={()=>enrollment.mutate()} disabled={enrollment.isPending}>{enrollment.isPending?'Inscription…':existingEnrollment?'Se réinscrire':'Rejoindre ce cours'} <ArrowRight size={17}/></button>
 }
 if(query.isLoading)return <section className="page-wrap catalog-page"><div className="course-skeleton"/></section>
 if(query.isError||!course)return <section className="page-wrap state-page"><h1>Ce cours est introuvable.</h1><Link to="/courses" className="button button-primary">Retour au catalogue</Link></section>
 return <section className="page-wrap catalog-page"><Link to="/courses" className="eyebrow"><ArrowLeft size={15}/> Retour au catalogue</Link><div className="detail-hero"><div><div className="course-meta"><span>{course.category}</span><span>{levels[course.level]}</span></div><h1>{course.title}</h1><p className="page-lead">{course.description||'Un parcours pour développer vos compétences étape par étape.'}</p><p className="detail-teacher"><GraduationCap size={17}/> {course.teacher?.name||'Équipe pédagogique'}</p>{user?.role==='learner'?enrollmentAction:!user?<button className="button button-primary" onClick={()=>navigate('/login',{state:{from:`/courses/${courseId}`}})}>Se connecter pour rejoindre <ArrowRight size={17}/></button>:<span className="status-pill">Espace formateur</span>}{enrollment.isError&&<p className="form-message" role="alert">{enrollment.error instanceof Error?enrollment.error.message:'Inscription impossible.'}</p>}{myEnrollments.isError&&<p className="form-message" role="alert">{myEnrollments.error instanceof Error?myEnrollments.error.message:'Impossible de vérifier votre inscription.'}</p>}</div><aside className="detail-aside"><span className="detail-aside-icon"><BookOpen size={28}/></span><h2>Votre prochain parcours</h2><p>Retrouvez les leçons, suivez votre progression et avancez à votre rythme.</p><div className="detail-benefit"><CheckCircle2 size={17}/> Accès à votre espace de cours</div><div className="detail-benefit"><RadioTower size={17}/> Lives du formateur dans Mes cours</div><div className="detail-benefit"><LockKeyhole size={17}/> Contenu réservé aux inscrits</div></aside></div></section>
}