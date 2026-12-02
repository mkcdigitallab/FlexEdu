import { useQuery } from '@tanstack/react-query'
import { Search, Sparkles, BookOpen, ArrowUpRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../../lib/api/client'

type Course = { id: string; title: string; description?: string | null; level: 'beginner' | 'intermediate' | 'advanced'; category: string; teacher?: { name: string }; status: string }
const levelLabel = { beginner: 'Débutant', intermediate: 'Intermédiaire', advanced: 'Avancé' }

export function CoursesPage() {
  const [search, setSearch] = useState('')
  const { data, isLoading, isError } = useQuery({
    queryKey: ['courses', search],
    queryFn: () => apiRequest<Course[]>(`/courses?page=1&per_page=24${search ? `&search=${encodeURIComponent(search)}` : ''}`, { auth: false }),
  })
  const courses = useMemo(() => data?.data ?? [], [data])
  return <section className="page-wrap catalog-page">
    <div className="eyebrow"><Sparkles size={15} /> Bibliothèque FlexEdu</div>
    <h1>Un nouveau savoir<br /><span className="text-gradient">à portée de main.</span></h1>
    <p className="page-lead">Explorez des cours conçus pour vous faire passer de la curiosité à la maîtrise.</p>
    <label className="search-box"><Search size={19} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un cours…" aria-label="Rechercher un cours" /></label>
    {isLoading && <div className="course-grid">{[1,2,3].map(n => <div className="course-skeleton" key={n} />)}</div>}
    {isError && <div className="state-card"><strong>Le catalogue est momentanément indisponible.</strong><p>Vérifiez que l'API est démarrée, puis réessayez.</p></div>}
    {!isLoading && !isError && courses.length === 0 && <div className="state-card"><BookOpen /><strong>Aucun cours pour le moment</strong><p>Essayez une autre recherche ou revenez bientôt.</p></div>}
    <div className="course-grid">{courses.map(course => <article className="course-card" key={course.id}>
      <div className="course-card-art"><span>{course.category}</span><BookOpen size={34} /></div>
      <div className="course-card-body"><div className="course-meta"><span>{levelLabel[course.level]}</span><span>FlexEdu</span></div><h2>{course.title}</h2><p>{course.description || 'Un parcours pour développer vos compétences étape par étape.'}</p><div className="course-card-bottom"><span>{course.teacher?.name || 'Équipe pédagogique'}</span><Link to={`/courses/${course.id}`} aria-label={`Découvrir ${course.title}`}><ArrowUpRight size={18} /></Link></div></div>
    </article>)}</div>
  </section>
}