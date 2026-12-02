import { useEffect, useRef, useState } from 'react'
import { Room, RoomEvent, type RemoteParticipant } from 'livekit-client'
import { Activity, Hand, MessageCircle, Pause, Radio, Sparkles } from 'lucide-react'
import { createEngagementEnvelope, engagementTopics, parseEngagementEnvelope } from './engagement/protocol'
import { persistEngagementEvent } from './engagement/persistence'

type Probe={challengeId:string;kind:string;prompt:string;options:{id:string;label:string}[];correctAnswer:string;deadline:string}
type Poll={pollId:string;question:string;options:{id:string;label:string}[]}
type Props={room:Room;liveSessionId:string;isTeacher:boolean;enabled:boolean;participantCount:number}
const challenges=[
 {kind:'emoji',prompt:'Repérez le symbole demandé : choisissez l’étoile.',options:[{id:'moon',label:'🌙 Lune'},{id:'star',label:'⭐ Étoile'},{id:'sun',label:'☀️ Soleil'}],correctAnswer:'star'},
 {kind:'number',prompt:'Petit défi : combien font 3 + 4 ?',options:[{id:'6',label:'6'},{id:'7',label:'7'},{id:'8',label:'8'}],correctAnswer:'7'},
 {kind:'word',prompt:'Quel mot correspond à l’identité de cette classe ?',options:[{id:'orbit',label:'ORBIT'},{id:'flex',label:'FLEX'},{id:'learn',label:'LEARN'}],correctAnswer:'orbit'},
 {kind:'color',prompt:'Quelle couleur est associée à l’accent FlexEdu ?',options:[{id:'blue',label:'Bleu pervenche'},{id:'green',label:'Vert'},{id:'red',label:'Rouge'}],correctAnswer:'blue'},
]
export function LiveEngagementPanel({room,liveSessionId,isTeacher,enabled,participantCount}:Props){
 const [probe,setProbe]=useState<Probe|null>(null);const probeRef=useRef<Probe|null>(null);const [responses,setResponses]=useState(0);const [correct,setCorrect]=useState(0);const [probeIndex,setProbeIndex]=useState(0)
 const [poll,setPoll]=useState<Poll|null>(null);const [pollCounts,setPollCounts]=useState<Record<string,number>>({});const [reactionCounts,setReactionCounts]=useState<Record<string,number>>({});const [raisedHands,setRaisedHands]=useState<string[]>([]);const [handRaised,setHandRaised]=useState(false);const [selected,setSelected]=useState('')
 const timer=useRef<number|null>(null);const seenEventIds=useRef(new Set<string>())
 async function send(type:string,payload:Record<string,unknown>,topic:string){const event=createEngagementEnvelope(type,payload);const teacher=Array.from(room.remoteParticipants.values()).find(participant=>{try{return['teacher','admin'].includes(JSON.parse(participant.metadata||'{}').role)}catch{return false}});if(!isTeacher&&!teacher)return;await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(event)),{reliable:true,topic,...(!isTeacher&&teacher?{destinationIdentities:[teacher.identity]}:{})});if(isTeacher)void persistEngagementEvent(liveSessionId,event)}
 function closeProbe(){if(timer.current!==null)window.clearTimeout(timer.current);timer.current=null;void send('engagement.presence.close',{challengeId:probeRef.current?.challengeId||''},engagementTopics.presence);probeRef.current=null;setProbe(null)}
 useEffect(()=>{const onData=(bytes:Uint8Array,participant?:RemoteParticipant,_kind?:unknown,topic?:string)=>{if(!topic?.startsWith('engagement.'))return;const event=parseEngagementEnvelope(bytes);if(!event)return;const payload=event.payload as unknown as Record<string,unknown>;const senderRole=participant?.metadata?JSON.parse(participant.metadata).role:undefined;if(seenEventIds.current.has(event.id))return;seenEventIds.current.add(event.id);if(seenEventIds.current.size>1000)seenEventIds.current.clear();if(isTeacher&&participant&&senderRole==='learner')void persistEngagementEvent(liveSessionId,event)
  if(event.type==='engagement.presence.start'&&!isTeacher&&enabled&&(senderRole==='teacher'||senderRole==='admin')){const next={challengeId:String(payload.challengeId),kind:String(payload.kind),prompt:String(payload.prompt),options:Array.isArray(payload.options)?payload.options as Probe['options']:[],correctAnswer:'',deadline:String(payload.deadline)};probeRef.current=next;setProbe(next);setSelected('')}
  if(event.type==='engagement.presence.answer'&&isTeacher&&senderRole==='learner'&&payload.challengeId===probeRef.current?.challengeId){setResponses(value=>value+1);if(payload.answer===probeRef.current?.correctAnswer)setCorrect(value=>value+1)}
  if(event.type==='engagement.presence.close'&&(senderRole==='teacher'||senderRole==='admin')){probeRef.current=null;setProbe(null)}
  if(event.type==='engagement.reaction'&&isTeacher&&senderRole==='learner'){const key=String(payload.value);setReactionCounts(current=>({...current,[key]:(current[key]||0)+1}))}
  if(event.type==='engagement.poll.start'&&!isTeacher&&enabled&&(senderRole==='teacher'||senderRole==='admin')){setPoll({pollId:String(payload.pollId),question:String(payload.question),options:Array.isArray(payload.options)?payload.options as Poll['options']:[]})}
  if(event.type==='engagement.poll.vote'&&isTeacher&&senderRole==='learner'){const key=String(payload.optionId);setPollCounts(current=>({...current,[key]:(current[key]||0)+1}))}
  if(event.type==='engagement.poll.close'&&(senderRole==='teacher'||senderRole==='admin')){setPoll(null)}
  if(event.type==='engagement.hand.raise'&&isTeacher&&senderRole==='learner'&&participant){const name=participant.name||participant.identity;setRaisedHands(current=>current.includes(name)?current:[...current,name])}
  if(event.type==='engagement.hand.lower'&&isTeacher&&senderRole==='learner'&&participant){const name=participant.name||participant.identity;setRaisedHands(current=>current.filter(item=>item!==name))}
 }
 room.on(RoomEvent.DataReceived,onData);return()=>{room.off(RoomEvent.DataReceived,onData);if(timer.current!==null)window.clearTimeout(timer.current)}},[room,isTeacher,enabled,liveSessionId])
 if(!enabled)return <div className="engagement-consent-note"><ShieldCheckIcon/> Les signaux d’engagement sont désactivés. Vous pouvez continuer à suivre le cours normalement.</div>
 async function startProbe(){const challenge=challenges[probeIndex%challenges.length];setProbeIndex(value=>value+1);setResponses(0);setCorrect(0);const next:Probe={challengeId:crypto.randomUUID(),...challenge,deadline:new Date(Date.now()+20000).toISOString()};probeRef.current=next;setProbe(next);const publicProbe:Omit<Probe,'correctAnswer'>={challengeId:next.challengeId,kind:next.kind,prompt:next.prompt,options:next.options,deadline:next.deadline};await send('engagement.presence.start',publicProbe,engagementTopics.presence);if(timer.current!==null)window.clearTimeout(timer.current);timer.current=window.setTimeout(closeProbe,20000)}
 async function answerProbe(answer:string){if(!probe)return;setSelected(answer);await send('engagement.presence.answer',{challengeId:probe.challengeId,answer},engagementTopics.presence);setProbe(null)}
 async function startPoll(){const next:Poll={pollId:crypto.randomUUID(),question:'Le rythme du cours vous convient-il ?',options:[{id:'clear',label:'Oui, je suis'},{id:'slower',label:'Un peu plus lentement'},{id:'repeat',label:'J’aimerais revoir ce point'}]};setPoll(next);setPollCounts({});await send('engagement.poll.start',next,engagementTopics.poll)}
 async function vote(optionId:string){if(!poll)return;await send('engagement.poll.vote',{pollId:poll.pollId,optionId},engagementTopics.poll);setPoll(null)}
 async function closePoll(){await send('engagement.poll.close',{pollId:poll?.pollId||''},engagementTopics.poll);setPoll(null)}
 async function raiseHand(){const next=!handRaised;setHandRaised(next);await send(next?'engagement.hand.raise':'engagement.hand.lower',{},engagementTopics.hand)}
 async function reaction(value:string){await send('engagement.reaction',{kind:'pace',value},engagementTopics.reaction)}
 const responseRate=Math.min(100,Math.round(responses/Math.max(1,participantCount-(isTeacher?1:0))*100))
 return <section className="engagement-panel"><div className="engagement-heading"><div><span className="eyebrow"><Activity size={14}/> Class Pulse</span><strong>Rythme et compréhension</strong></div><span className="engagement-private">Sondes et rythme agrégés · main levée nominative</span></div>
 {isTeacher?<div className="engagement-teacher-tools"><button className="button button-quiet" onClick={()=>void startProbe()}><Sparkles size={16}/> Vérifier la présence</button><button className="button button-quiet" onClick={()=>void startPoll()}><MessageCircle size={16}/> Sondage rapide</button>{probe&&<button className="button button-quiet" onClick={closeProbe}><Pause size={15}/> Fermer la sonde</button>}{poll&&<button className="button button-quiet" onClick={()=>void closePoll()}>Clore le sondage</button>}</div>:<div className="engagement-learner-tools"><button className="pace-choice" onClick={()=>void reaction('slower')}>🐢 Ralentir</button><button className="pace-choice" onClick={()=>void reaction('good')}>👌 Ça va</button><button className="pace-choice" onClick={()=>void reaction('faster')}>⚡ Accélérer</button><button className={handRaised?'pace-choice is-raised':'pace-choice'} onClick={()=>void raiseHand()}><Hand size={15}/> {handRaised?'Baisser la main':'Lever la main'}</button></div>}
 {probe&&!isTeacher&&<div className="probe-card"><strong>{probe.prompt}</strong><div>{probe.options.map(option=><button className={selected===option.id?'probe-option selected':'probe-option'} key={option.id} onClick={()=>void answerProbe(option.id)}>{option.label}</button>)}</div><small>Réponse anonyme · temps limité</small></div>}
 {poll&&!isTeacher&&<div className="probe-card"><strong>{poll.question}</strong><div>{poll.options.map(option=><button className="probe-option" key={option.id} onClick={()=>void vote(option.id)}>{option.label}</button>)}</div></div>}
 {isTeacher&&<div className="pulse-metrics"><div><strong>{responseRate}%</strong><span>Réponses à la dernière sonde</span></div><div><strong>{correct}/{responses}</strong><span>Réponses correctes</span></div><div><strong>{raisedHands.length}</strong><span>Mains levées</span></div></div>}
 <div className="pace-meter"><span>Rythme de la classe</span><div><span>🐢 {reactionCounts.slower||0}</span><span>👌 {reactionCounts.good||0}</span><span>⚡ {reactionCounts.faster||0}</span></div></div>
 {isTeacher&&poll&&<div className="raised-hands"><strong>Résultats du sondage</strong>{poll.options.map(option=><span key={option.id}>{option.label} : {pollCounts[option.id]||0}</span>)}</div>}
 {isTeacher&&raisedHands.length>0&&<div className="raised-hands"><strong>Demandes de parole</strong>{raisedHands.map(name=><span key={name}>{name}</span>)}</div>}
 </section>
}
function ShieldCheckIcon(){return <Radio size={16}/>}
