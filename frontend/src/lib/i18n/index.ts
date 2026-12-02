import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
const resources={fr:{translation:{nav:{courses:'Explorer les cours',how:'Comment ça marche',login:'Connexion',logout:'Déconnexion'},common:{loading:'Chargement…',retry:'Réessayer'}}},en:{translation:{nav:{courses:'Explore courses',how:'How it works',login:'Sign in',logout:'Sign out'},common:{loading:'Loading…',retry:'Retry'}}}}
void i18n.use(initReactI18next).init({resources,lng:typeof window!=='undefined'?(localStorage.getItem('flexedu_language')||'fr'):'fr',fallbackLng:'fr',interpolation:{escapeValue:false}})
export default i18n