import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, Sparkles, BookOpen, ArrowUpRight, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../../lib/api/client'
type Course={id:string;title:string;description?:string|null;level:'beginner'|'intermediate'|'advanced';category:string;teacher?:{name:string};status:string}
type Pagination={page:number;per_page:number;total:number;total_pages:number}
const levelLabel={beginner:'Débutant',intermediate:'Intermédiaire',advanced:'Avancé'}
export function CoursesPage(){
 const [search,setSearch]=useState('');const [level,setLevel]=useState('');const [category,setCategory]=useState('');const [page,setPage]=useState(1)
 const params=new URLSearchParams({page:String(page),per_page:'12'})
 if(search.trim())params.set('search',search.trim())
 if(level)params.set('level',level)
 if(category.trim())params.set('category',category.trim())
 const query=useQuery({queryKey:['courses',search,level,category,page],queryFn:()=>apiRequest<Course[]>('/courses?'+params.toString(),{auth:false})})
 const courses=useMemo(()=>query.data?.data??[],[query.data])
 const pagination=query.data?.meta as Pagination|undefined
 return <section className="page-wrap catalog-page"><div className="eyebrow"><Sparkles size={15}/> Bibliothèque FlexEdu</div><h1>Un nouveau savoir<br/><span className="text-gradient">à portée de main.</span></h1><p className="page-lead">Explorez des cours conçus pour vous faire passer de la curiosité à la maîtrise.</p>
 <div className="catalog-filters"><label className="search-box"><Search size={19}/><input value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}} placeholder="Rechercher un cours…" aria-label="Rechercher un cours"/></label><label className="filter-field"><SlidersHorizontal size={16}/><select value={level} onChange={e=>{setLevel(e.target.value);setPage(1)}} aria-label="Filtrer par niveau"><option value="">Tous les niveaux</option><option value="beginner">Débutant</option><option value="intermediate">Intermédiaire</option><option value="advanced">Avancé</option></select></label><label className="filter-field"><select value={category} onChange={e=>{setCategory(e.target.value);setPage(1)}} aria-label="Filtrer par catégorie"><option value="">Toutes les catégories</option><option value="Dev">Développement</option><option value="Data">Data</option><option value="other">Autre</option></select></label></div>
 {query.isLoading&&<div className="course-grid">{[1,2,3].map(n=><div className="course-skeleton" key={n}/>)}</div>}
 {query.isError&&<div className="state-card"><strong>Le catalogue est momentanément indisponible.</strong><p>Vérifiez que l'API est démarrée, puis réessayez.</p><button className="button button-quiet" onClick={()=>void query.refetch()}>Réessayer</button></div>}
 {!query.isLoading&&!query.isError&&courses.length===0&&<div className="state-card"><BookOpen/><strong>Aucun cours trouvé.</strong><p>Modifiez les filtres ou revenez bientôt.</p><button className="button button-quiet" onClick={()=>{setSearch('');setLevel('');setCategory('');setPage(1)}}>Effacer les filtres</button></div>}
 <div className="course-grid">{courses.map(course=><article className="course-card" key={course.id}><div className="course-card-art"><span>{course.category}</span><BookOpen size={34}/></div><div className="course-card-body"><div className="course-meta"><span>{levelLabel[course.level]}</span><span>FlexEdu</span></div><h2>{course.title}</h2><p>{course.description||'Un parcours pour développer vos compétences étape par étape.'}</p><div className="course-card-bottom"><span>{course.teacher?.name||'Équipe pédagogique'}</span><Link to={'/courses/'+course.id} aria-label={'Découvrir '+course.title}><ArrowUpRight size={18}/></Link></div></div></article>)}</div>
 {pagination&&pagination.total_pages>1&&<nav className="pagination" aria-label="Pagination du catalogue"><span>Page {pagination.page} sur {pagination.total_pages} · {pagination.total} cours</span><div><button className="button button-quiet" disabled={page<=1||query.isFetching} onClick={()=>setPage(value=>Math.max(1,value-1))}><ChevronLeft size={16}/> Précédent</button><button className="button button-quiet" disabled={page>=pagination.total_pages||query.isFetching} onClick={()=>setPage(value=>value+1)}>Suivant <ChevronRight size={16}/></button></div></nav>}
 </section>
}