import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import {
  HeadObjectCommand,
  GetObjectCommand,
  NotFound,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import {
  AccessToken,
  EncodedFileOutput,
  EncodedFileType,
  EgressClient,
  RoomServiceClient,
  S3Upload,
  TrackSource,
} from 'livekit-server-sdk'
import { env } from '../../config/env.js'
import { logger } from '../../config/logger.js'
import {
  AppError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../shared/errors.js'
import type { RequesterContext } from '../courses/course.service.js'
import { LiveSessionRepository } from './live-session.repository.js'
import type { CreateLiveSessionInput, UpdateLiveSessionInput } from './live-session.schema.js'
import { LiveSession } from './live-session.model.js'

type RoomServiceClientLike = {
  deleteRoom(roomName: string): Promise<unknown>
  getParticipant?(roomName: string, identity: string): Promise<{ tracks?: Array<{ sid: string }>; metadata?: string }>
  mutePublishedTrack?(roomName: string, identity: string, trackSid: string, muted: boolean): Promise<unknown>
  updateParticipant?(roomName: string, identity: string, metadata?: string, permission?: { canPublish?: boolean; canPublishSources?: TrackSource[] }): Promise<unknown>
  removeParticipant?(
    roomName: string,
    identity: string,
    options?: { revokeTokenTs?: bigint },
  ): Promise<unknown>
}

export class LiveSessionService {
  constructor(
    private readonly repository: LiveSessionRepository,
    private readonly createRoomServiceClient: (
      apiUrl: string,
      apiKey: string,
      apiSecret: string,
    ) => RoomServiceClientLike = (apiUrl, apiKey, apiSecret) =>
      new RoomServiceClient(apiUrl, apiKey, apiSecret),
  ) {}

  async listMine(requester: RequesterContext) {
    const sessions =
      requester.role === 'teacher' || requester.role === 'admin'
        ? await this.repository.listForTeacher(requester.userId)
        : await this.repository.listForLearner(requester.userId)
    return sessions.map((session) => session.toSafeJSON())
  }

  async getJoinPreview(id: string, requester: RequesterContext, inviteToken?: string) {
    const session = await this.getSession(id)
    const canManage =
      requester.role === 'admin' ||
      (requester.role === 'teacher' && session.teacherId === requester.userId)
    const isEnrolled =
      requester.role === 'learner' &&
      Boolean(
        await this.repository.hasActiveEnrollment(requester.userId, session.courseId),
      )
    const hasInviteAccess =
      (session.accessMode === 'public' || session.accessMode === 'public_waiting') &&
      this.inviteTokenMatches(session, inviteToken)
    const joinRequest =
      !canManage && !isEnrolled && session.accessMode === 'public_waiting'
        ? await this.repository.findJoinRequest(session.id, requester.userId)
        : null
    if (!canManage && !isEnrolled && !hasInviteAccess && joinRequest?.status !== 'accepted') {
      throw new NotFoundError('Live introuvable.')
    }

    return {
      ...session.toSafeJSON(),
      access: {
        requires_request:
          !canManage &&
          !isEnrolled &&
          session.accessMode === 'public_waiting' &&
          joinRequest?.status !== 'accepted' &&
          joinRequest?.status !== 'rejected',
        request_status: joinRequest?.status ?? null,
      },
    }
  }

  async create(input: CreateLiveSessionInput, requester: RequesterContext) {
    const course = await this.repository.findCourse(input.course_id)
    if (!course || course.status !== 'published') {
      throw new NotFoundError('Formation publiée introuvable.')
    }
    if (requester.role !== 'admin' && course.teacherId !== requester.userId) {
      throw new ForbiddenError('Vous ne pouvez planifier un live que pour votre formation.')
    }

    const startsAt = new Date(input.starts_at)
    if (startsAt.getTime() <= Date.now()) {
      throw new AppError(400, 'INVALID_START_TIME', 'La date du live doit être dans le futur.')
    }

    const id = randomUUID()
    const session = await this.repository.create({
      id,
      courseId: course.id,
      teacherId: course.teacherId,
      title: input.title,
      startsAt,
      durationMinutes: input.duration_minutes,
      accessMode: input.access_mode,
      publicTokenHash: null,
      roomName: `forma-${id}`,
    })
    return session.toSafeJSON()
  }

  async update(id: string, input: UpdateLiveSessionInput, requester: RequesterContext) {
    const session = await this.getManagedSession(id, requester)
    if (session.status !== 'scheduled') {
      throw new ConflictError('Seuls les lives planifiés peuvent être modifiés.')
    }
    if (input.starts_at) {
      const startsAt = new Date(input.starts_at)
      if (startsAt.getTime() <= Date.now()) {
        throw new AppError(400, 'INVALID_START_TIME', 'La date du live doit être dans le futur.')
      }
      session.startsAt = startsAt
    }
    if (input.title !== undefined) session.title = input.title
    if (input.duration_minutes !== undefined) {
      session.durationMinutes = input.duration_minutes
    }
    await session.save()
    return session.toSafeJSON()
  }

  async cancel(id: string, requester: RequesterContext) {
    const session = await this.getManagedSession(id, requester)
    if (session.status !== 'scheduled') {
      throw new ConflictError('Seuls les lives planifiés peuvent être annulés.')
    }
    session.status = 'cancelled'
    await session.save()
    return session.toSafeJSON()
  }

  async start(id: string, requester: RequesterContext) {
    const session = await this.getManagedSession(id, requester)
    if (session.status !== 'scheduled') {
      throw new ConflictError('Ce live ne peut pas être démarré.')
    }
    session.status = 'live'
    await session.save()
    return session.toSafeJSON()
  }

  async end(id: string, requester: RequesterContext) {
    const session = await this.getManagedSession(id, requester)
    if (session.status !== 'live') {
      throw new ConflictError('Ce live n’est pas en cours.')
    }
    if (session.egressId && session.recordingStatus === 'recording') {
      await this.egressClient().stopEgress(session.egressId)
      session.recordingStatus = 'processing'
    }
    session.status = 'ended'
    await session.save()

    // La session est déjà terminée en base : une erreur LiveKit ne doit pas annuler cette transition.
    try {
      const { apiKey, apiSecret, apiUrl } = this.requireLiveKitConfig()
      await this.createRoomServiceClient(apiUrl, apiKey, apiSecret).deleteRoom(session.roomName)
    } catch (error) {
      if (!this.isRoomNotFoundError(error)) {
        logger.error(
          { err: error, liveSessionId: session.id, roomName: session.roomName },
          'Impossible de fermer la salle LiveKit après la fin du live.',
        )
      }
    }

    return session.toSafeJSON()
  }

  async createJoinToken(
    id: string,
    requester: RequesterContext,
    inviteToken?: string,
  ) {
    const session = await this.getSession(id)
    if (session.status !== 'live') {
      throw new ConflictError('Ce live n’est pas actuellement ouvert.')
    }
    const canManage =
      requester.role === 'admin' ||
      (requester.role === 'teacher' && session.teacherId === requester.userId)
    const isEnrolled =
      requester.role === 'learner' &&
      Boolean(
        await this.repository.hasActiveEnrollment(requester.userId, session.courseId),
      )
    const joinRequest =
      !canManage && !isEnrolled && session.accessMode === 'public_waiting'
        ? await this.repository.findJoinRequest(session.id, requester.userId)
        : null
    const hasInviteAccess =
      session.accessMode === 'public' && this.inviteTokenMatches(session, inviteToken)
    if (
      !canManage &&
      !isEnrolled &&
      !hasInviteAccess &&
      joinRequest?.status !== 'accepted'
    ) {
      throw new NotFoundError('Live introuvable.')
    }

    const { apiKey, apiSecret, serverUrl } = this.requireLiveKitConfig()
    const token = new AccessToken(apiKey, apiSecret, {
      identity: requester.userId,
      name: requester.name?.trim() || 'Participant',
      metadata: JSON.stringify({ role: requester.role }),
      ttl: '2h',
    })
    token.addGrant({
      roomJoin: true,
      room: session.roomName,
      canPublish: true,
      canPublishSources: canManage
        ? [TrackSource.CAMERA, TrackSource.MICROPHONE, TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO]
        : [TrackSource.CAMERA, TrackSource.MICROPHONE],
      canSubscribe: true,
      canPublishData: true,
    })
    return {
      token: await token.toJwt(),
      server_url: serverUrl,
      can_publish: true,
      can_share_screen: canManage,
      session: session.toSafeJSON(),
    }
  }

  async requestAccess(id: string, inviteToken: string, requester: RequesterContext) {
    const session = await this.getSession(id)
    if (session.status !== 'live') {
      throw new ConflictError('Ce live n’est pas actuellement ouvert.')
    }

    const canManage =
      requester.role === 'admin' ||
      (requester.role === 'teacher' && session.teacherId === requester.userId)
    const isEnrolled =
      requester.role === 'learner' &&
      Boolean(
        await this.repository.hasActiveEnrollment(requester.userId, session.courseId),
      )
    if (canManage || isEnrolled) {
      return { status: 'direct' as const, session: session.toSafeJSON() }
    }
    if (
      (session.accessMode !== 'public' && session.accessMode !== 'public_waiting') ||
      !this.inviteTokenMatches(session, inviteToken)
    ) {
      throw new NotFoundError('Lien de participation introuvable.')
    }
    if (session.accessMode === 'public') {
      return { status: 'direct' as const, session: session.toSafeJSON() }
    }

    const joinRequest = await this.repository.findOrCreateJoinRequest(
      session.id,
      requester.userId,
    )
    return { status: joinRequest.status, session: session.toSafeJSON() }
  }

  async getMyJoinRequest(id: string, requester: RequesterContext) {
    const session = await this.getSession(id)
    const joinRequest = await this.repository.findJoinRequest(session.id, requester.userId)
    if (!joinRequest) throw new NotFoundError('Aucune demande d’accès trouvée.')
    return joinRequest.toSafeJSON()
  }

  async listJoinRequests(id: string, requester: RequesterContext) {
    const session = await this.getManagedSession(id, requester)
    if (session.accessMode !== 'public_waiting') {
      throw new ConflictError('Cette séance n’utilise pas de salle d’attente.')
    }
    const requests = await this.repository.listPendingJoinRequests(session.id)
    return requests.map((joinRequest) => joinRequest.toSafeJSON())
  }

  async decideJoinRequest(
    id: string,
    requestId: string,
    status: 'accepted' | 'rejected',
    requester: RequesterContext,
  ) {
    const session = await this.getManagedSession(id, requester)
    if (session.accessMode !== 'public_waiting') {
      throw new ConflictError('Cette séance n’utilise pas de salle d’attente.')
    }
    const joinRequest = await this.repository.findJoinRequestById(requestId)
    if (!joinRequest || joinRequest.liveSessionId !== session.id) {
      throw new NotFoundError('Demande d’accès introuvable.')
    }
    const updated = await this.repository.decideJoinRequest(
      requestId,
      session.id,
      status,
    )
    if (!updated) {
      throw new ConflictError('Cette demande a déjà été traitée.')
    }
    joinRequest.status = status
    return joinRequest.toSafeJSON()
  }

  async setScreenSharePermission(
    id: string,
    identity: string,
    allowed: boolean,
    requester: RequesterContext,
  ) {
    const session = await this.getManagedSession(id, requester)
    if (session.status !== 'live') {
      throw new ConflictError('La session n’est plus en cours.')
    }
    if (identity === requester.userId || identity === session.teacherId) {
      throw new ForbiddenError('Cette autorisation concerne un apprenant de la session.')
    }
    const { apiKey, apiSecret, apiUrl } = this.requireLiveKitConfig()
    const roomService = this.createRoomServiceClient(apiUrl, apiKey, apiSecret)
    if (!roomService.getParticipant || !roomService.updateParticipant) {
      throw new AppError(503, 'LIVEKIT_PERMISSION_UPDATE_UNAVAILABLE', 'La gestion des autorisations de partage est indisponible.')
    }
    const participant = await roomService.getParticipant(session.roomName, identity)
    if (!participant) throw new NotFoundError('Participant introuvable dans cette salle.')
    let participantRole = ''
    try {
      participantRole = JSON.parse(participant.metadata || '{}').role || ''
    } catch {
      participantRole = ''
    }
    if (participantRole !== 'learner') {
      throw new ForbiddenError('Seuls les apprenants peuvent demander un partage d’écran.')
    }
    const sources = [TrackSource.CAMERA, TrackSource.MICROPHONE]
    if (allowed) sources.push(TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO)
    await roomService.updateParticipant(session.roomName, identity, undefined, {
      canPublish: true,
      canPublishSources: sources,
    })
    return { identity, screen_share_allowed: allowed }
  }

  async muteParticipant(
    id: string,
    identity: string,
    trackSid: string,
    requester: RequesterContext,
  ) {
    const session = await this.getManagedSession(id, requester)
    if (session.status !== 'live') {
      throw new ConflictError('La session n’est plus en cours.')
    }
    if (identity === requester.userId || identity === session.teacherId) {
      throw new ForbiddenError('Vous ne pouvez pas couper le micro du formateur.')
    }

    const { apiKey, apiSecret, apiUrl } = this.requireLiveKitConfig()
    const roomService = this.createRoomServiceClient(apiUrl, apiKey, apiSecret)
    if (!roomService.getParticipant || !roomService.mutePublishedTrack) {
      throw new AppError(503, 'LIVEKIT_MODERATION_UNAVAILABLE', 'La modération audio LiveKit est indisponible.')
    }
    const participant = await roomService.getParticipant(session.roomName, identity)
    if (!participant.tracks?.some((track) => track.sid === trackSid)) {
      throw new NotFoundError('Piste audio introuvable pour ce participant.')
    }
    await roomService.mutePublishedTrack(session.roomName, identity, trackSid, true)
    return { muted: true }
  }

  async removeParticipant(
    id: string,
    identity: string,
    requester: RequesterContext,
  ) {
    const session = await this.getManagedSession(id, requester)
    if (session.status !== 'live') {
      throw new ConflictError('La session n’est plus en cours.')
    }
    if (identity === requester.userId || identity === session.teacherId) {
      throw new ForbiddenError('Vous ne pouvez pas retirer le formateur de la session.')
    }

    const { apiKey, apiSecret, apiUrl } = this.requireLiveKitConfig()
    const roomService = this.createRoomServiceClient(apiUrl, apiKey, apiSecret)
    if (!roomService.removeParticipant) {
      throw new AppError(503, 'LIVEKIT_MODERATION_UNAVAILABLE', 'La modération LiveKit est indisponible.')
    }
    await roomService.removeParticipant(
      session.roomName,
      identity,
      { revokeTokenTs: BigInt(Math.floor(Date.now() / 1000)) },
    )
    return { removed: true }
  }

  async createPublicLink(id: string, requester: RequesterContext) {
    const session = await this.getManagedSession(id, requester)
    if (session.accessMode === 'course') {
      throw new ConflictError('Cette séance est réservée aux apprenants inscrits.')
    }
    if (session.status === 'ended' || session.status === 'cancelled') {
      throw new ConflictError('Cette séance ne peut plus recevoir de nouveaux liens.')
    }

    const inviteToken = randomBytes(32).toString('base64url')
    session.publicTokenHash = this.hashInviteToken(inviteToken)
    await session.save()
    return { invite_token: inviteToken }
  }

  async startRecording(id: string, requester: RequesterContext) {
    const session = await this.getManagedSession(id, requester)
    if (session.status !== 'live') {
      throw new ConflictError('Le live doit être en cours pour démarrer l’enregistrement.')
    }
    if (session.recordingStatus === 'recording') {
      throw new ConflictError('Un enregistrement est déjà en cours.')
    }
    const storage = this.requireStorageConfig()
    const filepath = `${session.id}/recording.mp4`
    const output = new EncodedFileOutput({
      filepath,
      fileType: EncodedFileType.MP4,
      output: {
        case: 's3',
        value: new S3Upload({
          accessKey: storage.accessKey,
          secret: storage.secretKey,
          bucket: storage.bucket,
          region: storage.region,
          endpoint: storage.endpoint ?? '',
          forcePathStyle: Boolean(storage.endpoint),
        }),
      },
    })
    const info = await this.egressClient().startRoomCompositeEgress(
      session.roomName,
      { file: output },
    )
    session.egressId = info.egressId
    session.recordingKey = filepath
    session.recordingStatus = 'recording'
    await session.save()
    return session.toSafeJSON()
  }

  async stopRecording(id: string, requester: RequesterContext) {
    const session = await this.getManagedSession(id, requester)
    if (session.recordingStatus !== 'recording' || !session.egressId) {
      throw new ConflictError('Aucun enregistrement n’est en cours.')
    }
    await this.egressClient().stopEgress(session.egressId)
    session.recordingStatus = 'processing'
    await session.save()
    return session.toSafeJSON()
  }

  async getRecordingUrl(id: string, requester: RequesterContext) {
    const session = await this.getSession(id)
    const isManager =
      requester.role === 'admin' ||
      (requester.role === 'teacher' && session.teacherId === requester.userId)
    const isEnrolled =
      requester.role === 'learner' &&
      Boolean(
        await this.repository.hasActiveEnrollment(requester.userId, session.courseId),
      )
    if (!isManager && !isEnrolled) throw new NotFoundError('Enregistrement introuvable.')
    if (!session.recordingKey || session.recordingStatus === 'idle') {
      throw new NotFoundError('Aucun enregistrement disponible.')
    }

    const storage = this.requireStorageConfig()
    try {
      await this.s3Client(storage).send(
        new HeadObjectCommand({
          Bucket: storage.bucket,
          Key: session.recordingKey,
        }),
      )
    } catch (error) {
      if (error instanceof NotFound) {
        throw new ConflictError('L’enregistrement est encore en cours de traitement.')
      }
      throw error
    }
    session.recordingStatus = 'ready'
    await session.save()
    const url = await getSignedUrl(
      this.s3Client(storage),
      new GetObjectCommand({
        Bucket: storage.bucket,
        Key: session.recordingKey,
      }),
      { expiresIn: 300 },
    )
    return { url, expires_in: 300 }
  }

  private async getSession(id: string): Promise<LiveSession> {
    const session = await this.repository.findById(id)
    if (!session) throw new NotFoundError('Live introuvable.')
    return session
  }

  private async getManagedSession(
    id: string,
    requester: RequesterContext,
  ): Promise<LiveSession> {
    const session = await this.getSession(id)
    if (requester.role !== 'admin' && session.teacherId !== requester.userId) {
      throw new NotFoundError('Live introuvable.')
    }
    return session
  }

  private hashInviteToken(token: string): string {
    return createHash('sha256').update(token).digest('hex')
  }

  private inviteTokenMatches(session: LiveSession, token?: string): boolean {
    if (!session.publicTokenHash || !token) return false
    const expected = Buffer.from(session.publicTokenHash, 'hex')
    const actual = Buffer.from(this.hashInviteToken(token), 'hex')
    return expected.length === actual.length && timingSafeEqual(expected, actual)
  }

  private isRoomNotFoundError(error: unknown): boolean {
    const message = error instanceof Error ? error.message : String(error)
    return /no\\s+room\\s+found|(?:room|resource).*(?:not[_ ]found|does not exist)|(?:not[_ ]found|does not exist).*(?:room|resource)/i.test(
      message,
    )
  }

  private egressClient(): EgressClient {
    const { apiKey, apiSecret, apiUrl } = this.requireLiveKitConfig()
    return new EgressClient(apiUrl, apiKey, apiSecret)
  }

  private requireLiveKitConfig() {
    if (!env.LIVEKIT_URL || !env.LIVEKIT_API_KEY || !env.LIVEKIT_API_SECRET) {
      throw new AppError(
        503,
        'LIVEKIT_NOT_CONFIGURED',
        'Configurez LIVEKIT_URL, LIVEKIT_API_KEY et LIVEKIT_API_SECRET côté serveur.',
      )
    }
    let endpoint: URL
    try {
      endpoint = new URL(env.LIVEKIT_URL)
    } catch {
      throw new AppError(503, 'LIVEKIT_NOT_CONFIGURED', 'LIVEKIT_URL n’est pas une URL valide.')
    }
    if (!['ws:', 'wss:', 'http:', 'https:'].includes(endpoint.protocol)) {
      throw new AppError(
        503,
        'LIVEKIT_NOT_CONFIGURED',
        'LIVEKIT_URL doit utiliser ws, wss, http ou https.',
      )
    }
    const host = endpoint.host
    const secure = endpoint.protocol === 'wss:' || endpoint.protocol === 'https:'
    return {
      serverUrl: `${secure ? 'wss' : 'ws'}://${host}`,
      apiUrl: `${secure ? 'https' : 'http'}://${host}`,
      apiKey: env.LIVEKIT_API_KEY,
      apiSecret: env.LIVEKIT_API_SECRET,
    }
  }

  private requireStorageConfig() {
    if (
      !env.LIVEKIT_S3_BUCKET ||
      !env.LIVEKIT_S3_REGION ||
      !env.LIVEKIT_S3_ACCESS_KEY ||
      !env.LIVEKIT_S3_SECRET_KEY
    ) {
      throw new AppError(
        503,
        'RECORDING_STORAGE_NOT_CONFIGURED',
        'Configurez le bucket S3 compatible côté serveur pour utiliser les enregistrements.',
      )
    }
    return {
      bucket: env.LIVEKIT_S3_BUCKET,
      region: env.LIVEKIT_S3_REGION,
      accessKey: env.LIVEKIT_S3_ACCESS_KEY,
      secretKey: env.LIVEKIT_S3_SECRET_KEY,
      endpoint: env.LIVEKIT_S3_ENDPOINT,
    }
  }

  private s3Client(storage: ReturnType<LiveSessionService['requireStorageConfig']>) {
    return new S3Client({
      region: storage.region,
      ...(storage.endpoint
        ? { endpoint: storage.endpoint, forcePathStyle: true }
        : {}),
      credentials: {
        accessKeyId: storage.accessKey,
        secretAccessKey: storage.secretKey,
      },
    })
  }
}
