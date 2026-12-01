import {
  CreationOptional,
  DataTypes,
  ForeignKey,
  InferAttributes,
  InferCreationAttributes,
  Model,
  NonAttribute,
  Sequelize,
} from 'sequelize';
import { User } from '../users/user.model.js'
import { Category } from '../categories/category.model.js';

export type CourseLevel = 'beginner' | 'intermediate' | 'advanced';
export type CourseStatus = 'draft' | 'published' | 'archived';
export type CourseCategory = string;

export interface SafeCourseJSON {
  id: string;
  teacher_id: string;
  title: string;
  description: string | null;
  level: CourseLevel;
  category: string;
  rating_average: number;
  rating_count: number;
  status: CourseStatus;
  teacher?: {
    id: string;
    name: string;
  };
  published_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export class Course extends Model<
  InferAttributes<Course>,
  InferCreationAttributes<Course>
> {
  declare id: CreationOptional<string>;
  declare teacherId: ForeignKey<User['id']>;
  declare title: string;
  declare description: CreationOptional<string | null>;
  declare level: CreationOptional<CourseLevel>;
  declare category: CreationOptional<string>;
  declare categoryId: CreationOptional<ForeignKey<Category['id']>>;
  declare categoryRef?: NonAttribute<Category>;
  declare ratingAverage?: NonAttribute<number>;
  declare ratingCount?: NonAttribute<number>;
  declare status: CreationOptional<CourseStatus>;
  declare publishedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare teacher?: NonAttribute<User>;


  toSafeJSON(): SafeCourseJSON {
    return {
      id: this.id,
      teacher_id: this.teacherId,
      title: this.title,
      description: this.description ?? null,
      level: this.level,
      category: this.categoryRef?.slug ?? (this.category === 'Dev' ? 'dev' : this.category === 'Data' ? 'data' : 'other'),
      rating_average: Number(this.getDataValue('ratingAverage') ?? 0),
      rating_count: Number(this.getDataValue('ratingCount') ?? 0),
      status: this.status,
      ...(this.teacher && {
        teacher: {
          id: this.teacher.id,
          name: this.teacher.name,
        },
      }),
      published_at: this.publishedAt ?? null,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    };
  }

  /**
   * Initialise le modèle et fait le mapping camelCase (TS) <-> snake_case (BDD)
   */
  static initModel(sequelize: Sequelize): typeof Course {
    Course.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          allowNull: false,
          primaryKey: true,
        },
        teacherId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'teacher_id',
          references: {
            model: 'users',
            key: 'id',
          },
          onDelete: 'RESTRICT',
          onUpdate: 'RESTRICT',
        },
        title: {
          type: DataTypes.STRING(160),
          allowNull: false,
        },
        description: {
          type: DataTypes.TEXT,
          allowNull: true,
          defaultValue: null,
        },
        level: {
          type: DataTypes.ENUM('beginner', 'intermediate', 'advanced'),
          allowNull: false,
          defaultValue: 'beginner',
        },
        categoryId: { type: DataTypes.UUID, allowNull: false, field: 'category_id', references: { model: 'categories', key: 'id' }, onDelete: 'RESTRICT' },
        category: {
          type: DataTypes.ENUM('Dev', 'Data', 'other'),
          allowNull: false,
          defaultValue: 'other',
        },
        status: {
          type: DataTypes.ENUM('draft', 'published', 'archived'),
          allowNull: false,
          defaultValue: 'draft',
        },
        publishedAt: {
          type: DataTypes.DATE,
          allowNull: true,
          defaultValue: null,
          field: 'published_at',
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
        tableName: 'courses',
        modelName: 'Course',
        underscored: true,
        timestamps: true,
      }
    );

    return Course;
  }
}