import { apiRequest } from '../../../lib/api/client'
import type { EngagementEnvelope } from './protocol'

type StoredEvent = EngagementEnvelope & {
  key: string
  liveSessionId: string
}

type LocalReport = {
  session: { title: string; starts_at: string; duration_minutes: number }
  attendance: { joined: number; registered: number; average_presence_percent: number }
  engagement: {
    response_rate: number
    correct_rate: number
    pace: { label: string; count: number }[]
    reactions: { label: string; count: number }[]
    polls: { question: string; options: { label: string; count: number }[] }[]
  }
  generated_at: string
  local_only: true
}

const DATABASE_NAME = 'flexedu-live-engagement'
const STORE_NAME = 'events'
const memoryEvents = new Map<string, StoredEvent>()

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponible'))
      return
    }

    const request = indexedDB.open(DATABASE_NAME, 1)
    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, { keyPath: 'key' })
        store.createIndex('liveSessionId', 'liveSessionId', { unique: false })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Ouverture IndexedDB impossible'))
  })
}

async function saveLocalEvent(liveSessionId: string, event: EngagementEnvelope): Promise<void> {
  const stored: StoredEvent = {
    ...event,
    key: liveSessionId + ':' + event.id,
    liveSessionId,
  }
  memoryEvents.set(stored.key, stored)

  try {
    const database = await openDatabase()
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite')
      transaction.objectStore(STORE_NAME).put(stored)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error ?? new Error('Écriture IndexedDB impossible'))
      transaction.onabort = () => reject(transaction.error ?? new Error('Écriture IndexedDB annulée'))
    })
    database.close()
  } catch {
    // La copie mémoire reste disponible pour la session courante.
  }
}

async function readLocalEvents(liveSessionId: string): Promise<EngagementEnvelope[]> {
  const events = new Map<string, StoredEvent>()
  for (const event of memoryEvents.values()) {
    if (event.liveSessionId === liveSessionId) events.set(event.key, event)
  }

  try {
    const database = await openDatabase()
    const stored = await new Promise<StoredEvent[]>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readonly')
      const request = transaction.objectStore(STORE_NAME).getAll()
      request.onsuccess = () => resolve(request.result as StoredEvent[])
      request.onerror = () => reject(request.error ?? new Error('Lecture IndexedDB impossible'))
    })
    database.close()
    for (const event of stored) {
      if (event.liveSessionId === liveSessionId) events.set(event.key, event)
    }
  } catch {
    // En mode privé ou si IndexedDB est bloqué, on utilise la copie mémoire.
  }

  return [...events.values()]
    .sort((left, right) => left.ts.localeCompare(right.ts))
    .map((stored) => {
      const event = { ...stored }
      delete (event as Partial<StoredEvent>).key
      delete (event as Partial<StoredEvent>).liveSessionId
      return event as EngagementEnvelope
    })
}

function buildLocalReport(events: EngagementEnvelope[]): LocalReport {
  const count = (type: string) => events.filter((event) => event.type === type).length
  const paceValues = ['slower', 'good', 'faster']
  const paceLabels: Record<string, string> = {
    slower: '🐢 Ralentir',
    good: '👌 Le rythme convient',
    faster: '⚡ Accélérer',
  }
  const pace = paceValues.map((value) => ({
    label: paceLabels[value],
    count: events.filter(
      (event) => event.type === 'engagement.reaction' && event.payload.value === value,
    ).length,
  }))

  const polls = events
    .filter((event): event is Extract<EngagementEnvelope, { type: 'engagement.poll.start' }> => event.type === 'engagement.poll.start')
    .map((event) => {
      const options = Array.isArray(event.payload.options)
        ? event.payload.options as { id: string; label: string }[]
        : []
      const pollId = String(event.payload.pollId ?? '')
      return {
        question: String(event.payload.question ?? 'Sondage'),
        options: options.map((option) => ({
          label: option.label,
          count: events.filter(
            (candidate) =>
              candidate.type === 'engagement.poll.vote' &&
              candidate.payload.pollId === pollId &&
              candidate.payload.optionId === option.id,
          ).length,
        })),
      }
    })

  return {
    session: {
      title: 'Rapport local — données de cet appareil',
      starts_at: events[0]?.ts ?? new Date().toISOString(),
      duration_minutes: 0,
    },
    attendance: { joined: 0, registered: 0, average_presence_percent: 0 },
    engagement: {
      response_rate: 0,
      correct_rate: 0,
      pace,
      reactions: [
        { label: 'Vérifications de présence', count: count('engagement.presence.start') },
        { label: 'Réponses reçues', count: count('engagement.presence.answer') },
        { label: 'Mains levées', count: count('engagement.hand.raise') },
      ],
      polls,
    },
    generated_at: new Date().toISOString(),
    local_only: true,
  }
}

export async function persistEngagementEvent(
  liveSessionId: string,
  event: EngagementEnvelope,
): Promise<'remote' | 'local'> {
  try {
    await apiRequest('/live-sessions/' + liveSessionId + '/engagement/events', {
      method: 'POST',
      body: event,
    })
    return 'remote'
  } catch {
    await saveLocalEvent(liveSessionId, event)
    return 'local'
  }
}

export async function getLiveEngagementReport(liveSessionId: string) {
  try {
    return await apiRequest('/live-sessions/' + liveSessionId + '/engagement/report')
  } catch {
    const events = await readLocalEvents(liveSessionId)
    return { data: buildLocalReport(events), meta: { source: 'local' } }
  }
}

export async function exportLiveEngagementReport(liveSessionId: string): Promise<void> {
  try {
    const response = await apiRequest<{ download_url: string }>(
      '/live-sessions/' + liveSessionId + '/engagement/export',
    )
    if (response.data.download_url) {
      window.open(response.data.download_url, '_blank', 'noopener,noreferrer')
      return
    }
  } catch {
    // Tant que l'API n'existe pas, l'export est généré depuis IndexedDB.
  }

  const events = await readLocalEvents(liveSessionId)
  const rows = [
    ['date', 'type', 'payload'],
    ...events.map((event) => [
      event.ts,
      event.type,
      JSON.stringify(event.payload),
    ]),
  ]
  const csv = rows
    .map((row) => row.map((value) => '"' + value.replaceAll('"', '""') + '"').join(';'))
    .join('\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'flexedu-live-' + liveSessionId + '.csv'
  anchor.click()
  URL.revokeObjectURL(url)
}
