import { Link } from 'react-router-dom'
import { GraduationCap, UserRoundPlus, Box, Atom, Send, ArrowRight } from 'lucide-react'

const icons = [GraduationCap, UserRoundPlus, Box, Atom, Send]

export function HomePage() {
  return <>
    <section className="reference-home">
      <div className="reference-home-copy">
        <h1>Apprendre sans limites,<br />créer le futur.</h1>
        <div className="reference-icon-row" aria-label="Découvrir FlexEdu">
          {icons.map((Icon, index) => <span className="reference-icon-box" key={index}><Icon size={29} strokeWidth={1.5}/></span>)}
        </div>
        <Link to="/courses" className="reference-home-link">Découvrir les cours <ArrowRight size={16}/></Link>
      </div>
    </section>
    <section className="reference-courses" id="how-it-works">
      <div className="reference-section-heading"><span>FLEXEDU</span><h2>Apprendre, créer, progresser.</h2></div>
      <div className="reference-feature-row">
        <article><span className="reference-icon-box"><GraduationCap size={22} strokeWidth={1.5}/></span><h3>Apprendre</h3><p>Suivez vos cours à votre rythme.</p></article>
        <article><span className="reference-icon-box"><Atom size={22} strokeWidth={1.5}/></span><h3>Pratiquer</h3><p>Validez vos connaissances.</p></article>
        <article><span className="reference-icon-box"><Send size={22} strokeWidth={1.5}/></span><h3>Partager</h3><p>Échangez avec votre communauté.</p></article>
      </div>
    </section>
  </>
}
