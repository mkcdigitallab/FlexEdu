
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
    title: 'Cours-Alygne — Auth API',
    version: '1.0.0',
    description:
      'Socle pédagogique complet : comptes, JWT, sessions, vérification email, récupération du mot de passe et RBAC.',
  },
  servers: [{ url: 'http://localhost:3000/api', description: 'Développement local' }],
    tags: [
    { name: 'System' },
    { name: 'Authentication' },
    { name: 'Profile' },
    { name: 'Sessions' },
    { name: 'Users administration' },
    { name: 'Authorization demos' },
    { name: 'Courses',description:'Courses, modules et leçons' },
    { name: 'Live engagement', description: 'Signaux agrégés et rapports de classe' },
    { name: 'Quizzes', description: 'Évaluations, corrections et tentatives' },
    { name: 'Certificates', description: 'Délivrance et vérification des certificats' },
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
          email: { type: 'string', format: 'email',example:'teacher@cours-alygne.test' },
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
        required: ['name'],
        properties: { name: { type: 'string' } },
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
            Course: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          teacher_id: { type: 'string', format: 'uuid' },
          title: { type: 'string', example: 'Introduction à TypeScript' },
          description: { type: ['string', 'null'] },
          level: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'] },
          category: { type: 'string', enum: ['Dev', 'Data', 'other'] },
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
        required: ['id', 'course_id', 'title', 'content', 'module_title', 'position', 'is_published'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          course_id: { type: 'string', format: 'uuid' },
          title: { type: 'string', maxLength: 160 },
          description: { type: ['string', 'null'] },
          content: { type: 'string', description: 'Contenu pédagogique de la leçon (texte ou Markdown).' },
          video_url: { type: ['string', 'null'], format: 'uri' },
          duration_minutes: { type: ['integer', 'null'], minimum: 1 },
          module_title: { type: 'string', maxLength: 120 },
          position: { type: 'integer', minimum: 1 },
          is_published: { type: 'boolean' },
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
          module_title: { type: 'string', minLength: 1, maxLength: 120, default: 'Module 1' },
          description: { type: ['string', 'null'], maxLength: 500 },
          content: { type: 'string', minLength: 1, maxLength: 100000 },
          video_url: { type: ['string', 'null'], format: 'uri' },
          duration_minutes: { type: ['integer', 'null'], minimum: 1, maximum: 1000 },
          position: { type: 'integer', minimum: 1, maximum: 10000 },
          is_published: { type: 'boolean', default: false },
        },
      },
      UpdateLessonInput: {
        type: 'object',
        minProperties: 1,
        properties: {
          title: { type: 'string', minLength: 3, maxLength: 160 },
          module_title: { type: 'string', minLength: 1, maxLength: 120 },
          description: { type: ['string', 'null'], maxLength: 500 },
          content: { type: 'string', minLength: 1, maxLength: 100000 },
          video_url: { type: ['string', 'null'], format: 'uri' },
          duration_minutes: { type: ['integer', 'null'], minimum: 1, maximum: 1000 },
          position: { type: 'integer', minimum: 1, maximum: 10000 },
          is_published: { type: 'boolean' },
        },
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
            maxLength: 64,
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
            enum: ['Dev', 'Data', 'other'],
            default: 'other',
          },
        },
      },
      UpdateCourseInput: {
        type: 'object',
        properties: {
          title: { type: 'string', minLength: 3, maxLength: 64 },
          description: { type: ['string', 'null'], maxLength: 5000 },
          level: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'] },
          category: { type: 'string', enum: ['Dev', 'Data', 'other'] },
          status: { type: 'string', enum: ['draft', 'published', 'archived'] },
        },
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
    '/demo/authenticated': {
      get: {
        ...secured,
        tags: ['Authorization demos'],
        operationId: 'demoAuthenticated',
        summary: 'Démontre authenticate',
        responses: { '200': { description: 'Autorisé' }, '401': error('Non authentifié') },
      },
    },
    '/demo/verified': {
      get: {
        ...secured,
        tags: ['Authorization demos'],
        operationId: 'demoVerified',
        summary: 'Démontre requireVerifiedEmail',
        responses: { '200': { description: 'Autorisé' }, '403': error('Email non vérifié') },
      },
    },
    '/demo/admin': {
      get: {
        ...secured,
        tags: ['Authorization demos'],
        operationId: 'demoAdmin',
        summary: 'Démontre authorize(admin)',
        responses: { '200': { description: 'Autorisé' }, '403': error('Rôle insuffisant') },
      },
    },
    '/demo/teaching-team': {
      get: {
        ...secured,
        tags: ['Authorization demos'],
        operationId: 'demoTeachingTeam',
        summary: 'Démontre authorize(admin, teacher)',
        responses: { '200': { description: 'Autorisé' }, '403': error('Rôle insuffisant') },
      },
    },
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
            schema: { type: 'string', maxLength: 64 },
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
        description: 'Réservé aux formateurs. Les résultats incluent les brouillons.',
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
        ],
        responses: {
          '200': {
            description: 'Liste paginée des cours du formateur',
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
          '403': error('Réservé aux formateurs'),
        },
      },
    },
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
    },
    '/courses/{courseId}/lessons': {
      get: {
        ...secured,
        tags: ['Courses'],
        operationId: 'listCourseLessons',
        summary: 'Liste les leçons publiées d’un cours auquel l’apprenant est inscrit',
        description: 'Le formateur propriétaire et les administrateurs voient aussi les brouillons.',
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
    '/courses/{courseId}/lessons/{lessonId}': {
      get: {
        ...secured,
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
    },
    '/test/courses/{courseId}/enrolers': {
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'bulkEnrollCourseStudents',
        summary: 'Ajoute plusieurs étudiants à un cours',
        description:
          'Accessible à un administrateur pour tout cours ou au professeur propriétaire du cours.',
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


    '/live-sessions/{id}/engagement/events': {
      post: {
        ...secured,
        tags: ['Live engagement'],
        operationId: 'recordLiveEngagementEvent',
        summary: 'Enregistre un événement d’engagement sans identité d’apprenant',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          ...json({
            type: 'object',
            required: ['v', 'id', 'ts', 'type', 'payload'],
            properties: {
              v: { type: 'integer', const: 1 },
              id: { type: 'string', format: 'uuid' },
              ts: { type: 'string', format: 'date-time' },
              type: { type: 'string', enum: ['engagement.presence.start', 'engagement.presence.answer', 'engagement.presence.close', 'engagement.reaction', 'engagement.poll.start', 'engagement.poll.vote', 'engagement.poll.close', 'engagement.hand.raise', 'engagement.hand.lower'] },
              payload: { type: 'object', additionalProperties: true },
            },
          }),
        },
        responses: {
          '201': { description: 'Événement enregistré ou déjà reçu' },
          '400': error('Enveloppe ou charge utile invalide'),
          '401': error('Authentification requise'),
          '403': error('Professeur propriétaire ou administrateur requis'),
          '404': error('Classe introuvable'),
          '409': error('La classe n’est plus en direct'),
        },
      },
    },
    '/live-sessions/{id}/engagement/report': {
      get: {
        ...secured,
        tags: ['Live engagement'],
        operationId: 'getLiveEngagementReport',
        summary: 'Retourne un rapport agrégé de la classe',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          '200': { description: 'Rapport agrégé ; présence individuelle non disponible dans cette version' },
          '401': error('Authentification requise'),
          '403': error('Professeur propriétaire ou administrateur requis'),
          '404': error('Classe introuvable'),
        },
      },
    },


    '/courses/{courseId}/quizzes': {
      get: {
        ...secured,
        tags: ['Quizzes'],
        operationId: 'listCourseQuizzes',
        summary: 'Liste les évaluations accessibles dans une formation',
        parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Évaluations et meilleurs scores' }, '401': error('Authentification requise'), '403': error('Inscription active requise'), '404': error('Formation introuvable') },
      },
      post: {
        ...secured,
        tags: ['Quizzes'],
        operationId: 'createCourseQuiz',
        summary: 'Crée une évaluation pour la formation',
        parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          ...json({
            type: 'object',
            required: ['title', 'questions'],
            properties: {
              title: { type: 'string', minLength: 3, maxLength: 160 },
              description: { type: ['string', 'null'], maxLength: 500 },
              passing_score: { type: 'integer', minimum: 1, maximum: 100, default: 70 },
              is_published: { type: 'boolean', default: false },
              questions: { type: 'array', minItems: 1, maxItems: 40, items: { type: 'object' } },
            },
          }),
        },
        responses: { '201': { description: 'Évaluation créée' }, '400': error('Définition invalide'), '401': error('Authentification requise'), '403': error('Professeur propriétaire ou administrateur requis') },
      },
    },
    '/quizzes/{quizId}': {
      get: {
        ...secured,
        tags: ['Quizzes'],
        operationId: 'getQuiz',
        summary: 'Retourne les questions sans exposer les bonnes réponses',
        parameters: [{ name: 'quizId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Évaluation et choix de réponse' }, '401': error('Authentification requise'), '403': error('Inscription active requise'), '404': error('Évaluation introuvable') },
      },
      patch: {
        ...secured,
        tags: ['Quizzes'],
        operationId: 'updateQuiz',
        summary: 'Modifie une évaluation (professeur propriétaire ou admin)',
        parameters: [{ name: 'quizId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          ...json({
            type: 'object',
            properties: {
              title: { type: 'string' },
              description: { type: ['string', 'null'] },
              passing_score: { type: 'integer' },
              is_published: { type: 'boolean' },
              questions: { type: 'array', items: { type: 'object' } },
            },
          }),
        },
        responses: { '200': { description: 'Évaluation mise à jour' }, '400': error('Définition invalide'), '401': error('Authentification requise'), '403': error('Action interdite'), '404': error('Évaluation introuvable') },
      },
    },
    '/quizzes/{quizId}/attempts': {
      post: {
        ...secured,
        tags: ['Quizzes'],
        operationId: 'submitQuizAttempt',
        summary: 'Corrige les réponses côté serveur et enregistre une tentative',
        parameters: [{ name: 'quizId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          ...json({
            type: 'object',
            required: ['answers'],
            properties: {
              answers: {
                type: 'object',
                additionalProperties: {
                  type: 'array',
                  items: { type: 'string' },
                },
              },
            },
          }),
        },
        responses: { '201': { description: 'Score, réussite et nombre de bonnes réponses' }, '400': error('Réponses invalides'), '401': error('Authentification requise'), '403': error('Apprenant inscrit et adresse vérifiée requis'), '404': error('Évaluation introuvable') },
      },
    },
    '/quizzes/{quizId}/attempts/me': {
      get: {
        ...secured,
        tags: ['Quizzes'],
        operationId: 'listMyQuizAttempts',
        summary: 'Liste les tentatives de l’apprenant connecté',
        parameters: [{ name: 'quizId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Historique des tentatives' }, '401': error('Authentification requise'), '403': error('Apprenant inscrit requis'), '404': error('Évaluation introuvable') },
      },
    },


    '/certificates/me': {
      get: {
        ...secured,
        tags: ['Certificates'],
        operationId: 'listMyCertificates',
        summary: 'Liste les certificats de l’apprenant connecté',
        responses: {
          '200': { description: 'Certificats obtenus' },
          '401': error('Authentification requise'),
          '403': error('Réservé aux apprenants'),
        },
      },
    },
    '/certificates/{certificateId}/verify': {
      get: {
        tags: ['Certificates'],
        operationId: 'verifyCertificate',
        summary: 'Vérifie publiquement l’authenticité d’un certificat',
        parameters: [{ name: 'certificateId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          '200': { description: 'Résultat de la vérification' },
          '404': error('Certificat introuvable'),
        },
      },
    },


  },
}
