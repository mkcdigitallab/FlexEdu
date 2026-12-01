import { levels } from '../data/coursePresentation.js'
import { courseCategories } from '../data/courseCategories.js'
import { fallbackCover, getCourseCover } from '../data/courseCover.js'
import { Icon } from './Icon.jsx'

export function Card({ course, index = 0, action = null, showArrow = false }) {
  const teacherName = course.teacher?.name || course.teacher_name || ''
  const category =
    courseCategories.find(({ value }) => value === course.category)?.label ||
    'Formation'

  return (
    <article className="course-card" style={{ '--delay': `${index * 80}ms` }}>
      <div className="card-image">
        <img
          src={getCourseCover(course)}
          alt=""
          loading="lazy"
          onError={(event) => {
            event.currentTarget.src = fallbackCover
          }}
        />
        <span>{category}</span>
        {showArrow && <i><Icon name="arrow" size={16} /></i>}
      </div>
      <div className="card-body">
        <div className="card-meta">
          <span>{levels[course.level] || 'Tous niveaux'}</span>
          {course.duration && <><b />{course.duration}</>}
        </div>
        <h3>{course.title}</h3>
        <p>{course.description || 'Découvrez le contenu de cette formation et avancez à votre rythme.'}</p>
        {teacherName && (
          <div className="card-foot">
            <span className="teacher-avatar" aria-hidden="true">
              {teacherName.slice(0, 1).toUpperCase()}
            </span>
            <span>{teacherName}</span>
          </div>
        )}
        {action && <div className="card-action">{action}</div>}
      </div>
    </article>
  )
}
