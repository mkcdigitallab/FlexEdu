import {
  CreationOptional,
  DataTypes,
  ForeignKey,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from 'sequelize'
import { Course } from '../courses/course.model.js'
import { CourseModule } from '../course-modules/course-module.model.js'

export type LessonType = 'video' | 'text' | 'document' | 'quiz' | 'external_link'

export interface SafeLessonJSON {
  id: string
  course_id: string
  module_id: string
  title: string
  slug: string
  lesson_type: LessonType
  content_format: 'markdown'
  description: string | null
  content: string
  video_url: string | null
  duration_minutes: number | null
  module_title: string
  position: number
  is_published: boolean
  is_preview: boolean
  created_at: Date
  updated_at: Date
}

export class Lesson extends Model<
  InferAttributes<Lesson>,
  InferCreationAttributes<Lesson>
> {
  declare id: CreationOptional<string>
  declare courseId: ForeignKey<Course['id']>
  declare moduleId: CreationOptional<ForeignKey<CourseModule['id']>>
  declare title: string
  declare slug: CreationOptional<string>
  declare lessonType: CreationOptional<LessonType>
  declare contentFormat: CreationOptional<'markdown'>
  declare description: CreationOptional<string | null>
  declare content: string
  declare videoUrl: CreationOptional<string | null>
  declare durationMinutes: CreationOptional<number | null>
  declare moduleTitle: CreationOptional<string>
  declare position: CreationOptional<number>
  declare isPublished: CreationOptional<boolean>
  declare isPreview: CreationOptional<boolean>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  toSafeJSON(): SafeLessonJSON {
    return {
      id: this.id,
      course_id: this.courseId,
      module_id: this.moduleId,
      title: this.title,
      slug: this.slug,
      lesson_type: this.lessonType,
      content_format: this.contentFormat,
      description: this.description ?? null,
      content: this.content,
      video_url: this.videoUrl ?? null,
      duration_minutes: this.durationMinutes ?? null,
      module_title: this.moduleTitle,
      position: this.position,
      is_published: this.isPublished,
      is_preview: this.isPreview,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }

  static initModel(sequelize: Sequelize): typeof Lesson {
    Lesson.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          allowNull: false,
          primaryKey: true,
        },
        courseId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'course_id',
          references: { model: 'courses', key: 'id' },
          onDelete: 'CASCADE',
          onUpdate: 'RESTRICT',
        },
        moduleId: { type: DataTypes.UUID, allowNull: false, field: 'module_id', references: { model: 'course_modules', key: 'id' }, onDelete: 'CASCADE' },
        slug: { type: DataTypes.STRING(180), allowNull: false },
        lessonType: { type: DataTypes.ENUM('video', 'text', 'document', 'quiz', 'external_link'), allowNull: false, defaultValue: 'text', field: 'lesson_type' },
        contentFormat: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'markdown', field: 'content_format' },
        title: {
          type: DataTypes.STRING(160),
          allowNull: false,
        },
        description: {
          type: DataTypes.STRING(500),
          allowNull: true,
          defaultValue: null,
        },
        content: {
          type: DataTypes.TEXT('long'),
          allowNull: false,
        },
        videoUrl: {
          type: DataTypes.STRING(2048),
          allowNull: true,
          defaultValue: null,
          field: 'video_url',
        },
        durationMinutes: {
          type: DataTypes.INTEGER,
          allowNull: true,
          defaultValue: null,
          field: 'duration_minutes',
          validate: { min: 1 },
        },
        moduleTitle: {
          type: DataTypes.STRING(120),
          allowNull: false,
          defaultValue: 'Module 1',
          field: 'module_title',
        },
        position: {
          type: DataTypes.INTEGER,
          allowNull: false,
          defaultValue: 1,
        },
        isPublished: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false,
          field: 'is_published',
        },
        isPreview: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false,
          field: 'is_preview',
        },
        createdAt: {
          type: DataTypes.DATE,
          allowNull: false,
          field: 'created_at',
        },
        updatedAt: {
          type: DataTypes.DATE,
          allowNull: false,
          field: 'updated_at',
        },
      },
      {
        sequelize,
        tableName: 'lessons',
        modelName: 'Lesson',
        underscored: true,
        timestamps: true,
        indexes: [
          { unique: true, fields: ['course_id', 'position'], name: 'lessons_course_position_uq' },
          { unique: true, fields: ['course_id', 'slug'], name: 'lessons_course_slug_uq' },
          { fields: ['course_id', 'is_published'], name: 'lessons_course_published_idx' },
        ],
      },
    )

    return Lesson
  }
}
