import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, Play, Sparkles, Video, GraduationCap, Compass, Users, Box, Atom, Send } from 'lucide-react'

const features = [
  { icon: Compass, title: 'Un parcours clair', text: 'Avancez étape par étape, avec une progression qui vous appartient.' },
  { icon: Video, title: 'Des classes vivantes', text: 'Échangez avec vos formateurs et votre groupe en temps réel.' },
  { icon: GraduationCap, title: 'Des acquis concrets', text: 'Leçons, exercices et validations pour mesurer vos progrès.' },
]

const learningIcons = [GraduationCap, Users, Box, Atom, Send]

export function HomePage() {
  return <>
    <section className="hero page-wrap">
      <div className="hero-copy">
        <div className="eyebrow"><Sparkles size={15} /> L'apprentissage en mouvement</div>
        <h1>Apprendre sans limites,<br />créer le futur.</h1>
        <p>Des cours structurés, des échanges en direct et un espace pour apprendre à votre rythme. Tout ce qu'il faut pour aller plus loin.</p>
        <div className="hero-actions">
          <Link className="button button-primary" to="/courses">Explorer les cours <ArrowRight size={17} /></Link>
          <a className="button button-quiet" href="#how-it-works"><Play size={16} /> Découvrir FlexEdu</a>
        </div>
        <div className="hero-icon-row" aria-label="Apprendre, échanger, créer et explorer">
          {learningIcons.map((Icon, index) => <span className="hero-icon-badge" key={index}><Icon size={25} strokeWidth={1.5} /></span>)}
        </div>
      </div>
      <motion.div className="hero-art-panel" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7, ease: 'easeOut' }} aria-hidden="true">
        <div className="hero-art-orbit" />
        <div className="hero-art-core"><GraduationCap size={58} strokeWidth={1.2} /></div>
        <span className="hero-art-caption">LE SAVOIR EN MOUVEMENT</span>
      </motion.div>
    </section>
    <section className="feature-section page-wrap" id="how-it-works">
      <div className="section-heading">
        <div><div className="eyebrow">Une expérience pensée pour avancer</div><h2>Apprendre ne devrait<br />jamais être un parcours flou.</h2></div>
        <p>FlexEdu rassemble les ressources, les personnes et les outils dont vous avez besoin pour construire vos compétences.</p>
      </div>
      <div className="feature-grid">
        {features.map(({ icon: Icon, title, text }, index) => <motion.article className="feature-card" key={title} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .1 }}>
          <span className="feature-icon"><Icon size={21} strokeWidth={1.5} /></span><h3>{title}</h3><p>{text}</p><span className="feature-index">0{index + 1}</span>
        </motion.article>)}
      </div>
    </section>
    <section className="live-banner page-wrap">
      <div><div className="eyebrow"><span className="live-dot" /> Apprendre ensemble</div><h2>Une vraie salle de classe.<br />Depuis votre écran.</h2><p>Participez aux sessions en direct, posez vos questions et partagez vos idées dans un espace conçu pour apprendre sereinement.</p><Link to="/courses" className="button button-primary">Trouver un cours <ArrowRight size={17} /></Link></div>
      <div className="live-visual"><div className="live-screen"><div className="screen-top"><span /><span /><span /></div><div className="screen-content"><div className="screen-avatar">F</div><div className="screen-lines"><i /><i /><i /></div></div><div className="screen-controls"><span /><span /><span /><span /></div></div><div className="live-tag">LIVE · CLASSE INTERACTIVE</div></div>
    </section>
  </>
}
