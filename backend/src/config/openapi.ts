
const json = (schema: unknown) => ({
  content: { 'application/json': { schema } },
})

const body = (schema: string) => ({
  required: true,
  ...json({ $ref: `#/components/schemas/${schema}` }),
})

const error = (description: string) => ({
  description,
  ...json({ $ref: '#/components/schemas/ApiError' }),
})

const secured = { security: [{ bearerAuth: [] }] }

export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'FlexEdu API',
    version: '1.0.0',
    description:
      'API de la plateforme e-learning FlexEdu : comptes, formations, leçons, inscriptions et classes en direct.',
  },
  servers: [{ url: 'http://localhost:3000/api', description: 'Développement local' }],
    tags: [
    { name: 'System' },
    { name: 'Authentication' },
    { name: 'Profile' },
    { name: 'Teachers' },
    { name: 'Certificates' },
    { name: 'Quizzes' },
    { name: 'Sessions' },
    { name: 'Users administration' },
    { name: 'Authorization demos' },
    { name: 'Courses',description:'Courses, modules et leçons' },
  ],

  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      ApiError: {
        type: 'object',
        required: ['success', 'error', 'request_id'],
        properties: {
          success: { type: 'boolean', const: false },
          error: {
            type: 'object',
            required: ['code', 'message'],
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              message: { type: 'string' },
              details: {},
            },
          },
          request_id: { type: 'string', format: 'uuid' },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          role: { type: 'string', enum: ['admin', 'teacher', 'learner'] },
          is_active: { type: 'boolean' },
          email_verified: { type: 'boolean' },
          email_verified_at: { type: ['string', 'null'], format: 'date-time' },
          last_login_at: { type: ['string', 'null'], format: 'date-time' },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      TokenPair: {
        type: 'object',
        properties: {
          access_token: { type: 'string' },
          refresh_token: { type: 'string' },
          token_type: { type: 'string', const: 'Bearer' },
          expires_in: { type: 'integer', example: 900 },
          session_id: { type: 'string', format: 'uuid' },
        },
      },
      Session: {
        type: 'object',
        properties: {
          session_id: { type: 'string', format: 'uuid' },
          ip_address: { type: ['string', 'null'] },
          user_agent: { type: ['string', 'null'] },
          last_used_at: { type: 'string', format: 'date-time' },
          expires_at: { type: 'string', format: 'date-time' },
          is_current: { type: 'boolean' },
        },
      },
      RegisterInput: {
        type: 'object',
        required: ['name', 'email', 'password', 'password_confirmation'],
        properties: {
          name: { type: 'string', example: 'Awa Ndiaye' },
          email: { type: 'string', format: 'email', example: 'awa@example.com' },
          password: { type: 'string', format: 'password', example: 'Secret123!' },
          password_confirmation: {
            type: 'string',
            format: 'password',
            example: 'Secret123!',
          },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email',example:'teacher@flexedu.test' },
          password: { type: 'string', format: 'password',example: 'Password123!'},
        },
      },
      RefreshInput: {
        type: 'object',
        required: ['refresh_token'],
        properties: { refresh_token: { type: 'string' } },
      },
      ForgotPasswordInput: {
        type: 'object',
        required: ['email'],
        properties: { email: { type: 'string', format: 'email' } },
      },
      ResetPasswordInput: {
        type: 'object',
        required: ['token', 'password', 'password_confirmation'],
        properties: {
          token: { type: 'string' },
          password: { type: 'string', format: 'password' },
          password_confirmation: { type: 'string', format: 'password' },
        },
      },
      VerifyEmailInput: {
        type: 'object',
        required: ['token'],
        properties: { token: { type: 'string' } },
      },
      UpdateProfileInput: {
        type: 'object',
        minProperties: 1,
        properties: {
          name: { type: 'string', minLength: 2, maxLength: 120 },
          bio: { type: ['string', 'null'], maxLength: 2000 },
          avatar_key: { type: ['string', 'null'], maxLength: 512 },
        },
      },
      ChangePasswordInput: {
        type: 'object',
        required: ['current_password', 'password', 'password_confirmation'],
        properties: {
          current_password: { type: 'string', format: 'password' },
          password: { type: 'string', format: 'password' },
          password_confirmation: { type: 'string', format: 'password' },
        },
      },
      ChangeEmailInput: {
        type: 'object',
        required: ['email', 'current_password'],
        properties: {
          email: { type: 'string', format: 'email' },
          current_password: { type: 'string', format: 'password' },
        },
      },
      DeactivateAccountInput: {
        type: 'object',
        required: ['current_password', 'confirmation'],
        properties: {
          current_password: { type: 'string', format: 'password' },
          confirmation: { type: 'string', const: 'DESACTIVER' },
        },
      },
      UpdateUserRoleInput: {
        type: 'object',
        required: ['role'],
        properties: {
          role: { type: 'string', enum: ['admin', 'teacher', 'learner'] },
        },
      },
      UpdateUserActiveInput: {
        type: 'object',
        required: ['is_active'],
        properties: {
          is_active: { type: 'boolean' },
        },
      },
      CreateUserInput: {
        allOf: [
          { $ref: '#/components/schemas/RegisterInput' },
          {
            type: 'object',
            required: ['role'],
            properties: {
              role: { type: 'string', enum: ['admin', 'teacher', 'learner'] },
              is_active: { type: 'boolean', default: true },
              email_verified: { type: 'boolean', default: false },
            },
          },
        ],
      },
            LessonResource: { type: 'object', required: ['id', 'lesson_id', 'title', 'mime_type', 'size_bytes', 'created_at'], properties: { id: { type: 'string', format: 'uuid' }, lesson_id: { type: 'string', format: 'uuid' }, title: { type: 'string', maxLength: 160 }, mime_type: { type: 'string' }, size_bytes: { type: 'integer', minimum: 1 }, created_at: { type: 'string', format: 'date-time' } } },
      Category: { type: 'object', required: ['id', 'name', 'slug', 'position', 'is_active'], properties: { id: { type: 'string', format: 'uuid' }, name: { type: 'string', maxLength: 80 }, slug: { type: 'string', maxLength: 80 }, description: { type: ['string', 'null'] }, position: { type: 'integer' }, is_active: { type: 'boolean' } } },
      CourseModule: {
        type: 'object', required: ['id', 'course_id', 'title', 'position', 'is_published'],
        properties: { id: { type: 'string', format: 'uuid' }, course_id: { type: 'string', format: 'uuid' }, title: { type: 'string', maxLength: 120 }, description: { type: ['string', 'null'] }, position: { type: 'integer', minimum: 1 }, is_published: { type: 'boolean' }, created_at: { type: 'string', format: 'date-time' }, updated_at: { type: 'string', format: 'date-time' } },
      },
      Course: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          teacher_id: { type: 'string', format: 'uuid' },
          title: { type: 'string', maxLength: 160, example: 'Introduction à TypeScript' },
          description: { type: ['string', 'null'] },
          level: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'] },
          category: { type: 'string', example: 'dev', description: 'Slug de catégorie. Les anciennes valeurs Dev/Data restent acceptées.' },
          status: { type: 'string', enum: ['draft', 'published', 'archived'] },
          teacher: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              name: { type: 'string' },
            },
          },
          published_at: { type: ['string', 'null'], format: 'date-time' },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      Lesson: {
        type: 'object',
        required: ['id', 'course_id', 'title', 'content', 'module_title', 'position', 'is_published', 'is_preview'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          course_id: { type: 'string', format: 'uuid' },
          module_id: { type: 'string', format: 'uuid' },
          title: { type: 'string', maxLength: 160 },
          slug: { type: 'string', maxLength: 180 },
          lesson_type: { type: 'string', enum: ['video', 'text', 'document', 'quiz', 'external_link'] },
          content_format: { type: 'string', const: 'markdown' },
          description: { type: ['string', 'null'] },
          content: { type: 'string', description: 'Contenu Markdown assaini côté serveur.' },
          video_url: { type: ['string', 'null'], format: 'uri' },
          duration_minutes: { type: ['integer', 'null'], minimum: 1 },
          module_title: { type: 'string', maxLength: 120 },
          position: { type: 'integer', minimum: 1 },
          is_published: { type: 'boolean' },
          is_preview: { type: 'boolean' },
          is_completed: { type: 'boolean' },
          is_locked: { type: 'boolean' },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      CreateLessonInput: {
        type: 'object',
        required: ['title', 'content'],
        properties: {
          title: { type: 'string', minLength: 3, maxLength: 160 },
          slug: { type: 'string', maxLength: 180 },
          lesson_type: { type: 'string', enum: ['video', 'text', 'document', 'quiz', 'external_link'], default: 'text' },
          content_format: { type: 'string', const: 'markdown', default: 'markdown' },
          module_id: { type: 'string', format: 'uuid' },
          module_title: { type: 'string', minLength: 1, maxLength: 120, default: 'Module 1' },
          description: { type: ['string', 'null'], maxLength: 500 },
          content: { type: 'string', minLength: 1, maxLength: 100000 },
          video_url: { type: ['string', 'null'], format: 'uri' },
          duration_minutes: { type: ['integer', 'null'], minimum: 1, maximum: 1000 },
          position: { type: 'integer', minimum: 1, maximum: 10000 },
          is_published: { type: 'boolean', default: false },
          is_preview: { type: 'boolean', default: false, description: 'Leçon consultable gratuitement sans inscription.' },
        },
      },
      UpdateLessonInput: {
        type: 'object',
        minProperties: 1,
        properties: {
          title: { type: 'string', minLength: 3, maxLength: 160 },
          slug: { type: 'string', maxLength: 180 },
          lesson_type: { type: 'string', enum: ['video', 'text', 'document', 'quiz', 'external_link'] },
          content_format: { type: 'string', const: 'markdown' },
          module_id: { type: 'string', format: 'uuid' },
          module_title: { type: 'string', minLength: 1, maxLength: 120 },
          description: { type: ['string', 'null'], maxLength: 500 },
          content: { type: 'string', minLength: 1, maxLength: 100000 },
          video_url: { type: ['string', 'null'], format: 'uri' },
          duration_minutes: { type: ['integer', 'null'], minimum: 1, maximum: 1000 },
          position: { type: 'integer', minimum: 1, maximum: 10000 },
          is_published: { type: 'boolean' },
          is_preview: { type: 'boolean' },
        },
      },
      LiveSessionCreateInput: {
        type: 'object',
        required: ['course_id', 'title', 'starts_at', 'duration_minutes'],
        properties: {
          course_id: { type: 'string', format: 'uuid' },
          title: { type: 'string', minLength: 3, maxLength: 120 },
          starts_at: { type: 'string', format: 'date-time' },
          duration_minutes: { type: 'integer', minimum: 15, maximum: 240 },
          access_mode: { type: 'string', enum: ['course', 'public', 'public_waiting'], default: 'course' },
        },
      },
      LiveSessionUpdateInput: {
        type: 'object',
        minProperties: 1,
        properties: {
          title: { type: 'string', minLength: 3, maxLength: 120 },
          starts_at: { type: 'string', format: 'date-time' },
          duration_minutes: { type: 'integer', minimum: 15, maximum: 240 },
        },
      },
      LiveSessionJoinInput: {
        type: 'object',
        properties: { invite_token: { type: 'string', minLength: 32, maxLength: 128 } },
      },
      LiveSessionAccessRequestInput: {
        type: 'object',
        required: ['invite_token'],
        properties: { invite_token: { type: 'string', minLength: 32, maxLength: 128 } },
      },
      LiveJoinDecisionInput: {
        type: 'object',
        required: ['status'],
        properties: { status: { type: 'string', enum: ['accepted', 'rejected'] } },
      },
      ScreenSharePermissionInput: {
        type: 'object',
        required: ['allowed'],
        properties: { allowed: { type: 'boolean' } },
      },
      MuteParticipantInput: {
        type: 'object',
        required: ['track_sid'],
        properties: { track_sid: { type: 'string', minLength: 1, maxLength: 128 } },
      },
      PaginationMeta: {
        type: 'object',
        properties: {
          page: { type: 'integer', example: 1 },
          per_page: { type: 'integer', example: 20 },
          total: { type: 'integer', example: 3 },
          total_pages: { type: 'integer', example: 1 },
        },
      },
      CreateCourseInput: {
        type: 'object',
        required: ['title'],
        properties: {
          title: {
            type: 'string',
            minLength: 3,
            maxLength: 160,
            example: 'Maîtriser Docker et Node.js',
          },
          description: {
            type: ['string', 'null'],
            maxLength: 5000,
            example: 'Déployez vos API en production.',
          },
          level: {
            type: 'string',
            enum: ['beginner', 'intermediate', 'advanced'],
            default: 'beginner',
          },
          category: {
            type: 'string',
            example: 'dev',
            description: 'Slug d’une catégorie active. Dev/Data restent acceptés comme alias historiques.',
            default: 'other',
          },
          slug: { type: 'string', maxLength: 180 },
          language: { type: 'string', maxLength: 8, default: 'fr' },
          cover_image_key: { type: ['string', 'null'], maxLength: 512 },
          estimated_duration_minutes: { type: ['integer', 'null'], minimum: 1 },
          learning_objectives: { type: 'array', maxItems: 20, items: { type: 'string', maxLength: 300 } },
          prerequisites: { type: ['string', 'null'], maxLength: 3000 },
          price_cents: { type: 'integer', minimum: 0, default: 0 },
          currency: { type: 'string', minLength: 3, maxLength: 3, default: 'XOF' },
        },
      },
      UpdateCourseInput: {
        type: 'object',
        properties: {
          title: { type: 'string', minLength: 3, maxLength: 160 },
          description: { type: ['string', 'null'], maxLength: 5000 },
          level: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'] },
          category: { type: 'string', example: 'dev' },
          slug: { type: 'string' },
          language: { type: 'string', example: 'fr' },
          cover_image_key: { type: ['string', 'null'] },
          estimated_duration_minutes: { type: ['integer', 'null'] },
          learning_objectives: { type: 'array', items: { type: 'string' } },
          prerequisites: { type: ['string', 'null'] },
          price_cents: { type: 'integer', minimum: 0 },
          currency: { type: 'string', minLength: 3, maxLength: 3 },
          rating_average: { type: 'number', minimum: 0, maximum: 5 },
          rating_count: { type: 'integer', minimum: 0 },
          status: { type: 'string', enum: ['draft', 'published', 'archived'] },
        },
      },
      CreateQuizInput: {
        type: 'object',
        required: ['title', 'questions'],
        properties: {
          title: { type: 'string', minLength: 3, maxLength: 160 },
          module_id: { type: ['string', 'null'], format: 'uuid' },
          lesson_id: { type: ['string', 'null'], format: 'uuid' },
          passing_score: { type: 'integer', minimum: 1, maximum: 100, default: 70 },
          max_attempts: { type: ['integer', 'null'], minimum: 1, maximum: 20 },
          time_limit_minutes: { type: ['integer', 'null'], minimum: 1, maximum: 240 },
          shuffle_questions: { type: 'boolean', default: false },
          is_published: { type: 'boolean', default: false },
          questions: { type: 'array', minItems: 1, maxItems: 50, items: { $ref: '#/components/schemas/QuizQuestionInput' } },
        },
      },
      QuizQuestionInput: {
        type: 'object',
        required: ['type', 'prompt', 'options'],
        properties: {
          type: { type: 'string', enum: ['single', 'multiple', 'true_false'] },
          prompt: { type: 'string', minLength: 5, maxLength: 3000 },
          explanation: { type: ['string', 'null'] },
          points: { type: 'integer', minimum: 1, maximum: 100, default: 1 },
          options: { type: 'array', minItems: 2, maxItems: 6, items: { type: 'object', required: ['label', 'is_correct'], properties: { label: { type: 'string', maxLength: 500 }, is_correct: { type: 'boolean' } } } },
        },
      },
      SubmitQuizAttemptInput: {
        type: 'object',
        required: ['answers'],
        properties: { answers: { type: 'array', maxItems: 50, items: { type: 'object', required: ['question_id', 'option_ids'], properties: { question_id: { type: 'string', format: 'uuid' }, option_ids: { type: 'array', maxItems: 6, items: { type: 'string', format: 'uuid' } } } } } },
      },
      BulkEnrollStudentsInput: {
        type: 'object',
        required: ['student_ids'],
        properties: {
          student_ids: {
            type: 'array',
            minItems: 1,
            maxItems: 100,
            uniqueItems: true,
            items: { type: 'string', format: 'uuid' },
          },
        },
      },
      Enrollment: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          user_id: { type: 'string', format: 'uuid' },
          course_id: { type: 'string', format: 'uuid' },
          status: { type: 'string', enum: ['active', 'completed', 'cancelled'] },
          completed_at: { type: ['string', 'null'], format: 'date-time' },
          progress_percent: { type: 'integer', minimum: 0, maximum: 100 },
          completed_lessons: { type: 'integer', minimum: 0 },
          total_lessons: { type: 'integer', minimum: 0 },
          last_lesson_id: { type: ['string', 'null'], format: 'uuid' },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
          course: { $ref: '#/components/schemas/Course' },
        },
      },

    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        operationId: 'health',
        summary: 'Vérifie le processus HTTP',
        responses: { '200': { description: 'API disponible' } },
      },
    },
    '/health/database': {
      get: {
        tags: ['System'],
        operationId: 'databaseHealth',
        summary: 'Vérifie la connexion MySQL',
        responses: { '200': { description: 'MySQL disponible' }, '500': error('MySQL indisponible') },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Authentication'],
        operationId: 'register',
        summary: 'Crée un compte apprenant et une première session',
        requestBody: body('RegisterInput'),
        responses: {
          '201': { description: 'Compte créé' },
          '400': error('Données invalides'),
          '409': error('Email déjà utilisé'),
          '429': error('Trop de tentatives'),
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Authentication'],
        operationId: 'login',
        summary: 'Ouvre une session',
        requestBody: body('LoginInput'),
        responses: {
          '200': { description: 'Utilisateur et paire de jetons' },
          '401': error('Identifiants invalides'),
          '429': error('Compte ou IP limité'),
        },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Authentication'],
        operationId: 'refresh',
        summary: 'Effectue la rotation du refresh token',
        requestBody: body('RefreshInput'),
        responses: {
          '200': { description: 'Nouvelle paire de jetons' },
          '401': error('Jeton invalide, expiré ou réutilisé'),
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Authentication'],
        operationId: 'logout',
        summary: 'Révoque la session du refresh token',
        requestBody: body('RefreshInput'),
        responses: { '200': { description: 'Déconnexion idempotente' } },
      },
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Authentication'],
        operationId: 'forgotPassword',
        summary: 'Demande un lien sans révéler si le compte existe',
        requestBody: body('ForgotPasswordInput'),
        responses: { '202': { description: 'Demande acceptée' }, '429': error('Limite atteinte') },
      },
    },
    '/auth/reset-password': {
      post: {
        tags: ['Authentication'],
        operationId: 'resetPassword',
        summary: 'Consomme un token et remplace le mot de passe',
        requestBody: body('ResetPasswordInput'),
        responses: { '200': { description: 'Mot de passe modifié' }, '410': error('Token expiré ou utilisé') },
      },
    },
    '/auth/email/verify': {
      post: {
        tags: ['Authentication'],
        operationId: 'verifyEmail',
        summary: 'Vérifie une adresse avec un token à usage unique',
        requestBody: body('VerifyEmailInput'),
        responses: { '200': { description: 'Adresse vérifiée' }, '410': error('Token expiré ou utilisé') },
      },
    },
    '/auth/me': {
      get: {
        ...secured,
        tags: ['Profile'],
        operationId: 'me',
        summary: 'Retourne le profil courant',
        responses: { '200': { description: 'Profil' }, '401': error('Non authentifié') },
      },
    },
    '/auth/profile': {
      patch: {
        ...secured,
        tags: ['Profile'],
        operationId: 'updateProfile',
        summary: 'Modifie le nom du profil',
        requestBody: body('UpdateProfileInput'),
        responses: { '200': { description: 'Profil modifié' }, '401': error('Non authentifié') },
      },
    },
    '/auth/password': {
      patch: {
        ...secured,
        tags: ['Profile'],
        operationId: 'changePassword',
        summary: 'Change le mot de passe et révoque toutes les sessions',
        requestBody: body('ChangePasswordInput'),
        responses: { '200': { description: 'Mot de passe modifié' }, '401': error('Mot de passe actuel incorrect') },
      },
    },
    '/auth/email/change': {
      post: {
        ...secured,
        tags: ['Profile'],
        operationId: 'changeEmail',
        summary: 'Change l’email, révoque les sessions et demande une vérification',
        requestBody: body('ChangeEmailInput'),
        responses: { '200': { description: 'Adresse modifiée' }, '409': error('Adresse déjà utilisée') },
      },
    },
    '/auth/email/verification-notification': {
      post: {
        ...secured,
        tags: ['Profile'],
        operationId: 'resendVerification',
        summary: 'Renvoie le lien de vérification',
        responses: { '202': { description: 'Demande acceptée' }, '429': error('Limite atteinte') },
      },
    },
    '/auth/logout-all': {
      post: {
        ...secured,
        tags: ['Sessions'],
        operationId: 'logoutAll',
        summary: 'Révoque toutes les sessions',
        responses: { '200': { description: 'Toutes les sessions sont révoquées' } },
      },
    },
    '/auth/sessions': {
      get: {
        ...secured,
        tags: ['Sessions'],
        operationId: 'listSessions',
        summary: 'Liste les appareils connectés',
        responses: { '200': { description: 'Sessions actives' } },
      },
    },
    '/auth/sessions/{sessionId}': {
      delete: {
        ...secured,
        tags: ['Sessions'],
        operationId: 'revokeSession',
        summary: 'Révoque une session appartenant au compte',
        parameters: [{ name: 'sessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Session révoquée' }, '404': error('Session introuvable') },
      },
    },
    '/auth/account': {
      delete: {
        ...secured,
        tags: ['Profile'],
        operationId: 'deactivateAccount',
        summary: 'Désactive le compte après confirmation',
        requestBody: body('DeactivateAccountInput'),
        responses: {
          '200': { description: 'Compte désactivé' },
          '400': error('Confirmation invalide'),
          '401': error('Mot de passe actuel incorrect'),
          '403': error('Action interdite'),
        },
      },
    },
    '/users': {
      get: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'listUsers',
        summary: 'Liste, filtre et pagine les utilisateurs',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          {
            name: 'per_page',
            in: 'query',
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
          },
          { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } },
          {
            name: 'role',
            in: 'query',
            schema: { type: 'string', enum: ['admin', 'teacher', 'learner'] },
          },
          { name: 'is_active', in: 'query', schema: { type: 'boolean' } },
          { name: 'is_verified', in: 'query', schema: { type: 'boolean' } },
        ],
        responses: { '200': { description: 'Liste paginée' }, '403': error('Admin requis') },
      },
      post: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'createUser',
        summary: 'Crée un utilisateur avec un rôle',
        requestBody: body('CreateUserInput'),
        responses: { '201': { description: 'Utilisateur créé' }, '409': error('Email utilisé') },
      },
    },
    '/users/{id}': {
      get: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'showUser',
        summary: 'Affiche un utilisateur',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Utilisateur' }, '404': error('Introuvable') },
      },
    },
    '/users/{id}/role': {
      patch: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'updateUserRole',
        summary: 'Modifie le rôle et révoque les sessions',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: body('UpdateUserRoleInput'),
        responses: { '200': { description: 'Rôle modifié' }, '403': error('Dernier admin protégé') },
      },
    },
    '/users/{id}/active': {
      patch: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'updateUserStatus',
        summary: 'Active ou désactive un compte',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: body('UpdateUserActiveInput'),
        responses: { '200': { description: 'Statut modifié' }, '403': error('Action interdite') },
      },
    },
    '/users/{id}/revoke-sessions': {
      post: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'adminRevokeSessions',
        summary: 'Révoque toutes les sessions d’un utilisateur',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Sessions révoquées' } },
      },
    },
    '/users/{id}/security-events': {
      get: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'listSecurityEvents',
        summary: 'Liste les derniers événements d’authentification',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Événements' } },
      },
    },
    '/live-sessions/mine': {
      get: { ...secured, tags: ['Sessions'], operationId: 'listMyLiveSessions', summary: 'Liste les lives accessibles à l’utilisateur connecté', responses: { '200': { description: 'Liste des séances' }, '401': error('Non authentifié') } },
    },
    '/live-sessions': {
      post: { ...secured, tags: ['Sessions'], operationId: 'createLiveSession', summary: 'Planifie un live pour un cours', requestBody: body('LiveSessionCreateInput'), responses: { '201': { description: 'Séance créée' }, '400': error('Données invalides'), '401': error('Non authentifié'), '403': error('Formateur propriétaire ou administrateur requis') } },
    },
    '/live-sessions/{id}': {
      patch: { ...secured, tags: ['Sessions'], operationId: 'updateLiveSession', summary: 'Modifie une séance planifiée', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: body('LiveSessionUpdateInput'), responses: { '200': { description: 'Séance modifiée' }, '401': error('Non authentifié'), '403': error('Action interdite'), '404': error('Séance introuvable') } },
      delete: { ...secured, tags: ['Sessions'], operationId: 'cancelLiveSession', summary: 'Annule une séance', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Séance annulée' }, '401': error('Non authentifié'), '403': error('Action interdite'), '404': error('Séance introuvable') } },
    },
    '/live-sessions/{id}/share-link': {
      post: { ...secured, tags: ['Sessions'], operationId: 'createLiveShareLink', summary: 'Génère un lien d’invitation', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Lien temporaire généré' }, '401': error('Non authentifié'), '403': error('Action interdite'), '404': error('Séance introuvable') } },
    },
    '/live-sessions/{id}/start': {
      post: { ...secured, tags: ['Sessions'], operationId: 'startLiveSession', summary: 'Démarre un live', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Live démarré' }, '401': error('Non authentifié'), '403': error('Action interdite'), '404': error('Séance introuvable') } },
    },
    '/live-sessions/{id}/end': {
      post: { ...secured, tags: ['Sessions'], operationId: 'endLiveSession', summary: 'Termine un live', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Live terminé' }, '401': error('Non authentifié'), '403': error('Action interdite'), '404': error('Séance introuvable') } },
    },
    '/live-sessions/{id}/token': {
      post: { ...secured, tags: ['Sessions'], operationId: 'createLiveJoinToken', summary: 'Obtient un jeton de participation à un live démarré', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: body('LiveSessionJoinInput'), responses: { '200': { description: 'Jeton LiveKit et permissions de publication' }, '401': error('Non authentifié'), '403': error('Inscription ou invitation requise'), '404': error('Séance introuvable') } },
    },
    '/live-sessions/{id}/requests': {
      post: { ...secured, tags: ['Sessions'], operationId: 'requestLiveSessionAccess', summary: 'Demande l’accès à une séance avec invitation', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: body('LiveSessionAccessRequestInput'), responses: { '201': { description: 'Demande enregistrée' }, '401': error('Non authentifié'), '403': error('Invitation invalide'), '404': error('Séance introuvable') } },
      get: { ...secured, tags: ['Sessions'], operationId: 'listLiveJoinRequests', summary: 'Liste les demandes d’accès (formateur ou admin)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Demandes d’accès' }, '401': error('Non authentifié'), '403': error('Action interdite') } },
    },
    '/live-sessions/{id}/requests/mine': {
      get: { ...secured, tags: ['Sessions'], operationId: 'getMyLiveJoinRequest', summary: 'Consulte sa demande d’accès', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'État de la demande' }, '401': error('Non authentifié'), '404': error('Demande introuvable') } },
    },
    '/live-sessions/{id}/requests/{requestId}': {
      patch: { ...secured, tags: ['Sessions'], operationId: 'decideLiveJoinRequest', summary: 'Accepte ou refuse une demande d’accès', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }, { name: 'requestId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: body('LiveJoinDecisionInput'), responses: { '200': { description: 'Décision enregistrée' }, '401': error('Non authentifié'), '403': error('Action interdite'), '404': error('Demande introuvable') } },
    },
    '/live-sessions/{id}/participants/{identity}/screen-share': {
      patch: { ...secured, tags: ['Sessions'], operationId: 'setLiveScreenSharePermission', summary: 'Autorise ou refuse le partage d’écran d’un apprenant', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }, { name: 'identity', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: body('ScreenSharePermissionInput'), responses: { '200': { description: 'Permission mise à jour' }, '401': error('Non authentifié'), '403': error('Action interdite'), '404': error('Participant introuvable') } },
    },
    '/live-sessions/{id}/participants/{identity}/mute': {
      patch: { ...secured, tags: ['Sessions'], operationId: 'muteLiveParticipant', summary: 'Coupe une piste audio d’un participant', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }, { name: 'identity', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: body('MuteParticipantInput'), responses: { '200': { description: 'Piste coupée' }, '401': error('Non authentifié'), '403': error('Action interdite'), '404': error('Participant introuvable') } },
    },
    '/live-sessions/{id}/participants/{identity}': {
      delete: { ...secured, tags: ['Sessions'], operationId: 'removeLiveParticipant', summary: 'Retire un participant de la salle', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }, { name: 'identity', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Participant retiré' }, '401': error('Non authentifié'), '403': error('Action interdite'), '404': error('Participant introuvable') } },
    },
    '/live-sessions/{id}/recording/start': {
      post: { ...secured, tags: ['Sessions'], operationId: 'startLiveRecording', summary: 'Démarre l’enregistrement LiveKit', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Enregistrement démarré' }, '401': error('Non authentifié'), '403': error('Action interdite') } },
    },
    '/live-sessions/{id}/recording/stop': {
      post: { ...secured, tags: ['Sessions'], operationId: 'stopLiveRecording', summary: 'Arrête l’enregistrement LiveKit', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Enregistrement arrêté' }, '401': error('Non authentifié'), '403': error('Action interdite') } },
    },
    '/live-sessions/{id}/recording': {
      get: { ...secured, tags: ['Sessions'], operationId: 'getLiveRecordingUrl', summary: 'Obtient une URL temporaire de replay', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'URL présignée de replay' }, '401': error('Non authentifié'), '403': error('Accès réservé aux participants autorisés'), '404': error('Enregistrement introuvable') } },
    },
    '/demo/authenticated': {
      get: {
        ...secured,
        deprecated: true,
        tags: ['Authorization demos'],
        operationId: 'demoAuthenticated',
        summary: 'Démontre authenticate',
        responses: { '200': { description: 'Autorisé' }, '401': error('Non authentifié') },
      },
    },
    '/demo/verified': {
      get: {
        ...secured,
        deprecated: true,
        tags: ['Authorization demos'],
        operationId: 'demoVerified',
        summary: 'Démontre requireVerifiedEmail',
        responses: { '200': { description: 'Autorisé' }, '403': error('Email non vérifié') },
      },
    },
    '/demo/admin': {
      get: {
        ...secured,
        deprecated: true,
        tags: ['Authorization demos'],
        operationId: 'demoAdmin',
        summary: 'Démontre authorize(admin)',
        responses: { '200': { description: 'Autorisé' }, '403': error('Rôle insuffisant') },
      },
    },
    '/demo/teaching-team': {
      get: {
        ...secured,
        deprecated: true,
        tags: ['Authorization demos'],
        operationId: 'demoTeachingTeam',
        summary: 'Démontre authorize(admin, teacher)',
        responses: { '200': { description: 'Autorisé' }, '403': error('Rôle insuffisant') },
      },
    },
       '/uploads/presign': { post: { ...secured, tags: ['Uploads'], operationId: 'presignUpload', summary: 'Génère une URL S3 présignée (formateur/admin)', requestBody: { required: true, ...json({ type: 'object', required: ['file_name', 'mime_type', 'size_bytes'], properties: { file_name: { type: 'string', maxLength: 255 }, mime_type: { type: 'string' }, size_bytes: { type: 'integer', minimum: 1, maximum: 104857600 } } }) }, responses: { '201': { description: 'URL PUT présignée et clé privée' }, '400': error('Type ou taille non autorisé'), '403': error('Formateur/admin requis'), '409': error('Stockage S3 non configuré') } } },
    '/courses/{courseId}/lessons/{lessonId}/resources': {
      get: { ...secured, tags: ['Uploads'], operationId: 'listLessonResources', summary: 'Liste les ressources d’une leçon pour les inscrits', parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }, { name: 'lessonId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Ressources', ...json({ type: 'object', properties: { success: { type: 'boolean' }, data: { type: 'array', items: { $ref: '#/components/schemas/LessonResource' } } } }) }, '403': error('Inscription requise') } },
      post: { ...secured, tags: ['Uploads'], operationId: 'createLessonResource', summary: 'Enregistre un fichier déjà envoyé sur S3', parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }, { name: 'lessonId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: { required: true, ...json({ type: 'object', required: ['title', 'file_key', 'mime_type', 'size_bytes'], properties: { title: { type: 'string' }, file_key: { type: 'string' }, mime_type: { type: 'string' }, size_bytes: { type: 'integer' } } }) }, responses: { '201': { description: 'Ressource enregistrée' }, '403': error('Propriétaire/admin requis'), '404': error('Fichier ou leçon introuvable'), '409': error('Métadonnées S3 incohérentes') } },
    },
    '/lesson-resources/{resourceId}': { delete: { ...secured, tags: ['Uploads'], operationId: 'deleteLessonResource', summary: 'Supprime une ressource et son objet S3 (propriétaire/admin)', parameters: [{ name: 'resourceId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '204': { description: 'Ressource supprimée' }, '403': error('Propriétaire/admin requis'), '404': error('Ressource introuvable') } } },
    '/lesson-resources/{resourceId}/download': { get: { ...secured, tags: ['Uploads'], operationId: 'downloadLessonResource', summary: 'Retourne une URL de téléchargement valable cinq minutes', parameters: [{ name: 'resourceId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'URL de téléchargement courte' }, '403': error('Inscription active requise'), '404': error('Ressource introuvable') } } },
    '/teachers/me/profile': { patch: { ...secured, tags: ['Teachers'], operationId: 'updateTeacherProfile', summary: 'Met à jour sa biographie et son avatar (formateur vérifié)', requestBody: { required: true, ...json({ type: 'object', properties: { name: { type: 'string', minLength: 2, maxLength: 120 }, bio: { type: ['string', 'null'], maxLength: 1200 }, avatar_key: { type: ['string', 'null'], maxLength: 512, description: 'Clé d’image issue de /api/uploads/presign.' } } }) }, responses: { '200': { description: 'Profil mis à jour' }, '403': error('Formateur vérifié requis'), '404': error('Image ou formateur introuvable') } } },
    '/categories': {
      get: { tags: ['Courses'], operationId: 'listCategories', summary: 'Liste les catégories actives du catalogue', responses: { '200': { description: 'Catégories actives', ...json({ type: 'object', properties: { success: { type: 'boolean' }, data: { type: 'array', items: { $ref: '#/components/schemas/Category' } } } }) } } },
      post: { ...secured, tags: ['Courses'], operationId: 'createCategory', summary: 'Crée une catégorie (admin)', requestBody: { required: true, ...json({ type: 'object', required: ['name', 'slug'], properties: { name: { type: 'string' }, slug: { type: 'string' }, description: { type: ['string', 'null'] }, position: { type: 'integer' }, is_active: { type: 'boolean' } } }) }, responses: { '201': { description: 'Catégorie créée' }, '401': error('Non authentifié'), '403': error('Administrateur requis'), '409': error('Slug déjà utilisé') } },
    },
    '/categories/admin': { get: { ...secured, tags: ['Courses'], operationId: 'listAllCategories', summary: 'Liste toutes les catégories (admin)', responses: { '200': { description: 'Toutes les catégories' }, '403': error('Administrateur requis') } } },
    '/categories/{id}': {
      patch: { ...secured, tags: ['Courses'], operationId: 'updateCategory', summary: 'Modifie une catégorie (admin)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: { required: true, ...json({ type: 'object', properties: { name: { type: 'string' }, slug: { type: 'string' }, description: { type: ['string', 'null'] }, position: { type: 'integer' }, is_active: { type: 'boolean' } } }) }, responses: { '200': { description: 'Catégorie modifiée' }, '403': error('Administrateur requis'), '404': error('Catégorie introuvable'), '409': error('Slug déjà utilisé') } },
      delete: { ...secured, tags: ['Courses'], operationId: 'deleteCategory', summary: 'Supprime une catégorie non utilisée (admin)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '204': { description: 'Catégorie supprimée' }, '403': error('Administrateur requis'), '404': error('Catégorie introuvable'), '409': error('Catégorie utilisée par des cours') } },
    },
    '/teacher/stats': { get: { ...secured, tags: ['Dashboard'], operationId: 'getTeacherStats', summary: 'Statistiques détaillées du formateur connecté', description: 'Inclut les indicateurs par cours, le taux de complétion, les avis, les scores de quiz, les leçons avec progressions inachevées et les commandes payées.', responses: { '200': { description: 'Performances pédagogiques et commerciales du formateur' }, '401': error('Authentification requise'), '403': error('Formateur requis') } } },
    '/admin/stats': { get: { ...secured, tags: ['Dashboard'], operationId: 'getAdminStats', summary: 'Statistiques globales réservées à l’administration', description: 'Inclut les volumes par rôle/statut, les cinq cours les plus suivis et les inscriptions par mois.', responses: { '200': { description: 'Vue d’ensemble et tendances de la plateforme' }, '401': error('Authentification requise'), '403': error('Administrateur requis') } } },
    '/dashboard/teacher': { get: { ...secured, tags: ['Dashboard'], operationId: 'getTeacherDashboard', summary: 'Statistiques des cours, inscriptions et avis du formateur', responses: { '200': { description: 'Vue synthétique du formateur' }, '403': error('Formateur requis') } } },
    '/dashboard/admin': { get: { ...secured, tags: ['Dashboard'], operationId: 'getAdminDashboard', summary: 'Statistiques globales de la plateforme (admin)', responses: { '200': { description: 'Vue synthétique de la plateforme' }, '403': error('Administrateur requis') } } },
    '/courses': {
      get: {
        tags: ['Courses'],
        operationId: 'listCourses',
        summary: 'Liste publiquement les cours publiés avec pagination et filtres',
        parameters: [
          {
            in: 'query',
            name: 'page',
            schema: { type: 'integer', minimum: 1, default: 1 },
          },
          {
            in: 'query',
            name: 'per_page',
            schema: { type: 'integer', minimum: 1, maximum: 50, default: 20 },
          },
          {
            in: 'query',
            name: 'search',
            schema: { type: 'string', maxLength: 160 },
          },
          {
            in: 'query',
            name: 'level',
            schema: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'] },
          },
          {
            in: 'query',
            name: 'category',
            description: '1 = Dev, 2 = Data, 3 = other. Les libellés sont aussi acceptés.',
            schema: { oneOf: [{ type: 'integer', enum: [1, 2, 3] }, { type: 'string', enum: ['Dev', 'Data', 'other'] }] },
          },
          { in: 'query', name: 'language', schema: { type: 'string', maxLength: 8 } },
          { in: 'query', name: 'price', schema: { type: 'string', enum: ['free', 'paid'] } },
          { in: 'query', name: 'rating_min', schema: { type: 'number', minimum: 0, maximum: 5 } },
          { in: 'query', name: 'duration_max', schema: { type: 'integer', minimum: 1 } },
          { in: 'query', name: 'teacher_id', schema: { type: 'string', format: 'uuid' } },
          { in: 'query', name: 'sort', schema: { type: 'string', enum: ['popular', 'newest', 'rating', 'title'], default: 'newest' } },
        ],
        responses: {
          '200': {
            description: 'Liste paginée des cours publiés',
            ...json({
              type: 'object',
              properties: {
                success: { type: 'boolean', const: true },
                data: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Course' },
                },
                meta: { $ref: '#/components/schemas/PaginationMeta' },
              },
            }),
          },
          '400': error('Paramètres de requête invalides'),
        },
      },
      post: {
        tags: ['Courses'],
        operationId: 'createCourse',
        summary: 'Crée un nouveau cours en brouillon (teacher ou admin)',
        ...secured,
        requestBody: body('CreateCourseInput'),
        responses: {
          '201': {
            description: 'Cours créé (statut draft)',
            headers: {
              Location: {
                schema: { type: 'string' },
                description: 'URL de la ressource créée (/api/courses/{id})',
              },
            },
            ...json({
              type: 'object',
              properties: {
                success: { type: 'boolean', const: true },
                data: { $ref: '#/components/schemas/Course' },
              },
            }),
          },
          '400': error('Données du cours invalides'),
          '401': error('Non authentifié'),
          '403': error('Rôle insuffisant'),
          '429': error('Trop de créations de cours'),
        },
      },
    },
    '/courses/mine': {
      get: {
        ...secured,
        tags: ['Courses'],
        operationId: 'listMyTeacherCourses',
        summary: 'Liste les cours du formateur connecté',
        description: 'Les formateurs voient leurs cours. Les administrateurs voient tous les cours et peuvent filtrer avec teacher_id. Les résultats incluent les brouillons.',
        parameters: [
          {
            in: 'query',
            name: 'page',
            schema: { type: 'integer', minimum: 1, default: 1 },
          },
          {
            in: 'query',
            name: 'per_page',
            schema: { type: 'integer', minimum: 1, maximum: 50, default: 20 },
          },
          {
            in: 'query',
            name: 'status',
            schema: { type: 'string', enum: ['draft', 'published', 'archived'] },
          },
          { in: 'query', name: 'teacher_id', schema: { type: 'string', format: 'uuid' }, description: 'Filtre réservé aux administrateurs.' },
        ],
        responses: {
          '200': {
            description: 'Liste paginée des cours accessibles',
            ...json({
              type: 'object',
              properties: {
                success: { type: 'boolean', const: true },
                data: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Course' },
                },
                meta: { $ref: '#/components/schemas/PaginationMeta' },
              },
            }),
          },
          '401': error('Non authentifié'),
          '403': error('Rôle insuffisant'),
        },
      },
    },
    '/courses/{id}/cover': { get: { security: [{ bearerAuth: [] }, {}], tags: ['Courses'], operationId: 'getCourseCover', summary: 'URL signée de couverture du cours', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'URL d’image valable cinq minutes' }, '404': error('Couverture introuvable') } } },
    '/courses/{id}': {
      get: {
        tags: ['Courses'],
        operationId: 'getCourseById',
        summary: 'Affiche le détail d’un cours publié, ou privé autorisé',
        security: [{ bearerAuth: [] }, {}],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': {
            description: 'Détail du cours',
            ...json({
              type: 'object',
              properties: {
                success: { type: 'boolean', const: true },
                data: { $ref: '#/components/schemas/Course' },
              },
            }),
          },
          '400': error('UUID invalide'),
          '401': error('Jeton invalide ou expiré'),
          '404': error('Cours introuvable ou privé'),
        },
      },
      patch: {
        tags: ['Courses'],
        operationId: 'updateCourse',
        summary: 'Modifie ou publie un cours (propriétaire ou admin)',
        ...secured,
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: body('UpdateCourseInput'),
        responses: {
          '200': {
            description: 'Cours mis à jour',
            ...json({
              type: 'object',
              properties: {
                success: { type: 'boolean', const: true },
                data: { $ref: '#/components/schemas/Course' },
              },
            }),
          },
          '400': error('Données invalides'),
          '401': error('Non authentifié'),
          '403': error('Accès refusé (non propriétaire)'),
          '404': error('Cours introuvable'),
        },
      },
      delete: {
        ...secured,
        tags: ['Courses'],
        operationId: 'archiveCourse',
        summary: 'Archive un cours sans le supprimer physiquement',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          '200': { description: 'Cours archivé' },
          '401': error('Non authentifié'),
          '403': error('Action interdite'),
          '404': error('Cours introuvable'),
          '409': error('Inscriptions actives : seul un administrateur peut forcer l’archivage'),
        },
      },
    },
    '/courses/{courseId}/reviews': {
      get: { tags: ['Courses'], operationId: 'listCourseReviews', summary: 'Liste les avis approuvés d’un cours', parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }, { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } }, { name: 'per_page', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50 } }], responses: { '200': { description: 'Avis approuvés et pagination' }, '404': error('Cours introuvable') } },
      post: { ...secured, tags: ['Courses'], operationId: 'createCourseReview', summary: 'Dépose un avis après inscription', parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: { required: true, ...json({ type: 'object', required: ['rating'], properties: { rating: { type: 'integer', minimum: 1, maximum: 5 }, comment: { type: ['string', 'null'], maxLength: 3000 } } }) }, responses: { '201': { description: 'Avis en attente de modération' }, '403': error('Inscription apprenant requise'), '409': error('Avis déjà déposé') } },
    },
    '/reviews/admin': { get: { ...secured, tags: ['Courses'], operationId: 'listReviewModerationQueue', summary: 'Liste les avis en attente ou modérés (admin)', parameters: [{ name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } }, { name: 'per_page', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50 } }, { name: 'status', in: 'query', schema: { type: 'string', enum: ['pending', 'approved', 'all'], default: 'pending' } }], responses: { '200': { description: 'File de modération' }, '403': error('Admin requis') } } },
    '/reviews/{reviewId}': {
      patch: { ...secured, tags: ['Courses'], operationId: 'updateCourseReview', summary: 'Modifie son avis (ou action admin)', parameters: [{ name: 'reviewId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: { required: true, ...json({ type: 'object', properties: { rating: { type: 'integer', minimum: 1, maximum: 5 }, comment: { type: ['string', 'null'], maxLength: 3000 } } }) }, responses: { '200': { description: 'Avis modifié' }, '403': error('Propriétaire de l’avis ou admin requis'), '404': error('Avis introuvable') } },
      delete: { ...secured, tags: ['Courses'], operationId: 'deleteCourseReview', summary: 'Supprime son avis (ou action admin)', parameters: [{ name: 'reviewId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '204': { description: 'Avis supprimé' }, '403': error('Propriétaire de l’avis ou admin requis'), '404': error('Avis introuvable') } },
    },
    '/reviews/{reviewId}/moderation': { patch: { ...secured, tags: ['Courses'], operationId: 'moderateCourseReview', summary: 'Approuve ou rejette un avis (admin)', parameters: [{ name: 'reviewId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: { required: true, ...json({ type: 'object', required: ['is_approved'], properties: { is_approved: { type: 'boolean' } } }) }, responses: { '200': { description: 'Modération enregistrée' }, '403': error('Admin requis'), '404': error('Avis introuvable') } } },
    '/courses/{courseId}/students': { get: { ...secured, tags: ['Courses'], operationId: 'listCourseStudents', summary: 'Liste paginée des apprenants et de leur progression', parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }, { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } }, { name: 'per_page', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 20 } }, { name: 'search', in: 'query', schema: { type: 'string', maxLength: 64 } }, { name: 'status', in: 'query', schema: { type: 'string', enum: ['active', 'completed', 'cancelled'] } }], responses: { '200': { description: 'Étudiants et progression' }, '403': error('Propriétaire du cours ou administrateur requis'), '404': error('Cours introuvable') } } },
    '/courses/{courseId}/modules': {
      get: { security: [{ bearerAuth: [] }, {}], tags: ['Courses'], operationId: 'listCourseModules', summary: 'Liste les modules du programme', parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Modules', ...json({ type: 'object', properties: { success: { type: 'boolean' }, data: { type: 'array', items: { $ref: '#/components/schemas/CourseModule' } } } }) }, '403': error('Inscription requise'), '404': error('Cours introuvable') } },
      post: { ...secured, tags: ['Courses'], operationId: 'createCourseModule', summary: 'Crée un module', parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: { required: true, ...json({ type: 'object', required: ['title'], properties: { title: { type: 'string', minLength: 2, maxLength: 120 }, description: { type: ['string', 'null'] }, position: { type: 'integer', minimum: 1 }, is_published: { type: 'boolean', default: false } } }) }, responses: { '201': { description: 'Module créé' }, '401': error('Non authentifié'), '403': error('Réservé au propriétaire ou admin') } },
    },
    '/courses/{courseId}/modules/order': { put: { ...secured, tags: ['Courses'], operationId: 'reorderCourseModules', summary: 'Réordonne atomiquement les modules', parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: { required: true, ...json({ type: 'object', required: ['module_ids'], properties: { module_ids: { type: 'array', minItems: 1, items: { type: 'string', format: 'uuid' } } } }) }, responses: { '200': { description: 'Ordre mis à jour' }, '400': error('La liste doit contenir exactement les modules du cours'), '403': error('Action interdite') } } },
    '/courses/{courseId}/modules/{moduleId}': {
      patch: { ...secured, tags: ['Courses'], operationId: 'updateCourseModule', summary: 'Modifie un module', parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }, { name: 'moduleId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: { required: true, ...json({ type: 'object', properties: { title: { type: 'string', minLength: 2, maxLength: 120 }, description: { type: ['string', 'null'] }, position: { type: 'integer' }, is_published: { type: 'boolean' } } }) }, responses: { '200': { description: 'Module modifié' }, '403': error('Action interdite'), '404': error('Module introuvable') } },
      delete: { ...secured, tags: ['Courses'], operationId: 'deleteCourseModule', summary: 'Supprime un module vide', parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }, { name: 'moduleId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '204': { description: 'Module supprimé' }, '403': error('Action interdite'), '404': error('Module introuvable'), '409': error('Le module contient des leçons') } },
    },
    '/courses/{courseId}/curriculum': { get: { security: [{ bearerAuth: [] }, {}], tags: ['Courses'], operationId: 'getCourseCurriculum', summary: 'Retourne le programme hiérarchique avec durées et leçons', parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Programme complet', ...json({ type: 'object', properties: { success: { type: 'boolean' }, data: { type: 'object', properties: { modules: { type: 'array', items: { $ref: '#/components/schemas/CourseModule' } }, total_duration_minutes: { type: 'integer' }, total_lessons: { type: 'integer' } } } } }) }, '403': error('Inscription requise'), '404': error('Cours introuvable') } } },
    '/courses/{courseId}/lessons': {
      get: {
        security: [{ bearerAuth: [] }, {}],
        tags: ['Courses'],
        operationId: 'listCourseLessons',
        summary: 'Liste les leçons publiées et les aperçus gratuits d’un cours',
        description: 'Les visiteurs voient les aperçus gratuits sans contenu des autres leçons. Les apprenants inscrits voient leur progression. Le formateur propriétaire et les administrateurs voient aussi les brouillons.',
        parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          '200': { description: 'Liste ordonnée des leçons', ...json({ type: 'object', properties: { success: { type: 'boolean', const: true }, data: { type: 'array', items: { $ref: '#/components/schemas/Lesson' } } } }) },
          '401': error('Authentification requise'),
          '403': error('Inscription au cours requise'),
          '404': error('Cours introuvable'),
        },
      },
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'createCourseLesson',
        summary: 'Ajoute une leçon au cours (formateur propriétaire ou admin)',
        parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: body('CreateLessonInput'),
        responses: {
          '201': { description: 'Leçon créée', ...json({ type: 'object', properties: { success: { type: 'boolean', const: true }, data: { $ref: '#/components/schemas/Lesson' } } }) },
          '400': error('Données invalides'),
          '401': error('Authentification requise'),
          '403': error('Action réservée au formateur propriétaire ou à un admin'),
          '404': error('Cours introuvable'),
        },
      },
    },
    '/courses/{courseId}/lessons/order': { put: { ...secured, tags: ['Courses'], operationId: 'reorderCourseLessons', summary: 'Réordonne atomiquement les leçons du cours', parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: { required: true, ...json({ type: 'object', required: ['lesson_ids'], properties: { lesson_ids: { type: 'array', minItems: 1, items: { type: 'string', format: 'uuid' } } } }) }, responses: { '200': { description: 'Ordre des leçons mis à jour' }, '400': error('La liste doit contenir exactement toutes les leçons'), '403': error('Action réservée au propriétaire ou admin') } } },
    '/courses/{courseId}/lessons/{lessonId}': {
      get: {
        security: [{ bearerAuth: [] }, {}],
        tags: ['Courses'],
        operationId: 'getCourseLesson',
        summary: 'Affiche une leçon accessible',
        parameters: [
          { name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'lessonId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Leçon', ...json({ type: 'object', properties: { success: { type: 'boolean', const: true }, data: { $ref: '#/components/schemas/Lesson' } } }) }, '401': error('Authentification requise'), '403': error('Inscription au cours requise'), '404': error('Leçon introuvable') },
      },
      patch: {
        ...secured,
        tags: ['Courses'],
        operationId: 'updateCourseLesson',
        summary: 'Modifie une leçon (formateur propriétaire ou admin)',
        parameters: [
          { name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'lessonId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: body('UpdateLessonInput'),
        responses: { '200': { description: 'Leçon mise à jour', ...json({ type: 'object', properties: { success: { type: 'boolean', const: true }, data: { $ref: '#/components/schemas/Lesson' } } }) }, '400': error('Données invalides'), '401': error('Authentification requise'), '403': error('Action interdite'), '404': error('Leçon introuvable') },
      },
      delete: {
        ...secured,
        tags: ['Courses'],
        operationId: 'deleteCourseLesson',
        summary: 'Supprime une leçon (formateur propriétaire ou admin)',
        parameters: [
          { name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'lessonId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '204': { description: 'Leçon supprimée' }, '401': error('Authentification requise'), '403': error('Action interdite'), '404': error('Leçon introuvable') },
      },
    },
    '/courses/{courseId}/lessons/{lessonId}/duplicate': { post: { ...secured, tags: ['Courses'], operationId: 'duplicateCourseLesson', summary: 'Duplique une leçon en brouillon', parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }, { name: 'lessonId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '201': { description: 'Copie créée comme brouillon' }, '403': error('Action réservée au propriétaire ou admin'), '404': error('Leçon introuvable') } } },
    '/courses/{courseId}/lessons/{lessonId}/progress': { post: { ...secured, tags: ['Courses'], operationId: 'saveLessonPlaybackPosition', summary: 'Enregistre la position de reprise de la vidéo', parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }, { name: 'lessonId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: { required: true, ...json({ type: 'object', required: ['last_position_seconds'], properties: { last_position_seconds: { type: 'integer', minimum: 0, maximum: 86400 } } }) }, responses: { '200': { description: 'Position sauvegardée' }, '403': error('Inscription ou accès séquentiel requis'), '404': error('Leçon introuvable') } } },
    '/courses/{courseId}/lessons/{lessonId}/complete': {
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'completeCourseLesson',
        summary: 'Valide la leçon débloquée et ouvre la suivante',
        parameters: [
          { name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'lessonId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: {
          '200': {
            description: 'Progression enregistrée',
            ...json({
              type: 'object',
              properties: {
                success: { type: 'boolean', const: true },
                data: {
                  type: 'object',
                  properties: {
                    lesson_id: { type: 'string', format: 'uuid' },
                    completed: { type: 'boolean', const: true },
                  },
                },
              },
            }),
          },
          '401': error('Authentification requise'),
          '403': error('Leçon verrouillée ou inscription au cours requise'),
          '404': error('Leçon introuvable'),
        },
      },
    },
    '/courses/{courseId}/enrollments/bulk': {
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'bulkEnrollCourseStudents',
        summary: 'Ajoute plusieurs apprenants au cours',
        description: 'Réservé au formateur propriétaire du cours ou à un administrateur.',
        parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: body('BulkEnrollStudentsInput'),
        responses: {
          '201': { description: 'Apprenants ajoutés' },
          '400': error('Liste ou identifiants invalides'),
          '401': error('Non authentifié'),
          '403': error('Rôle insuffisant ou email non vérifié'),
          '404': error('Cours introuvable'),
          '409': error('Au moins un apprenant est déjà inscrit'),
        },
      },
    },
    '/enrollments/me': {
      get: {
        ...secured,
        tags: ['Courses'],
        operationId: 'listMyEnrollments',
        summary: 'Liste les formations de l’apprenant connecté',
        parameters: [
          {
            in: 'query',
            name: 'page',
            schema: { type: 'integer', minimum: 1, default: 1 },
          },
          {
            in: 'query',
            name: 'per_page',
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
          },
          {
            in: 'query',
            name: 'status',
            schema: { type: 'string', enum: ['active', 'completed', 'cancelled'] },
          },
        ],
        responses: {
          '200': {
            description: 'Liste paginée des inscriptions',
            ...json({
              type: 'object',
              properties: {
                success: { type: 'boolean', const: true },
                data: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Enrollment' },
                },
                meta: { $ref: '#/components/schemas/PaginationMeta' },
              },
            }),
          },
          '401': error('Non authentifié'),
        },
      },
    },
    '/enrollments/{courseId}/progress': { get: { ...secured, tags: ['Courses'], operationId: 'getEnrollmentCourseProgress', summary: 'Détail de progression par module et leçon', parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Progression détaillée, reprise et durée restante' }, '401': error('Non authentifié'), '403': error('Inscription active requise'), '404': error('Cours introuvable') } } },
    '/enrollments/{courseId}': {
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'enrollInCourse',
        summary: 'Inscrit l’apprenant connecté à un cours publié',
        parameters: [
          {
            in: 'path',
            name: 'courseId',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '201': {
            description: 'Inscription créée',
            ...json({
              type: 'object',
              properties: {
                success: { type: 'boolean', const: true },
                data: { $ref: '#/components/schemas/Enrollment' },
              },
            }),
          },
          '401': error('Non authentifié'),
          '403': error('Réservé aux apprenants'),
          '404': error('Cours introuvable ou non publié'),
          '409': error('Déjà inscrit à ce cours'),
        },
      },
      delete: {
        ...secured,
        tags: ['Courses'],
        operationId: 'cancelEnrollment',
        summary: 'Annule une inscription sans supprimer son historique',
        parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          '200': { description: 'Inscription annulée', ...json({ type: 'object', properties: { success: { type: 'boolean', const: true }, data: { $ref: '#/components/schemas/Enrollment' } } }) },
          '401': error('Non authentifié'),
          '403': error('Réservé aux apprenants'),
          '404': error('Inscription introuvable'),
          '409': error('Une formation terminée ne peut pas être annulée'),
        },
      },
    },
    '/test/courses': {
      servers: [{ url: 'http://localhost:3000' }],
      get: {
        ...secured,
        deprecated: true,
        tags: ['Courses'],
        operationId: 'listTestCourses',
        summary: 'Route de diagnostic de catalogue (hors production)',
        parameters: [
          { in: 'query', name: 'page', schema: { type: 'integer', minimum: 1, default: 1 } },
          { in: 'query', name: 'per_page', schema: { type: 'integer', minimum: 1, maximum: 50, default: 2 } },
          { in: 'query', name: 'search', schema: { type: 'string', maxLength: 64 } },
          { in: 'query', name: 'category', schema: { oneOf: [{ type: 'integer', enum: [1, 2, 3] }, { type: 'string', enum: ['Dev', 'Data', 'other'] }] } },
        ],
        responses: { '200': { description: 'Catalogue de test' }, '401': error('Non authentifié') },
      },
    },
    '/test/courses/{courseId}/enrolers': {
      servers: [{ url: 'http://localhost:3000' }],
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'bulkEnrollCourseStudentsLegacy',
        summary: 'Ajoute plusieurs étudiants à un cours (route de test historique)',
        deprecated: true,
        description: 'Route historique réservée aux environnements hors production. Utiliser POST /courses/{courseId}/enrollments/bulk. Accessible à un administrateur ou au professeur propriétaire du cours.',
        parameters: [
          {
            in: 'path',
            name: 'courseId',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: body('BulkEnrollStudentsInput'),
        responses: {
          '201': { description: 'Étudiants ajoutés au cours' },
          '400': error('Liste ou identifiants étudiants invalides'),
          '401': error('Non authentifié'),
          '403': error('Rôle insuffisant ou professeur non propriétaire'),
          '404': error('Cours introuvable'),
          '409': error('Au moins un étudiant est déjà inscrit'),
        },
      },
    },

    '/teachers/{id}': {
      get: {
        tags: ['Teachers'],
        operationId: 'getPublicTeacherProfile',
        summary: 'Consulte le profil public d’un formateur et ses cours publiés',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Profil public, URL d’avatar temporaire et cours publiés' }, '404': error('Formateur introuvable') },
      },
    },
    '/courses/{courseId}/quizzes': {
      get: {
        tags: ['Quizzes'], operationId: 'listCourseQuizzes', summary: 'Liste les quiz publiés ou tous les quiz du formateur propriétaire',
        security: [{ bearerAuth: [] }, {}],
        parameters: [{ in: 'path', name: 'courseId', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Quiz; les bonnes réponses sont masquées aux apprenants' }, '403': error('Inscription requise') },
      },
      post: {
        ...secured, tags: ['Quizzes'], operationId: 'createCourseQuiz', summary: 'Crée un quiz avec ses questions et choix',
        parameters: [{ in: 'path', name: 'courseId', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: body('CreateQuizInput'),
        responses: { '201': { description: 'Quiz créé' }, '403': error('Formateur propriétaire ou administrateur requis'), '422': error('Question ou rattachement invalide') },
      },
    },
    '/quizzes/{quizId}': {
      get: { tags: ['Quizzes'], operationId: 'showQuiz', summary: 'Consulte un quiz sans révéler les bonnes réponses', security: [{ bearerAuth: [] }, {}], parameters: [{ in: 'path', name: 'quizId', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Détail du quiz' }, '403': error('Inscription requise') } },
      patch: { ...secured, tags: ['Quizzes'], operationId: 'updateQuiz', summary: 'Modifie les paramètres d’un quiz', parameters: [{ in: 'path', name: 'quizId', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: { required: true, ...json({ type: 'object', properties: { title: { type: 'string' }, passing_score: { type: 'integer' }, max_attempts: { type: ['integer', 'null'] }, time_limit_minutes: { type: ['integer', 'null'] }, shuffle_questions: { type: 'boolean' }, is_published: { type: 'boolean' } } }) }, responses: { '200': { description: 'Quiz modifié' }, '403': error('Droits insuffisants') } },
      delete: { ...secured, tags: ['Quizzes'], operationId: 'deleteQuiz', summary: 'Supprime un quiz sans tentative', parameters: [{ in: 'path', name: 'quizId', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '204': { description: 'Quiz supprimé' }, '409': error('Le quiz possède déjà des tentatives') } },
    },
    '/quizzes/{quizId}/questions': {
      put: { ...secured, tags: ['Quizzes'], operationId: 'replaceQuizQuestions', summary: 'Remplace les questions avant la première tentative', parameters: [{ in: 'path', name: 'quizId', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: { required: true, ...json({ type: 'object', required: ['questions'], properties: { questions: { type: 'array', items: { $ref: '#/components/schemas/QuizQuestionInput' } } } }) }, responses: { '200': { description: 'Questions remplacées' }, '409': error('Le quiz possède déjà des tentatives') } },
    },
    '/quizzes/{quizId}/attempts': {
      post: { ...secured, tags: ['Quizzes'], operationId: 'startQuizAttempt', summary: 'Démarre une tentative pour un apprenant inscrit', parameters: [{ in: 'path', name: 'quizId', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '201': { description: 'Tentative démarrée' }, '409': error('Nombre maximal de tentatives atteint') } },
    },
    '/quizzes/{quizId}/attempts/me': {
      get: { ...secured, tags: ['Quizzes'], operationId: 'listMyQuizAttempts', summary: 'Liste les tentatives de l’apprenant connecté', parameters: [{ in: 'path', name: 'quizId', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Historique des tentatives' } } },
    },
    '/quiz-attempts/{attemptId}/submit': {
      post: { ...secured, tags: ['Quizzes'], operationId: 'submitQuizAttempt', summary: 'Soumet les réponses et calcule le score côté serveur', parameters: [{ in: 'path', name: 'attemptId', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: body('SubmitQuizAttemptInput'), responses: { '200': { description: 'Score, résultat et explications' }, '409': error('Tentative expirée ou déjà soumise') } },
    },
    '/certificates/me': {
      get: {
        ...secured,
        tags: ['Certificates'],
        operationId: 'listMyCertificates',
        summary: 'Liste les certificats de l’apprenant connecté',
        responses: { '200': { description: 'Certificats obtenus' }, '401': error('Non authentifié') },
      },
    },
    '/certificates/{id}/download': {
      get: {
        ...secured,
        tags: ['Certificates'],
        operationId: 'downloadCertificate',
        summary: 'Télécharge le certificat PDF du propriétaire',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Document PDF', content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } } }, '403': error('Certificat appartenant à un autre apprenant'), '404': error('Certificat introuvable') },
      },
    },
    '/certificates/verify/{code}': {
      get: {
        tags: ['Certificates'],
        operationId: 'verifyCertificate',
        summary: 'Vérifie publiquement un code de certificat',
        parameters: [{ in: 'path', name: 'code', required: true, schema: { type: 'string', minLength: 20, maxLength: 48 } }],
        responses: { '200': { description: 'Nom, formation, date et validité uniquement' }, '404': error('Code invalide') },
      },
    },

  },
}
