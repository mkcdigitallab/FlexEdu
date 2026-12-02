import { http, HttpResponse } from 'msw'
const API_BASE=(import.meta.env.VITE_API_URL||'http://localhost:3000/api').replace(/\/$/,'')
const demoUser={id:'demo-learner-01',name:'Awa Ndiaye',email:'awa@example.com',role:'learner' as const,is_active:true,email_verified:true,email_verified_at:new Date().toISOString()}
let courses=[
 {id:'orbit-web-01',title:'Les fondamentaux du développement web',description:'Comprendre le web, structurer une page et construire ses premières interfaces.',level:'beginner',category:'Dev',status:'published',teacher:{id:'teacher-01',name:'Mamadou Fall'}},
 {id:'orbit-js-02',title:'JavaScript en pratique',description:'Manipuler les données, les événements et les API avec méthode.',level:'intermediate',category:'Dev',status:'published',teacher:{id:'teacher-02',name:'Fatou Sarr'}},
 {id:'orbit-ui-03',title:'Concevoir des interfaces accessibles',description:'Construire des expériences inclusives et adaptées au mobile.',level:'beginner',category:'other',status:'published',teacher:{id:'teacher-03',name:'Aminata Ba'}},
]
let mockJoinStatus='pending'
let mockEnrollments:Array<{id:string;status:string;course:typeof courses[number]}>=[]
let mockUsers:Array<{id:string;name:string;email:string;role:string;is_active:boolean}>=[{id:demoUser.id,name:demoUser.name,email:demoUser.email,role:demoUser.role,is_active:true}]
let mockLives:Array<{id:string;title:string;starts_at:string;status:string;access_mode:string;course_id?:string}>=[]
type MockLesson = { id: string; course_id: string; title: string; description: string | null; content: string; video_url: string | null; duration_minutes: number; module_title: string; position: number; is_published: boolean; is_completed: boolean; is_locked: boolean }
let lessons: MockLesson[]=[
 {id:'lesson-01',course_id:'orbit-web-01',title:'Comprendre le navigateur',description:'Le rôle du navigateur et du serveur.',content:'## Objectifs\n\n- Comprendre la requête HTTP.\n- Identifier le navigateur et le serveur.\n\nLe navigateur envoie une requête et reçoit une réponse.',video_url:null,duration_minutes:12,module_title:'Découvrir le web',position:1,is_published:true,is_completed:false,is_locked:false},
 {id:'lesson-02',course_id:'orbit-web-01',title:'HTML et structure',description:'Organiser le contenu d’une page.',content:'## Une page bien structurée\n\nHTML donne du sens au contenu. Utilisez des titres hiérarchiques, des sections et des liens explicites.',video_url:null,duration_minutes:18,module_title:'Découvrir le web',position:2,is_published:true,is_completed:false,is_locked:false},
]
function envelope<T>(data:T,meta?:Record<string,unknown>){return HttpResponse.json({success:true,data,...(meta?{meta}:{})})}
function authPayload(){return {user:demoUser,access_token:'mock-access-token',refresh_token:'mock-refresh-token',token_type:'Bearer',expires_in:900,session_id:'mock-session-01'}}
export const handlers=[
 http.get(`${API_BASE}/courses/mine`,()=>envelope(courses)),
 http.post(`${API_BASE}/courses`,async({request})=>{const body=await request.json() as {title:string;description:string;level:string;category:string};const course={id:'mock-course-'+(courses.length+1),title:body.title,description:body.description,level:body.level,category:body.category,status:'draft',teacher:{id:demoUser.id,name:demoUser.name}};courses=[...courses,course];return envelope(course)}),
 http.patch(`${API_BASE}/courses/:courseId`,async({params,request})=>{const body=await request.json() as Partial<typeof courses[number]>;courses=courses.map(course=>course.id===String(params.courseId)?{...course,...body}:course);return envelope(courses.find(course=>course.id===String(params.courseId)))}),
 http.get(`${API_BASE}/courses`,({request})=>{const url=new URL(request.url);const search=(url.searchParams.get('search')||'').toLowerCase();const level=url.searchParams.get('level');const category=(url.searchParams.get('category')||'').toLowerCase();const page=Math.max(1,Number(url.searchParams.get('page')||1));const perPage=Math.min(50,Math.max(1,Number(url.searchParams.get('per_page')||12)));const filtered=courses.filter(course=>(!search||course.title.toLowerCase().includes(search)||course.description.toLowerCase().includes(search))&&(!level||course.level===level)&&(!category||course.category.toLowerCase().includes(category)));const result=filtered.slice((page-1)*perPage,page*perPage);return envelope(result,{page,per_page:perPage,total:filtered.length,total_pages:Math.max(1,Math.ceil(filtered.length/perPage))})}),
 http.get(`${API_BASE}/courses/:courseId`,({params})=>{const courseId=String(params.courseId??'');const course=courses.find(item=>item.id===courseId);return course?envelope(course):HttpResponse.json({success:false,error:{code:'NOT_FOUND',message:'Cours introuvable.'}},{status:404})}),
 http.get(`${API_BASE}/courses/:courseId/lessons`,({params})=>envelope(lessons.filter(lesson=>lesson.course_id===String(params.courseId)))),
 http.post(`${API_BASE}/courses/:courseId/lessons`,async({params,request})=>{const body=await request.json() as Record<string,unknown>;const lesson={id:'mock-lesson-'+(lessons.length+1),course_id:String(params.courseId),title:String(body.title||'Nouvelle leçon'),module_title:String(body.module_title||'Module 1'),description:body.description?String(body.description):null,content:String(body.content||''),video_url:body.video_url?String(body.video_url):null,duration_minutes:Number(body.duration_minutes||10),position:Number(body.position||lessons.length+1),is_published:Boolean(body.is_published),is_completed:false,is_locked:false};lessons=[...lessons,lesson];return envelope(lesson)}),
 http.patch(`${API_BASE}/courses/:courseId/lessons/:lessonId`,async({params,request})=>{const body=await request.json() as Partial<typeof lessons[number]>;lessons=lessons.map(lesson=>lesson.id===String(params.lessonId)?{...lesson,...body}:lesson);return envelope(lessons.find(lesson=>lesson.id===String(params.lessonId)))}),
 http.delete(`${API_BASE}/courses/:courseId/lessons/:lessonId`,({params})=>{lessons=lessons.filter(lesson=>lesson.id!==String(params.lessonId));return envelope({deleted:true})}),
 http.post(`${API_BASE}/courses/:courseId/lessons/:lessonId/complete`,({params})=>{lessons=lessons.map(lesson=>lesson.id===String(params.lessonId)?{...lesson,is_completed:true}:lesson);return envelope({completed:true,progress_percent:50})}),
 http.post(`${API_BASE}/auth/login`,()=>envelope(authPayload())),
 http.post(`${API_BASE}/auth/register`,()=>envelope({...authPayload(),user:{...demoUser,email_verified:false},verification_required:true,message:'Consultez votre boîte mail pour vérifier votre adresse.'})),
 http.post(`${API_BASE}/auth/refresh`,()=>envelope({access_token:'mock-access-token-refreshed',refresh_token:'mock-refresh-token-rotated'})),
 http.get(`${API_BASE}/auth/me`,()=>envelope(demoUser)),
 http.post(`${API_BASE}/auth/logout`,()=>envelope({message:'Déconnexion réussie.'})),
 http.post(`${API_BASE}/auth/logout-all`,()=>envelope({message:'Toutes les sessions ont été déconnectées.'})),
 http.post(`${API_BASE}/auth/email/verification-notification`,()=>envelope({message:'Un nouveau lien vient d’être envoyé.'})),
 http.post(`${API_BASE}/auth/email/verify`,()=>envelope({message:'Adresse vérifiée.'})),
 http.post(`${API_BASE}/auth/forgot-password`,()=>envelope({message:'Si ce compte existe, un lien a été envoyé.'})),
 http.post(`${API_BASE}/auth/reset-password`,()=>envelope({message:'Mot de passe modifié.'})),
 http.get(`${API_BASE}/enrollments/me`,()=>envelope(mockEnrollments)),
 http.post(`${API_BASE}/enrollments/:courseId`,({params})=>{const course=courses.find(item=>item.id===String(params.courseId));if(!course)return HttpResponse.json({success:false,error:{code:'NOT_FOUND',message:'Cours introuvable.'}},{status:404});const enrollment={id:'mock-enrollment-'+(mockEnrollments.length+1),status:'active',course};mockEnrollments=[...mockEnrollments,enrollment];return envelope(enrollment)}),
 http.post(`${API_BASE}/courses/:courseId/quizzes`,async ({request,params})=>{const body=await request.json() as {title:string;description:string|null;passing_score:number;is_published:boolean;questions:unknown[]};return envelope({id:'mock-quiz-created',course_id:String(params.courseId),title:body.title,description:body.description,passing_score:body.passing_score,is_published:body.is_published,question_count:body.questions.length,questions:body.questions})}),
 http.get(`${API_BASE}/courses/:courseId/quizzes`,()=>envelope([{id:'quiz-web-01',title:'Les bases du web',description:'Vérifiez les notions essentielles.',question_count:3,passing_score:70,is_published:true,attempts_count:0,best_score:null}])),
 http.get(`${API_BASE}/quizzes/:quizId`,()=>envelope({id:'quiz-web-01',title:'Les bases du web',description:'Répondez aux questions pour vérifier votre compréhension.',passing_score:70,questions:[{id:'q1',prompt:'Quel protocole est principalement utilisé pour transférer des pages web ?',type:'single_choice',options:[{id:'a',label:'HTTP'},{id:'b',label:'FTP'},{id:'c',label:'SMTP'}]},{id:'q2',prompt:'Quel langage décrit la structure d’une page web ?',type:'single_choice',options:[{id:'a',label:'HTML'},{id:'b',label:'CSS'},{id:'c',label:'SQL'}]},{id:'q3',prompt:'Quels éléments peuvent être présents dans une URL ?',type:'multiple_choice',options:[{id:'a',label:'Un protocole'},{id:'b',label:'Un nom de domaine'},{id:'c',label:'Un chemin'}]}]})),
 http.post(`${API_BASE}/quizzes/:quizId/attempts`,()=>envelope({attempt_id:'mock-attempt-01',score:80,passed:true,correct_answers:2,total_questions:3,feedback:'Bonne compréhension des notions essentielles.'})),
 http.get(`${API_BASE}/certificates/me`,()=>envelope([])),
 http.get(`${API_BASE}/certificates/:certificateId/verify`,()=>envelope({valid:true,certificate_id:'mock-certificate-01',learner_name:'Awa Ndiaye',course_title:'Les fondamentaux du développement web',issued_at:new Date().toISOString()})),
 http.get(`${API_BASE}/auth/sessions`,()=>envelope([{session_id:'mock-session-01',ip_address:'127.0.0.1',user_agent:'Firefox / Linux',last_used_at:new Date().toISOString(),expires_at:new Date(Date.now()+86400000).toISOString(),is_current:true}])),
 http.patch(`${API_BASE}/auth/profile`,()=>envelope({...demoUser,name:'Awa Ndiaye'})),
 http.post(`${API_BASE}/auth/email/change`,()=>envelope({message:'Nouvelle adresse enregistrée.'})),
 http.patch(`${API_BASE}/auth/password`,()=>envelope({message:'Mot de passe modifié.'})),
 http.delete(`${API_BASE}/auth/sessions/:sessionId`,()=>envelope({message:'Session révoquée.'})),
 http.delete(`${API_BASE}/auth/account`,()=>envelope({message:'Compte désactivé.'})),
 http.post(`${API_BASE}/live-sessions`,async({request})=>{const body=await request.json() as {title:string;starts_at:string;access_mode:string;course_id:string};const live={id:'mock-live-'+(mockLives.length+1),title:body.title,starts_at:body.starts_at,status:'scheduled',access_mode:body.access_mode,course_id:body.course_id};mockLives=[...mockLives,live];return envelope(live)}),
 http.post(`${API_BASE}/live-sessions/:id/start`,({params})=>{mockLives=mockLives.map(live=>live.id===String(params.id)?{...live,status:'live'}:live);return envelope({status:'live'})}),
 http.post(`${API_BASE}/live-sessions/:id/token`,({params})=>envelope({
   token:'mock-livekit-token',
   server_url:'ws://localhost:7880',
   can_publish:true,
   live_session_id:String(params.id),
 })),
 http.post(`${API_BASE}/live-sessions/:id/share-link`,()=>envelope({invite_token:'mock-invite-token'})),
 http.get(`${API_BASE}/live-sessions/:id/requests`,()=>envelope(mockJoinStatus==='pending'?[{id:'mock-request-01',status:'pending',user_id:'mock-learner-02',user:{name:'Moussa Diop'}}]:[])),
 http.patch(`${API_BASE}/live-sessions/:id/requests/:requestId`,async({request})=>{const body=await request.json() as {status?:string};mockJoinStatus=body.status||'accepted';return envelope({status:mockJoinStatus})}),
 http.post(`${API_BASE}/live-sessions/:id/recording/start`,()=>envelope({status:'recording'})),
 http.post(`${API_BASE}/live-sessions/:id/recording/stop`,()=>envelope({status:'stopped'})),
 http.post(`${API_BASE}/live-sessions/:id/end`,({params})=>{mockLives=mockLives.map(live=>live.id===String(params.id)?{...live,status:'ended'}:live);return envelope({status:'ended'})}),
 http.patch(`${API_BASE}/live-sessions/:id/participants/:identity/mute`,()=>envelope({muted:true})),
 http.delete(`${API_BASE}/live-sessions/:id/participants/:identity`,()=>envelope({removed:true})),
 http.delete(`${API_BASE}/live-sessions/:id`,({params})=>{mockLives=mockLives.map(live=>live.id===String(params.id)?{...live,status:'cancelled'}:live);return envelope({status:'cancelled'})}),
 http.patch(`${API_BASE}/live-sessions/:id/participants/:identity/screen-share`,()=>envelope({allowed:true})),
 http.post(`${API_BASE}/live-sessions/:id/requests`,()=>{mockJoinStatus='pending';return envelope({status:'pending'})}),
 http.get(`${API_BASE}/live-sessions/:id/requests/mine`,()=>envelope({status:mockJoinStatus})),
 http.get(`${API_BASE}/live-sessions/:id/engagement/report`,()=>envelope({session:{title:'Classe de démonstration',starts_at:new Date().toISOString(),duration_minutes:60},attendance:{joined:18,registered:22,average_presence_percent:86},engagement:{response_rate:78,correct_rate:84,pace:[{label:'Ralentir',count:4},{label:'Rythme adapté',count:12},{label:'Accélérer',count:2}],reactions:[{label:'👍',count:14},{label:'👏',count:9}],polls:[{question:'Le rythme vous convient-il ?',options:[{label:'Oui, je suis',count:12},{label:'Plus lentement',count:4},{label:'Revoir ce point',count:2}]}]},generated_at:new Date().toISOString()})),
 http.get(`${API_BASE}/live-sessions/:id/engagement/export`,()=>envelope({download_url:'/demo-engagement-report.csv'})),
 http.get(`${API_BASE}/live-sessions/mine`,()=>envelope(mockLives)),
 http.get(`${API_BASE}/users`,()=>envelope(mockUsers)),
 http.patch(`${API_BASE}/users/:id/role`,async({params,request})=>{const body=await request.json() as {role?:string};mockUsers=mockUsers.map(user=>user.id===String(params.id)?{...user,role:body.role||user.role}:user);return envelope(mockUsers.find(user=>user.id===String(params.id)))}),
 http.patch(`${API_BASE}/users/:id/active`,async({params,request})=>{const body=await request.json() as {is_active?:boolean};mockUsers=mockUsers.map(user=>user.id===String(params.id)?{...user,is_active:Boolean(body.is_active)}:user);return envelope(mockUsers.find(user=>user.id===String(params.id)))}),
]
