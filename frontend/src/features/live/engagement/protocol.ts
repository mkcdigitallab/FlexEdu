import { z } from 'zod'
export const engagementTopics={presence:'engagement.presence',reaction:'engagement.reaction',poll:'engagement.poll',hand:'engagement.hand'} as const
export const engagementEnvelopeSchema=z.object({v:z.literal(1),id:z.string().min(1),ts:z.string().datetime(),type:z.string().min(1),payload:z.record(z.string(),z.unknown())})
export type EngagementEnvelope=z.infer<typeof engagementEnvelopeSchema>
export function createEngagementEnvelope(type:string,payload:Record<string,unknown>):EngagementEnvelope{return{v:1,id:crypto.randomUUID(),ts:new Date().toISOString(),type,payload}}
export function parseEngagementEnvelope(bytes:Uint8Array):EngagementEnvelope|null{try{const parsed=engagementEnvelopeSchema.safeParse(JSON.parse(new TextDecoder().decode(bytes)));return parsed.success?parsed.data:null}catch{return null}}
