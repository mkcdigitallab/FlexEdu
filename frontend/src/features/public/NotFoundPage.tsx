import { Link } from 'react-router-dom'
export function NotFoundPage() {
  return <section className="page-wrap state-page"><span className="eyebrow">Erreur 404</span><h1>Cette page a quitté<br /><span className="text-gradient">son orbite.</span></h1><p>Le lien est peut-être ancien ou la page a été déplacée.</p><Link className="button button-primary" to="/">Revenir à l'accueil</Link></section>
}