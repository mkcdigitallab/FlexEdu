import { http, HttpResponse } from 'msw'
const API_BASE=(import.meta.env.VITE_API_URL||'http://localhost:3000/api').replace(/\/$/,'')
const demoUser={id:'demo-learner-01',name:'Awa Ndiaye',email:'awa@example.com',role:'learner' as const,is_active:true,email_verified:true,email_verified_at:new Date().toISOString()}
const courses=[
 {id:'orbit-web-01',title:'Les fondamentaux du développement web',description:'Comprendre le web, structurer une page et construire ses premières interfaces.',level:'beginner',category:'Développement',status:'published',teacher:{id:'teacher-01',name:'Mamadou Fall'}},
 {id:'orbit-js-02',title:'JavaScript en pratique',description:'Manipuler les données, les événements et les API avec méthode.',level:'intermediate',category:'JavaScript',status:'published',teacher:{id:'teacher-02',name:'Fatou Sarr'}},
 {id:'orbit-ui-03',title:'Concevoir des interfaces accessibles',description:'Construire des expériences inclusives et adaptées au mobile.',level:'beginner',category:'Design',status:'published',teacher:{id:'teacher-03',name:'Aminata Ba'}},
]
const lessons=[
 {id:'lesson-01',course_id:'orbit-web-01',title:'Comprendre le navigateur',description:'Le rôle du navigateur et du serveur.',content:'## Objectifs\n\n- Comprendre la requête HTTP.\n- Identifier le navigateur et le serveur.\n\nLe navigateur envoie une requête et reçoit une réponse.',video_url:null,duration_minutes:12,module_title:'Découvrir le web',position:1,is_published:true,is_completed:false,is_locked:false},
 {id:'lesson-02',course_id:'orbit-web-01',title:'HTML et structure',description:'Organiser le contenu d’une page.',content:'## Une page bien structurée\n\nHTML donne du sens au contenu. Utilisez des titres hiérarchiques, des sections et des liens explicites.',video_url:null,duration_minutes:18,module_title:'Découvrir le web',position:2,is_published:true,is_completed:false,is_locked:false},
]
function envelope<T>(data:T,meta?:Record<string,unknown>){return HttpResponse.json({success:true,data,...(meta?{meta}:{})})}
function authPayload(){return {user:demoUser,access_token:'mock-access-token',refresh_token:'mock-refresh-token',token_type:'Bearer',expires_in:900,session_id:'mock-session-01'}}
export const handlers=[
 http.get(`${API_BASE}/courses`,({request})=>{const url=new URL(request.url);const search=(url.searchParams.get('search')||'').toLowerCase();const level=url.searchParams.get('level');const category=(url.searchParams.get('category')||'').toLowerCase();const page=Math.max(1,Number(url.searchParams.get('page')||1));const perPage=Math.min(50,Math.max(1,Number(url.searchParams.get('per_page')||12)));const filtered=courses.filter(course=>(!search||course.title.toLowerCase().includes(search)||course.description.toLowerCase().includes(search))&&(!level||course.level===level)&&(!category||course.category.toLowerCase().includes(category)));const result=filtered.slice((page-1)*perPage,page*perPage);return envelope(result,{page,per_page:perPage,total:filtered.length,total_pages:Math.max(1,Math.ceil(filtered.length/perPage))})}),
 http.get(`${API_BASE}/courses/:courseId`,({params})=>{const courseId=String(params.courseId??'');const course=courses.find(item=>item.id===courseId);return course?envelope(course):HttpResponse.json({success:false,error:{code:'NOT_FOUND',message:'Cours introuvable.'}},{status:404})}),
 http.get(`${API_BASE}/courses/:courseId/lessons`,()=>envelope(lessons)),
 http.post(`${API_BASE}/courses/:courseId/lessons/:lessonId/complete`,()=>envelope({completed:true,progress_percent:50})),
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
 http.get(`${API_BASE}/enrollments/me`,()=>envelope([])),
 http.post(`${API_BASE}/enrollments/:courseId`,({params})=>envelope({id:'mock-enrollment-01',course_id:String(params.courseId??''),status:'active'})),
 http.get(`${API_BASE}/courses/mine`,()=>envelope(courses)),
 http.get(`${API_BASE}/courses/:courseId/quizzes`,()=>envelope([{id:'quiz-web-01',title:'Les bases du web',description:'Vérifiez les notions essentielles.',question_count:3,passing_score:70,attempts_count:0,best_score:null}])),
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
 http.post(`${API_BASE}/live-sessions`,()=>envelope({id:'mock-live-01',title:'Classe de démonstration',starts_at:new Date(Date.now()+3600000).toISOString(),status:'scheduled',access_mode:'public_waiting'})),
 http.post(`${API_BASE}/live-sessions/:id/start`,()=>envelope({status:'live'})),
 http.post(`${API_BASE}/live-sessions/:id/share-link`,()=>envelope({invite_token:'mock-invite-token'})),
 http.get(`${API_BASE}/live-sessions/:id/requests`,()=>envelope([{id:'mock-request-01',status:'pending',user_id:'mock-learner-02',user:{name:'Moussa Diop'}}])),
 http.patch(`${API_BASE}/live-sessions/:id/requests/:requestId`,()=>envelope({status:'accepted'})),
 http.post(`${API_BASE}/live-sessions/:id/recording/start`,()=>envelope({status:'recording'})),
 http.post(`${API_BASE}/live-sessions/:id/recording/stop`,()=>envelope({status:'stopped'})),
 http.post(`${API_BASE}/live-sessions/:id/end`,()=>envelope({status:'ended'})),
 http.patch(`${API_BASE}/live-sessions/:id/participants/:identity/mute`,()=>envelope({muted:true})),
 http.delete(`${API_BASE}/live-sessions/:id/participants/:identity`,()=>envelope({removed:true})),
 http.patch(`${API_BASE}/live-sessions/:id/participants/:identity/screen-share`,()=>envelope({allowed:true})),
 http.post(`${API_BASE}/live-sessions/:id/requests`,()=>envelope({status:'pending'})),
 http.get(`${API_BASE}/live-sessions/:id/requests/mine`,()=>envelope({status:'pending'})),
 http.get(`${API_BASE}/live-sessions/mine`,()=>envelope([])),
 http.get(`${API_BASE}/users`,()=>envelope([{id:demoUser.id,name:demoUser.name,email:demoUser.email,role:demoUser.role,is_active:true}])),
]
