import { useRegisterSW } from 'virtual:pwa-register/react'
export function PWAUpdatePrompt(){
 const {needRefresh:[needRefresh,setNeedRefresh],offlineReady:[offlineReady,setOfflineReady],updateServiceWorker}=useRegisterSW()
 if(!needRefresh&&!offlineReady)return null
 return <aside className="pwa-update" role="status" aria-live="polite"><p>{needRefresh?'Une mise à jour de FlexEdu est prête. Vous pouvez l’installer quand votre séance est terminée.':'FlexEdu est prêt à fonctionner hors ligne pour les pages déjà visitées.'}</p><div>{needRefresh&&<button className="button button-primary" onClick={()=>void updateServiceWorker(true)}>Mettre à jour</button>}<button className="button button-quiet" onClick={()=>{setNeedRefresh(false);setOfflineReady(false)}}>Plus tard</button></div></aside>
}