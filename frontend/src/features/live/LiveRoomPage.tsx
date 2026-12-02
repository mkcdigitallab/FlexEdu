import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { Room, RoomEvent, Track, type Participant, type RemoteParticipant } from 'livekit-client'
import { Camera, CameraOff, Headphones, LayoutGrid, Maximize2, Mic, MicOff, MonitorUp, MessageCircle, Pin, Presentation, Search, Settings2, Smile, PhoneOff, ShieldCheck, Users, Send } from 'lucide-react'
import { apiRequest } from '../../lib/api/client'
import { useAuth } from '../auth/AuthContext'
import { LiveEngagementPanel } from './LiveEngagementPanel'
import { LivePrejoinCard, type LiveDeviceSelection, type LiveSessionSummary } from './LivePrejoinCard'
import { createLiveRoomEvent, parseLiveRoomEvent, type LiveRoomEventPayload } from './roomProtocol'

type JoinPayload={token:string;server_url:string;can_publish:boolean;session:LiveSessionSummary}
type LiveMessage={id:string;type:'chat'|'reaction'|'hand';author:string;text:string;createdAt:string}
type ScreenRequest={identity:string;name:string}
type RoomLayout='gallery'|'speaker'|'presentation'|'cinema'
type SidePanel='chat'|'people'|'qa'|'notes'
type LiveQuestion={id:string;text:string;author:string;votes:number;resolved:boolean}
function AudioOutput({participant}:{participant:Participant}){
 const ref=useRef<HTMLAudioElement>(null);const track=participant.getTrackPublication(Track.Source.Microphone)?.track
 useEffect(()=>{const node=ref.current;if(!track||!node)return;track.attach(node);return()=>{track.detach(node)}},[track])
 return <audio ref={ref} autoPlay muted={participant.isLocal}/>
}
function MediaTile({participant,source=Track.Source.Camera,revision}:{participant:Participant;source?:Track.Source;revision:number}){
 const ref=useRef<HTMLVideoElement>(null);const publication=participant.getTrackPublication(source);const track=publication?.track
 useEffect(()=>{const node=ref.current;if(!track||!node)return;track.attach(node);return()=>{track.detach(node)}},[track,revision])
 if(!track){
  if(source!==Track.Source.Camera)return null
  const name=participant.name||participant.identity
  const initials=name.trim().split(/\s+/).slice(0,2).map(part=>part.charAt(0).toUpperCase()).join('')
  const microphone=participant.getTrackPublication(Track.Source.Microphone)
  let role='PARTICIPANT'
  try{
   const metadata=JSON.parse(participant.metadata||'{}') as {role?:string}
   if(metadata.role==='teacher'||metadata.role==='admin')role='FORMATEUR'
   else if(metadata.role==='learner')role='APPRENANT'
  }catch{
   role=participant.isLocal?'VOUS':'PARTICIPANT'
  }
  const quality=participant.connectionQuality.toString()
  return <div className={participant.isSpeaking?'live-tile live-participant-card is-speaking':'live-tile live-participant-card'} role="group" aria-label={`${name}, caméra désactivée`}>
   <div className="live-tile-top"><span className="live-tile-role">{role}</span><span className={`live-tile-connection quality-${quality}`}><i/>{quality==='lost'?'Connexion perdue':quality==='poor'?'Connexion faible':'Connecté'}</span></div>
   <div className="live-participant-orbit" aria-hidden="true"><span className="participant-orbit-ring orbit-ring-one"/><span className="participant-orbit-ring orbit-ring-two"/><span className="participant-orbit-ring orbit-ring-three"/><span className="participant-initials">{initials||'?'}</span></div>
   <div className="live-tile-footer"><strong>{name}{participant.isLocal?' · Vous':''}</strong><div><span><CameraOff size={13}/> Caméra coupée</span><span>{microphone&&!microphone.isMuted?<Mic size={13}/>:<MicOff size={13}/>} Micro {microphone&&!microphone.isMuted?'actif':'coupé'}</span></div></div>
  </div>
 }
 const quality=participant.connectionQuality.toString()
 const microphone=participant.getTrackPublication(Track.Source.Microphone)
 return <div className={`${source===Track.Source.ScreenShare?'live-tile live-share-tile':'live-tile'}${participant.isSpeaking?' is-speaking':''}`}><video ref={ref} autoPlay playsInline muted={participant.isLocal}/><div className="live-video-label"><strong>{participant.name||participant.identity}{participant.isLocal?' · Vous':''}{source===Track.Source.ScreenShare?' · Partage d’écran':''}</strong>{source===Track.Source.Camera&&<span className={`live-video-quality quality-${quality}`}><i/>{quality==='poor'?'Connexion faible':quality==='lost'?'Connexion perdue':quality==='excellent'?'Bonne connexion':'Connecté'} · Micro {microphone&&!microphone.isMuted?'actif':'coupé'}</span>}</div></div>
}
export function LiveRoomPage(){
 const {id=''}=useParams();const {user}=useAuth();const [room,setRoom]=useState<Room|null>(null);const [joining,setJoining]=useState(false);const [joined,setJoined]=useState(false);const [waiting,setWaiting]=useState(false);const [error,setError]=useState('');const [mic,setMic]=useState(false);const [camera,setCamera]=useState(false);const [shareAllowed,setShareAllowed]=useState(false);const [sharing,setSharing]=useState(false);const [sharePending,setSharePending]=useState(false);const [engagementConsent,setEngagementConsent]=useState(false);const [requests,setRequests]=useState<ScreenRequest[]>([]);const [messages,setMessages]=useState<LiveMessage[]>([]);const [draft,setDraft]=useState('');const [questionDraft,setQuestionDraft]=useState('');const [questions,setQuestions]=useState<LiveQuestion[]>([]);const [votedQuestions,setVotedQuestions]=useState<string[]>([]);const [notes,setNotes]=useState('');const [revision,setRevision]=useState(0);const [recording,setRecording]=useState(false); const [panel,setPanel]=useState<SidePanel>('people');const [session,setSession]=useState<LiveSessionSummary>();const [deviceSelection,setDeviceSelection]=useState<LiveDeviceSelection>({microphoneId:'',cameraId:'',speakerId:''});const [deviceOptions,setDeviceOptions]=useState<MediaDeviceInfo[]>([]);const [deviceMenuOpen,setDeviceMenuOpen]=useState(false);const [layout,setLayout]=useState<RoomLayout>('gallery');const [spotlight,setSpotlight]=useState<string|null>(null);const [pinnedIdentity,setPinnedIdentity]=useState<string|null>(null);const [participantFilter,setParticipantFilter]=useState('');const [showReactions,setShowReactions]=useState(false);const [connectionState,setConnectionState]=useState<'connected'|'reconnecting'|'disconnected'>('connected');const handledEvents=useRef(new Set<string>());const chatSendTimes=useRef<number[]>([])
 const canManage=user?.role==='teacher'||user?.role==='admin'
 const sidePanelRef=useRef<HTMLElement>(null)
 const openPanel=useCallback((next:SidePanel)=>{setPanel(next);if(window.matchMedia('(max-width: 680px)').matches)sidePanelRef.current?.scrollIntoView({behavior:'smooth',block:'start'})},[])
 const participants=room?[room.localParticipant,...Array.from(room.remoteParticipants.values())]:[]
 const inviteToken=new URLSearchParams(window.location.search).get('invite')||undefined
 const rememberEvent=useCallback((eventId:string)=>{handledEvents.current.add(eventId);if(handledEvents.current.size>500){const oldest=handledEvents.current.values().next().value;if(oldest)handledEvents.current.delete(oldest)}},[])
 useEffect(()=>{
  if(!room)return
  const update=()=>setRevision(value=>value+1)
  const onReconnecting=()=>setConnectionState('reconnecting')
  const onReconnected=()=>setConnectionState('connected')
  const onDisconnected=()=>setConnectionState('disconnected')
  const onData=(payload:Uint8Array,participant?:RemoteParticipant,_kind?:unknown,topic?:string)=>{
   if(topic!=='forma-live-control'&&topic!=='forma-chat')return
   const event=parseLiveRoomEvent(payload)
   if(!event||handledEvents.current.has(event.id))return
   if((topic==='forma-chat')!==(event.type==='chat.message'||event.type==='reaction'))return
   rememberEvent(event.id)
   if(event.type==='chat.message'||event.type==='reaction'){
    const message:LiveMessage={id:event.id,type:event.type==='chat.message'?'chat':'reaction',author:participant?.name||'Participant',text:event.type==='chat.message'?event.payload.text:event.payload.emoji,createdAt:event.ts}
    setMessages(current=>[...current.slice(-99),message])
    return
   }
   if(!participant)return
   if(event.type==='qa.question'){
    setQuestions(current=>current.some(question=>question.id===event.payload.question_id)?current:[...current.slice(-99),{id:event.payload.question_id,text:event.payload.text,author:participant.name||'Participant',votes:0,resolved:false}])
    return
   }
   if(event.type==='qa.vote'){
    setQuestions(current=>current.map(question=>question.id===event.payload.question_id?{...question,votes:question.votes+1}:question))
    return
   }
   if(event.type==='qa.resolve'){
    if(participant.identity===session?.teacher?.id)setQuestions(current=>current.map(question=>question.id===event.payload.question_id?{...question,resolved:event.payload.resolved}:question))
    return
   }
   if(event.type==='control.screen_share_request'&&canManage&&participant.identity!==session?.teacher?.id){
    setRequests(current=>current.some(item=>item.identity===participant.identity)?current:[...current,{identity:participant.identity,name:participant.name||'Apprenant'}])
   }
   if(participant.identity!==session?.teacher?.id)return
   if(event.type==='control.screen_share_decision'){setShareAllowed(event.payload.allowed);setSharePending(false)}
   if(event.type==='control.layout')setLayout(event.payload.mode)
   if(event.type==='control.spotlight')setSpotlight(event.payload.identity)
   if(event.type==='control.recording')setRecording(event.payload.active)
  }
  const onDisconnectedRoom=()=>{onDisconnected();setRevision(value=>value+1)}
  room.on(RoomEvent.ParticipantConnected,update).on(RoomEvent.ParticipantDisconnected,update).on(RoomEvent.TrackSubscribed,update).on(RoomEvent.TrackUnsubscribed,update).on(RoomEvent.ActiveSpeakersChanged,update).on(RoomEvent.ConnectionQualityChanged,update).on(RoomEvent.DataReceived,onData).on(RoomEvent.Reconnecting,onReconnecting).on(RoomEvent.Reconnected,onReconnected).on(RoomEvent.Disconnected,onDisconnectedRoom)
  return()=>{
   room.off(RoomEvent.ParticipantConnected,update).off(RoomEvent.ParticipantDisconnected,update).off(RoomEvent.TrackSubscribed,update).off(RoomEvent.TrackUnsubscribed,update).off(RoomEvent.ActiveSpeakersChanged,update).off(RoomEvent.ConnectionQualityChanged,update).off(RoomEvent.DataReceived,onData).off(RoomEvent.Reconnecting,onReconnecting).off(RoomEvent.Reconnected,onReconnected).off(RoomEvent.Disconnected,onDisconnectedRoom)
  }
 },[room,canManage,session?.teacher?.id,rememberEvent])
 useEffect(()=>()=>{if(room)void room.disconnect()},[room])
 const connectRoom=useCallback(async(selection:LiveDeviceSelection)=>{setJoining(true);setError('');try{const result=await apiRequest<JoinPayload>('/live-sessions/'+id+'/token',{method:'POST',body:{invite_token:inviteToken}});const nextRoom=new Room({adaptiveStream:true,dynacast:true});await nextRoom.connect(result.data.server_url,result.data.token);setSession(result.data.session);setRecording(result.data.session.recording_status==='recording');for(const [kind,deviceId] of [['audioinput',selection.microphoneId],['videoinput',selection.cameraId],['audiooutput',selection.speakerId]] as const){if(deviceId){try{const switched=await nextRoom.switchActiveDevice(kind,deviceId);if(!switched)setError('Un périphérique sélectionné n’est plus disponible. Vérifiez les réglages audio de la salle.')}catch{setError('Un périphérique sélectionné est inaccessible. Vérifiez les réglages audio de la salle.')}}}setRoom(nextRoom);setJoined(true);setWaiting(false);setMic(false);setCamera(false);setConnectionState('connected')}catch(cause){setError(cause instanceof Error?cause.message:'Impossible de rejoindre la classe.')}finally{setJoining(false)}},[id,inviteToken]);
 async function join(selection:LiveDeviceSelection){
  setDeviceSelection(selection)
  setError('')
  if(!session?.access?.requires_request){await connectRoom(selection);return}
  setJoining(true)
  try{
   const access=await apiRequest<{status:'direct'|'pending'|'accepted'|'rejected';session:LiveSessionSummary}>('/live-sessions/'+id+'/requests',{method:'POST',body:{invite_token:inviteToken}})
   if(access.data.status==='pending'){setWaiting(true);return}
   if(access.data.status==='rejected'){
    setSession(current=>current?{...current,access:{requires_request:true,request_status:'rejected'}}:current)
    return
   }
   await connectRoom(selection)
  }catch(cause){setError(cause instanceof Error?cause.message:'Impossible de demander l’accès à cette classe.')}finally{setJoining(false)}
 }
 const sessionQuery=useQuery({queryKey:['live-session-summary',id,Boolean(inviteToken)],queryFn:async()=>{if(inviteToken)return (await apiRequest<LiveSessionSummary>(`/live-sessions/${id}/preview`,{method:'POST',body:{invite_token:inviteToken}})).data;return (await apiRequest<LiveSessionSummary[]>('/live-sessions/mine')).data.find(item=>item.id===id)},enabled:true,refetchInterval:joined?5000:false,retry:false})
 useEffect(()=>{const found=sessionQuery.data;if(found){setSession(current=>current?{...found,teacher:current.teacher||found.teacher}:found);setRecording(found.recording_status==='recording');if(found.access?.request_status==='pending')setWaiting(true)}},[sessionQuery.data,id])
 useEffect(()=>{if(!joined)return;const mediaDevices=navigator.mediaDevices;if(!mediaDevices){setError('Ce navigateur ne permet pas de configurer les périphériques audio/vidéo.');return}let active=true;const refreshDevices=async()=>{try{const devices=await mediaDevices.enumerateDevices();if(active)setDeviceOptions(devices)}catch{if(active)setError('Impossible de détecter les périphériques audio et vidéo.')}};void refreshDevices();mediaDevices.addEventListener('devicechange',refreshDevices);return()=>{active=false;mediaDevices.removeEventListener('devicechange',refreshDevices)}},[joined])
 const requestQuery=useQuery({queryKey:['live-request',id],queryFn:()=>apiRequest<{status:string}>('/live-sessions/'+id+'/requests/mine'),enabled:waiting,refetchInterval:waiting?4000:false,retry:false})
 useEffect(()=>{const status=requestQuery.data?.data.status;if(status==='accepted'&&waiting){setWaiting(false);void connectRoom(deviceSelection)}else if(status==='rejected'&&waiting){setWaiting(false);setSession(current=>current?{...current,access:{requires_request:true,request_status:'rejected'}}:current)}},[requestQuery.data?.data.status,waiting,connectRoom,deviceSelection])
 const toggleMic=useCallback(async()=>{if(!room)return;try{const next=!mic;await room.localParticipant.setMicrophoneEnabled(next);setMic(next)}catch{setError('Impossible d’activer le microphone. Vérifiez les autorisations du navigateur.')}},[room,mic])
 const toggleCamera=useCallback(async()=>{if(!room)return;try{const next=!camera;await room.localParticipant.setCameraEnabled(next);setCamera(next)}catch{setError('Impossible d’activer la caméra. Vérifiez les autorisations du navigateur.')}},[room,camera])
 async function switchDevice(kind:MediaDeviceKind,deviceId:string,key:'microphoneId'|'cameraId'|'speakerId'){if(!room)return;try{const changed=await room.switchActiveDevice(kind,deviceId||'default',deviceId!=='' );if(!changed){setError('Ce périphérique n’est pas disponible.');return}setDeviceSelection(current=>({...current,[key]:deviceId}))}catch(cause){setError(cause instanceof Error?cause.message:'Impossible de changer de périphérique.')}}
 async function requestShare(){if(!room||canManage)return;setSharePending(true);try{const event=createLiveRoomEvent('control.screen_share_request',{});rememberEvent(event.id);await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(event)),{reliable:true,topic:'forma-live-control'})}catch{setSharePending(false);setError('Impossible d’envoyer la demande de partage. Réessayez.')}}
 async function toggleShare(){if(!room)return;if(!canManage&&!shareAllowed){await requestShare();return}try{const next=!sharing;await room.localParticipant.setScreenShareEnabled(next);setSharing(next)}catch{setError('Le partage d’écran a été annulé ou refusé par le navigateur.')}}
 async function decideShare(request:ScreenRequest,allowed:boolean){if(!room)return;try{await apiRequest(`/live-sessions/${id}/participants/${request.identity}/screen-share`,{method:'PATCH',body:{allowed}});const event=createLiveRoomEvent('control.screen_share_decision',{allowed});rememberEvent(event.id);await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(event)),{reliable:true,topic:'forma-live-control',destinationIdentities:[request.identity]});setRequests(current=>current.filter(item=>item.identity!==request.identity))}catch(cause){setError(cause instanceof Error?cause.message:'Impossible de modifier cette autorisation.')}}
 async function sendChat(event:FormEvent){event.preventDefault();if(!room||!draft.trim())return;const now=Date.now();chatSendTimes.current=chatSendTimes.current.filter(time=>now-time<5000);if(chatSendTimes.current.length>=5){setError('Limite de cinq messages toutes les cinq secondes.');return}chatSendTimes.current.push(now);const message=createLiveRoomEvent('chat.message',{text:draft.trim()});try{rememberEvent(message.id);await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(message)),{reliable:true,topic:'forma-chat'});setMessages(current=>[...current.slice(-99),{id:message.id,type:'chat',author:user?.name||'Participant',text:message.payload.text,createdAt:message.ts}]);setDraft('')}catch{setError('Le message n’a pas pu être envoyé. Vérifiez la connexion puis réessayez.')}}
 async function sendReaction(emoji:LiveRoomEventPayload<'reaction'>['emoji']){if(!room)return;const message=createLiveRoomEvent('reaction',{emoji});try{rememberEvent(message.id);await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(message)),{reliable:true,topic:'forma-chat'});setMessages(current=>[...current.slice(-99),{id:message.id,type:'reaction',author:user?.name||'Participant',text:message.payload.emoji,createdAt:message.ts}]);setShowReactions(false)}catch{setError('La réaction n’a pas pu être envoyée. Réessayez.')}}
 async function setRoomLayout(nextLayout:RoomLayout){setLayout(nextLayout);if(!room||!canManage)return;try{const event=createLiveRoomEvent('control.layout',{mode:nextLayout});rememberEvent(event.id);await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(event)),{reliable:true,topic:'forma-live-control'})}catch{setError('Le changement de disposition n’a pas pu être transmis aux participants.')}}
 const setRoomSpotlight=useCallback(async(identity:string|null)=>{setSpotlight(identity);setPinnedIdentity(identity);if(!room||!canManage)return;try{const event=createLiveRoomEvent('control.spotlight',{identity});rememberEvent(event.id);await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(event)),{reliable:true,topic:'forma-live-control'})}catch{setError('La mise en avant n’a pas pu être transmise aux participants.')}},[room,canManage,rememberEvent])
 async function submitQuestion(event:FormEvent){event.preventDefault();const text=questionDraft.trim();if(!room||!text)return;const questionId=crypto.randomUUID();const message=createLiveRoomEvent('qa.question',{question_id:questionId,text});try{rememberEvent(message.id);await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(message)),{reliable:true,topic:'forma-live-control'});setQuestions(current=>[...current.slice(-99),{id:questionId,text,author:user?.name||'Participant',votes:0,resolved:false}]);setQuestionDraft('')}catch{setError('La question n’a pas pu être envoyée. Réessayez.')}}
 async function voteQuestion(questionId:string){if(!room||votedQuestions.includes(questionId))return;const message=createLiveRoomEvent('qa.vote',{question_id:questionId});try{rememberEvent(message.id);await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(message)),{reliable:true,topic:'forma-live-control'});setVotedQuestions(current=>[...current,questionId]);setQuestions(current=>current.map(question=>question.id===questionId?{...question,votes:question.votes+1}:question))}catch{setError('Le vote n’a pas pu être transmis. Réessayez.')}}
 async function resolveQuestion(questionId:string,resolved:boolean){if(!room||!canManage)return;const message=createLiveRoomEvent('qa.resolve',{question_id:questionId,resolved});try{rememberEvent(message.id);await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(message)),{reliable:true,topic:'forma-live-control'});setQuestions(current=>current.map(question=>question.id===questionId?{...question,resolved}:question))}catch{setError('Le statut de cette question n’a pas pu être transmis.')}}
 async function startRecording(){if(!window.confirm('L’audio et la vidéo du direct seront enregistrés. Tous les participants verront un avis pendant l’enregistrement. Continuer ?'))return;try{await apiRequest('/live-sessions/'+id+'/recording/start',{method:'POST'})}catch(cause){setError(cause instanceof Error?cause.message:'Impossible de démarrer l’enregistrement.');return}setRecording(true);try{if(!room)throw new Error('La connexion à la salle est indisponible.');const event=createLiveRoomEvent('control.recording',{active:true});rememberEvent(event.id);await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(event)),{reliable:true,topic:'forma-live-control'})}catch(cause){const noticeError=cause instanceof Error?cause.message:'erreur inconnue';try{await apiRequest('/live-sessions/'+id+'/recording/stop',{method:'POST'});setRecording(false);setError(`L’avis d’enregistrement n’a pas pu être diffusé (${noticeError}). L’enregistrement a été arrêté par précaution.`)}catch(stopCause){setError(`L’avis n’a pas pu être diffusé (${noticeError}) et l’arrêt automatique a échoué : ${stopCause instanceof Error?stopCause.message:'état de l’enregistrement incertain'}. Prévenez les participants et réessayez.`)}}}
 async function stopRecording(){try{await apiRequest('/live-sessions/'+id+'/recording/stop',{method:'POST'})}catch(cause){setError(cause instanceof Error?cause.message:'Impossible d’arrêter l’enregistrement.');return}setRecording(false);if(room){try{const event=createLiveRoomEvent('control.recording',{active:false});rememberEvent(event.id);await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(event)),{reliable:true,topic:'forma-live-control'})}catch{setError('L’enregistrement est arrêté côté serveur, mais l’avis d’arrêt n’a pas pu être diffusé aux participants.')}}}
 async function endSession(){if(!window.confirm('Terminer cette classe en direct pour tous les participants ?'))return;try{await apiRequest('/live-sessions/'+id+'/end',{method:'POST'});await leave()}catch(cause){setError(cause instanceof Error?cause.message:'Impossible de terminer la séance.')}}
 async function muteParticipant(participant:RemoteParticipant){const trackSid=participant.getTrackPublication(Track.Source.Microphone)?.trackSid;if(!trackSid)return;try{await apiRequest('/live-sessions/'+id+'/participants/'+participant.identity+'/mute',{method:'PATCH',body:{track_sid:trackSid}})}catch(cause){setError(cause instanceof Error?cause.message:'Impossible de couper ce microphone.')}}
 async function removeParticipant(participant:RemoteParticipant){if(!window.confirm('Retirer '+(participant.name||'ce participant')+' de la salle ?'))return;try{await apiRequest('/live-sessions/'+id+'/participants/'+participant.identity,{method:'DELETE'})}catch(cause){setError(cause instanceof Error?cause.message:'Impossible de retirer ce participant.')}}
 async function leave(){if(room){await room.disconnect();setRoom(null)}setJoined(false)}
 const screenSharers=participants.filter(person=>Boolean(person.getTrackPublication(Track.Source.ScreenShare)?.track))
 const currentSpeaker=room?.activeSpeakers[0]
 const focusedIdentity=spotlight||pinnedIdentity
 let stageParticipants:Participant[]=participants
 if(focusedIdentity)stageParticipants=participants.filter(person=>person.identity===focusedIdentity)
 else if(layout==='speaker')stageParticipants=currentSpeaker?[currentSpeaker]:participants.slice(0,1)
 else if(layout==='presentation')stageParticipants=[...participants].sort((a,b)=>Number(Boolean(b.getTrackPublication(Track.Source.ScreenShare)?.track))-Number(Boolean(a.getTrackPublication(Track.Source.ScreenShare)?.track)))
 else if(layout==='cinema'&&screenSharers.length)stageParticipants=screenSharers
 const visibleParticipants=stageParticipants.length?stageParticipants:participants
 const filteredParticipants=participants.filter(person=>(person.name||person.identity).toLowerCase().includes(participantFilter.trim().toLowerCase()))
 useEffect(()=>{
  if(!joined)return
  const onKeyDown=(event:KeyboardEvent)=>{
   if(event.target instanceof HTMLElement&&(['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName)||event.target.isContentEditable))return
   if(event.key.toLowerCase()==='m')void toggleMic()
   if(event.key.toLowerCase()==='v')void toggleCamera()
   if(event.key==='Escape'){if(showReactions)setShowReactions(false);if(deviceMenuOpen)setDeviceMenuOpen(false);if(pinnedIdentity||spotlight){setPinnedIdentity(null);if(canManage)void setRoomSpotlight(null)}}
  }
  window.addEventListener('keydown',onKeyDown)
  return()=>window.removeEventListener('keydown',onKeyDown)
 },[joined,mic,camera,room,spotlight,pinnedIdentity,showReactions,deviceMenuOpen,canManage,toggleMic,toggleCamera,setRoomSpotlight])
 const previewError=sessionQuery.isError?sessionQuery.error instanceof Error?sessionQuery.error.message:'Impossible de vérifier le lien du live.':sessionQuery.isSuccess&&!sessionQuery.data?'Cette séance est introuvable ou votre compte n’y a pas accès.':''
 if(!joined)return <LivePrejoinCard session={session} waiting={waiting} joining={joining} sessionLoading={sessionQuery.isLoading} error={error||previewError} requestError={requestQuery.isError} engagementConsent={engagementConsent} onEngagementConsentChange={setEngagementConsent} onJoin={join} onCancelWaiting={()=>setWaiting(false)}/>
 return (
  <section className={`live-room-shell${layout==='cinema'?' layout-cinema':''}`}>
   <header className="live-room-header">
    <div className="live-room-status"><span className="live-dot"/><strong>{session?.status==='ended'?'TERMINÉ':'EN DIRECT'}</strong><span>{participants.length} participant{participants.length===1?'':'s'}</span>{recording&&<strong className="recording-badge"><i/> REC</strong>}</div>
    <div className="live-header-actions">{canManage&&<><button className="button button-quiet" onClick={()=>void (recording?stopRecording():startRecording())}>{recording?'Arrêter l’enregistrement':'Enregistrer'}</button><button className="button button-danger" onClick={()=>void endSession()}>Terminer le live</button></>}</div>
    <button className="button button-quiet" onClick={()=>void leave()}><PhoneOff size={16}/> Quitter</button>
   </header>
   {connectionState!=='connected'&&<div className={`connection-banner ${connectionState}`} role="status">{session?.status==='ended'?'Cette séance est terminée.':connectionState==='reconnecting'?'Connexion interrompue — reconnexion en cours…':'Connexion au live perdue.'}{connectionState==='disconnected'&&session?.status!=='ended'&&<button onClick={()=>{void leave();setConnectionState('connected')}}>Rejoindre à nouveau</button>}</div>}
   {recording&&<div className="recording-disclosure" role="status">Enregistrement audio/vidéo en cours. Cette séance est enregistrée.</div>}
   {error&&<p className="live-error" role="alert">{error}<button onClick={()=>setError('')} aria-label="Fermer le message">×</button></p>}
   <div className="live-room-layout">
    <div className="live-stage">
     <div className="live-stage-heading">
      <div><span className="eyebrow">Salle de classe</span><h1>{session?.title||'Session en direct'}</h1>{session?.course&&<p>{session.course.title}</p>}</div>
      <div className="live-layout-controls" aria-label="Disposition de la salle">
       <button className={layout==='gallery'?'active':''} onClick={()=>void setRoomLayout('gallery')} aria-label="Vue galerie" aria-pressed={layout==='gallery'} title="Galerie"><LayoutGrid size={16}/><span>Galerie</span></button>
       <button className={layout==='speaker'?'active':''} onClick={()=>void setRoomLayout('speaker')} aria-label="Vue intervenant" aria-pressed={layout==='speaker'} title="Intervenant actif"><Users size={16}/><span>Intervenant</span></button>
       <button className={layout==='presentation'?'active':''} onClick={()=>void setRoomLayout('presentation')} aria-label="Vue présentation" aria-pressed={layout==='presentation'} title="Présentation"><Presentation size={16}/><span>Présentation</span></button>
       <button className={layout==='cinema'?'active':''} onClick={()=>void setRoomLayout('cinema')} aria-label="Vue cinéma" aria-pressed={layout==='cinema'} title="Cinéma"><Maximize2 size={16}/><span>Cinéma</span></button>
      </div>
      <span className="privacy-badge"><ShieldCheck size={15}/> Caméra et micro sous votre contrôle</span>
     </div>
     <div className={`live-video-grid layout-${layout}${spotlight?' has-spotlight':''}`}>
      {visibleParticipants.map(participant=><Fragment key={participant.identity}><AudioOutput participant={participant}/><MediaTile participant={participant} revision={revision}/><MediaTile participant={participant} source={Track.Source.ScreenShare} revision={revision}/></Fragment>)}
     </div>
     <div className="live-dock">
      <button className={mic?'dock-button is-active':'dock-button'} onClick={()=>void toggleMic()} aria-label={mic?'Couper le micro':'Activer le micro'} aria-pressed={mic} title="Raccourci M">{mic?<Mic/>:<MicOff/>}<span>{mic?'Micro actif':'Micro coupé'}</span></button>
      <button className={camera?'dock-button is-active':'dock-button'} onClick={()=>void toggleCamera()} aria-label={camera?'Couper la caméra':'Activer la caméra'} aria-pressed={camera} title="Raccourci V">{camera?<Camera/>:<CameraOff/>}<span>{camera?'Caméra active':'Caméra coupée'}</span></button>
      <button className={sharing?'dock-button is-active':'dock-button'} onClick={()=>void toggleShare()} disabled={!canManage&&!shareAllowed&&sharePending} aria-label="Partager l’écran" title="Partager votre écran"><MonitorUp/><span>{canManage?'Partager':shareAllowed?'Partager':sharePending?'Demande envoyée':'Demander le partage'}</span></button>
      <button className={deviceMenuOpen?'dock-button is-active':'dock-button'} onClick={()=>setDeviceMenuOpen(value=>!value)} aria-expanded={deviceMenuOpen} aria-label="Réglages audio et vidéo" title="Choisir les périphériques"><Settings2/><span>Réglages</span></button>
      <div className="reaction-dock">
       <button className="dock-button" onClick={()=>setShowReactions(value=>!value)} aria-expanded={showReactions} aria-label="Ouvrir les réactions" title="Envoyer une réaction"><Smile/><span>Réagir</span></button>
       {showReactions&&<div className="reaction-tray" role="group" aria-label="Choisir une réaction">{(['👍','👏','❤️','💡','❓','🚀'] as const).map(emoji=><button key={emoji} onClick={()=>void sendReaction(emoji)} aria-label={`Réagir ${emoji}`}>{emoji}</button>)}</div>}
      </div>
      <button className="dock-button" onClick={()=>openPanel('chat')} aria-label="Ouvrir le chat" title="Aller au chat"><MessageCircle/><span>Chat</span></button>
      <button className="dock-button" onClick={()=>openPanel('people')} aria-label="Ouvrir les participants" title="Voir les participants"><Users/><span>Participants</span></button>
      <button className="dock-button leave-dock" onClick={()=>void leave()}><PhoneOff/><span>Quitter</span></button>
     </div>
     {deviceMenuOpen&&<div className="live-device-menu">
      <label>Microphone<select value={deviceSelection.microphoneId} onChange={event=>void switchDevice('audioinput',event.target.value,'microphoneId')}><option value="">Microphone par défaut</option>{deviceOptions.filter(device=>device.kind==='audioinput').map((device,index)=><option key={device.deviceId} value={device.deviceId}>{device.label||`Microphone ${index+1}`}</option>)}</select></label>
      <label>Caméra<select value={deviceSelection.cameraId} onChange={event=>void switchDevice('videoinput',event.target.value,'cameraId')}><option value="">Caméra par défaut</option>{deviceOptions.filter(device=>device.kind==='videoinput').map((device,index)=><option key={device.deviceId} value={device.deviceId}>{device.label||`Caméra ${index+1}`}</option>)}</select></label>
      <label><Headphones size={14}/> Sortie audio<select value={deviceSelection.speakerId} onChange={event=>void switchDevice('audiooutput',event.target.value,'speakerId')}><option value="">Sortie par défaut</option>{deviceOptions.filter(device=>device.kind==='audiooutput').map((device,index)=><option key={device.deviceId} value={device.deviceId}>{device.label||`Sortie ${index+1}`}</option>)}</select></label>
     </div>}
     {sharePending&&<p className="form-message">Demande de partage envoyée. Attendez l’autorisation du professeur.</p>}
     {room&&<LiveEngagementPanel room={room} liveSessionId={id} teacherIdentity={session?.teacher?.id||''} isTeacher={canManage} enabled={engagementConsent} onConsentChange={setEngagementConsent} participantCount={participants.length}/>}
    </div>
    <aside className="live-side-panel" ref={sidePanelRef}>
     <div className="panel-tabs">
      <button className={panel==='people'?'active':''} onClick={()=>openPanel('people')} aria-pressed={panel==='people'}><Users size={15}/> Participants</button>
      <button className={panel==='chat'?'active':''} onClick={()=>openPanel('chat')} aria-pressed={panel==='chat'}><MessageCircle size={15}/> Chat</button>
      <button className={panel==='qa'?'active':''} onClick={()=>openPanel('qa')} aria-pressed={panel==='qa'}>Q&amp;R</button>
      <button className={panel==='notes'?'active':''} onClick={()=>openPanel('notes')} aria-pressed={panel==='notes'}>Notes</button>
     </div>
     {panel==='people'&&<div className="panel-content">
      <label className="participant-search"><Search size={15}/><input value={participantFilter} onChange={event=>setParticipantFilter(event.target.value)} placeholder="Rechercher un participant"/></label>
      <h3>Dans la salle ({participants.length})</h3>
      {filteredParticipants.map(person=><div className="participant-row" key={person.identity}>
       <span className="participant-avatar">{(person.name||'P').slice(0,1).toUpperCase()}</span>
       <span className="participant-name">{person.name||'Participant'}{person.isLocal?' · Vous':''}<small>{person.isSpeaking?'Intervient maintenant':person.connectionQuality.toString()==='poor'?'Connexion faible':'Connecté'}</small></span>
       <button className={pinnedIdentity===person.identity?'participant-pin active':'participant-pin'} onClick={()=>canManage?void setRoomSpotlight(spotlight===person.identity?null:person.identity):setPinnedIdentity(pinnedIdentity===person.identity?null:person.identity)} title={spotlight===person.identity||pinnedIdentity===person.identity?'Retirer la mise en avant':'Épingler'} aria-label={spotlight===person.identity||pinnedIdentity===person.identity?'Retirer la mise en avant':'Épingler participant'} aria-pressed={pinnedIdentity===person.identity||spotlight===person.identity}><Pin size={14}/></button>
       {canManage&&!person.isLocal&&<div className="participant-actions"><button onClick={()=>void muteParticipant(person as RemoteParticipant)} title="Couper le microphone" aria-label={`Couper le microphone de ${person.name||'ce participant'}`}><MicOff size={14}/></button><button onClick={()=>void removeParticipant(person as RemoteParticipant)} title="Retirer de la salle" aria-label={`Retirer ${person.name||'ce participant'} de la salle`}><PhoneOff size={14}/></button></div>}
      </div>)}
      {canManage&&requests.length>0&&<><h3>Demandes de partage</h3>{requests.map(request=><div className="request-row" key={request.identity}><span>{request.name}</span><button onClick={()=>void decideShare(request,true)}>Autoriser</button><button onClick={()=>void decideShare(request,false)}>Refuser</button></div>)}</>}
     </div>}
     {panel==='chat'&&<div className="panel-content chat-panel"><div className="chat-messages" aria-live="polite">{messages.map(item=><div className={`chat-message ${item.type}`} key={item.id}><strong>{item.author}</strong><p>{item.text}</p></div>)}</div><form onSubmit={sendChat} className="chat-form"><input value={draft} onChange={event=>setDraft(event.target.value)} placeholder="Écrire un message…" maxLength={1000}/><button aria-label="Envoyer le message" title="Envoyer le message" disabled={!draft.trim()}><Send size={17}/></button></form></div>}
     {panel==='qa'&&<div className="panel-content qa-panel"><p className="panel-disclosure">Questions visibles par les participants pendant cette séance, non conservées dans le rapport.</p><form className="question-form" onSubmit={submitQuestion}><textarea value={questionDraft} onChange={event=>setQuestionDraft(event.target.value)} maxLength={500} placeholder="Poser une question…" aria-label="Votre question"/><button className="button button-primary" disabled={!questionDraft.trim()}>Envoyer</button></form><div className="question-list">{questions.slice().sort((a,b)=>Number(a.resolved)-Number(b.resolved)||b.votes-a.votes).map(question=><article className={question.resolved?'live-question resolved':'live-question'} key={question.id}><strong>{question.author}</strong><p>{question.text}</p><div><button onClick={()=>void voteQuestion(question.id)} disabled={votedQuestions.includes(question.id)||question.resolved} aria-label="Voter pour cette question">▲ {question.votes}</button>{canManage&&<button onClick={()=>void resolveQuestion(question.id,!question.resolved)}>{question.resolved?'Rouvrir':'Répondue'}</button>}</div></article>)}</div></div>}
     {panel==='notes'&&<div className="panel-content notes-panel"><p className="panel-disclosure">Vos notes restent dans cette page et ne sont partagées avec personne.</p><textarea value={notes} onChange={event=>setNotes(event.target.value)} placeholder="Prendre des notes…" aria-label="Notes personnelles"/></div>}
    </aside>
   </div>
  </section>
 )
}
