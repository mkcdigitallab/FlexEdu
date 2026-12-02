import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ShieldCheck, Users, BookOpen, Activity, Search, UserCheck, ArrowUpRight, SlidersHorizontal } from 'lucide-react'
import { apiRequest } from '../../lib/api/client'
type Role='admin'|'teacher'|'learner'
type UserRow={id:string;name:string;email:string;role:Role;is_active:boolean}
export function AdminDashboard(){
 const [search,setSearch]=useState('');const qc=useQueryClient()
 const query=useQuery({queryKey:['admin-users',search],queryFn:()=>apiRequest<UserRow[]>(`/users?page=1&per_page=20${search?`&search=${encodeURIComponent(search)}`:''}`)})
 const roleMutation=useMutation({mutationFn:({id,role}:{id:string;role:Role})=>apiRequest(`/users/${id}/role`,{method:'PATCH',body:{role}}),onSuccess:()=>void qc.invalidateQueries({queryKey:['admin-users']})})
 const activeMutation=useMutation({mutationFn:({id,is_active}:{id:string;is_active:boolean})=>apiRequest(`/users/${id}/active`,{method:'PATCH',body:{is_active}}),onSuccess:()=>void qc.invalidateQueries({queryKey:['admin-users']})})
 const users=query.data?.data??[]
 return <section className="page-wrap catalog-page admin-dashboard">
  <div className="dashboard-welcome"><div><div className="eyebrow"><ShieldCheck size={15}/> CENTRE DE CONTRÔLE <span className="eyebrow-pulse"/></div><h1>Vue d'ensemble<span className="title-period">.</span></h1><p className="page-lead">Pilotez votre plateforme, vos accès et votre communauté depuis un seul espace.</p></div><div className="dashboard-date"><span>CONSOLE</span><strong>ADMIN <ShieldCheck size={15}/></strong></div></div>
  <div className="bento-grid admin-bento">
   <article className="bento-card bento-stat bento-gold"><span className="bento-icon"><Users/></span><span className="bento-kicker">COMMUNAUTÉ</span><strong className="stat-number">{users.length.toString().padStart(2,'0')}</strong><h3>Comptes affichés</h3><p>Utilisateurs sur la première page.</p></article>
   <article className="bento-card bento-stat"><span className="bento-icon emerald"><BookOpen/></span><span className="bento-kicker">FORMATIONS</span><strong className="stat-number">01</strong><h3>Catalogue pédagogique</h3><p>Les cours sont gérés par leurs formateurs.</p></article>
   <article className="bento-card bento-stat"><span className="bento-icon emerald"><Activity/></span><span className="bento-kicker">SYSTÈME</span><strong className="stat-number"><Activity size={34}/></strong><h3>Activité & sécurité</h3><p>Les journaux détaillés restent côté API.</p></article>
   <article className="bento-card bento-stat"><span className="bento-icon"><ShieldCheck/></span><span className="bento-kicker">AUTORISATIONS</span><strong className="stat-number">03</strong><h3>Rôles disponibles</h3><p>Apprenant, formateur et administrateur.</p></article>
  </div>
  <section className="admin-users-panel">
   <div className="panel-heading"><div><div className="eyebrow"><UserCheck size={14}/> GESTION DES ACCÈS</div><h2>Gestion des utilisateurs</h2><p>Administrez les rôles et les accès de votre communauté.</p></div><span className="panel-count">{users.length} affichés</span></div>
   <div className="admin-toolbar"><label className="search-box"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rechercher par nom ou e-mail" aria-label="Rechercher un utilisateur"/></label><span className="toolbar-hint"><SlidersHorizontal size={14}/> FILTRES EN DIRECT</span></div>
   {query.isLoading&&<p>Chargement…</p>}{query.isError&&<div className="state-card">Impossible de charger les utilisateurs.</div>}
   <div className="admin-list admin-table">{users.map(person=><div className="admin-row" key={person.id}><div className="admin-person"><span className="person-avatar">{person.name.slice(0,1).toUpperCase()}</span><div><strong>{person.name}</strong><span>{person.email}</span></div></div><select aria-label={`Rôle de ${person.name}`} value={person.role} onChange={e=>roleMutation.mutate({id:person.id,role:e.target.value as Role})}><option value="learner">Apprenant</option><option value="teacher">Formateur</option><option value="admin">Administrateur</option></select><span className={person.is_active?'active-state':'inactive-state'}><i/> {person.is_active?'Actif':'Désactivé'}</span><button className="button button-quiet" onClick={()=>activeMutation.mutate({id:person.id,is_active:!person.is_active})}>{person.is_active?'Désactiver':'Activer'} <ArrowUpRight size={14}/></button></div>)}</div>
   {(roleMutation.isError||activeMutation.isError)&&<p className="form-message" role="alert">La modification n’a pas abouti.</p>}
  </section>
 </section>
}