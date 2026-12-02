import { apiRequest } from '../../../lib/api/client'
import type { EngagementEnvelope } from './protocol'

export async function persistEngagementEvent(liveSessionId:string,event:EngagementEnvelope):Promise<boolean>{
 try{await apiRequest('/live-sessions/'+liveSessionId+'/engagement/events',{method:'POST',body:event});return true}catch{return false}
}
export async function getLiveEngagementReport(liveSessionId:string){
 return apiRequest('/live-sessions/'+liveSessionId+'/engagement/report')
}
export async function exportLiveEngagementReport(liveSessionId:string){
 return apiRequest<{download_url:string}>('/live-sessions/'+liveSessionId+'/engagement/export')
}
