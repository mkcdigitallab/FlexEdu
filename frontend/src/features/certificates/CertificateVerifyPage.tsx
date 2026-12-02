import { useQuery } from '@tanstack/react-query'
import { useParams, Link } from 'react-router-dom'
import { CheckCircle2, ShieldCheck } from 'lucide-react'
import { apiRequest } from '../../lib/api/client'
type Verification={valid:boolean;certificate_id:string;learner_name:string;course_title:string;issued_at:string}
export function CertificateVerifyPage(){
 const {certificateId=''}=useParams();const query=useQuery({queryKey:['certificate-verify',certificateId],queryFn:()=>apiRequest<Verification>('/certificates/'+certificateId+'/verify',{auth:false})});const certificate=query.data?.data
 return <section className="page-wrap state-page"><span className="eyebrow"><ShieldCheck size={15}/> Vérification publique</span>{query.isLoading&&<p>Vérification en cours…</p>}{query.isError||!certificate?<><h1>Certificat introuvable.</h1><p>Ce code ne correspond à aucun certificat vérifiable.</p></>:<><span className="certificate-valid"><CheckCircle2 size={22}/> Certificat authentique</span><h1>{certificate.course_title}</h1><p>Ce certificat a été délivré à {certificate.learner_name} le {new Date(certificate.issued_at).toLocaleDateString('fr-FR')}.</p></>}<Link className="button button-primary" to="/">Retour à FlexEdu</Link></section>
}