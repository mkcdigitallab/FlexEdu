import { useTranslation } from 'react-i18next'
export function LanguageToggle(){
 const {i18n}=useTranslation();const current=i18n.language.startsWith('en')?'en':'fr';const next=current==='fr'?'en':'fr'
 function toggle(){localStorage.setItem('flexedu_language',next);void i18n.changeLanguage(next)}
 return <button className="language-toggle" onClick={toggle} aria-label={next==='en'?'Switch language to English':'Passer en français'}>{current.toUpperCase()}</button>
}