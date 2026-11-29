import { levels } from '../data/coursePresentation.js'
import { courseCategories } from '../data/courseCategories.js'
import { Icon } from './Icon.jsx'

export function Card({ course, index = 0, action = null, showArrow = false }) {
  const teacherName = course.teacher_name || course.teacher?.name
  const category =
    courseCategories.find(({ value }) => value === course.category)?.label ||
    course.category ||
    'Parcours'

  return (
    <article
      className="course-card"
      style={{ '--delay': `${index * 90}ms` }}
    >
      <div className={course.image ? 'card-image' : 'card-image card-image-placeholder'}>
        {course.image ? (
          <img src={course.image} alt="" />
        ) : (
          <div className="card-placeholder-art" aria-hidden="true">
            <Icon name="book" size={34} />
          </div>
        )}
        <span>{category}</span>
        {showArrow && (
          <i>
            <Icon name="arrow" />
          </i>
        )}
      </div>
      <div className="card-body">
        <div className="card-meta">
          {levels[course.level] || course.level || 'Tous niveaux'}
          {course.duration && (
            <>
              <b />
              {course.duration}
            </>
          )}
        </div>
        <h3>{course.title}</h3>
        <p>{course.description}</p>
        {(teacherName || course.lessons) && (
          <div className="card-foot">
            {teacherName && (
              <>
                <span className="teacher-avatar">
                  {teacherName.slice(0, 1)}
                </span>
                {teacherName}
              </>
            )}
            {course.lessons && <small>{course.lessons} leçons</small>}
          </div>
        )}
        {action && <div className="card-action">{action}</div>}
      </div>
    </article>
  )
}
