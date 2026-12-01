const fallbackCover = '/images/learning-community.jpg'

const coverImages = {
  Dev: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1000&q=85',
  Data: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1000&q=85',
  other: fallbackCover,
}

export function getCourseCover(course) {
  return course?.image || coverImages[course?.category] || fallbackCover
}

export { fallbackCover }
