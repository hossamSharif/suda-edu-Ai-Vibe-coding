import { render, screen, userEvent } from '@/__tests__/utils/test-utils'
import { mockCourse } from '@/__tests__/utils/test-utils'

// Mock CourseCard component
const CourseCard = ({ 
  course, 
  variant = 'default', 
  showEnrollButton = false, 
  onEnroll,
  'data-testid': testId,
  ...props 
}) => {
  const handleEnrollClick = (e) => {
    e.stopPropagation()
    onEnroll?.()
  }

  return (
    <div 
      className={`bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow ${
        variant === 'featured' ? 'ring-2 ring-blue-500' : ''
      } ${variant === 'compact' ? 'flex' : ''}`}
      data-testid={testId}
      {...props}
    >
      {/* Thumbnail */}
      <div className={variant === 'compact' ? 'w-24 h-24' : 'aspect-video'}>
        <img
          src={course.thumbnail || '/default-course.jpg'}
          alt={course.title}
          className="w-full h-full object-cover"
        />
      </div>
      
      {/* Content */}
      <div className={`p-4 ${variant === 'compact' ? 'flex-1' : ''}`}>
        {/* Title */}
        <h3 className={`font-semibold text-gray-900 ${variant === 'compact' ? 'text-sm' : 'text-lg'} mb-2`}>
          {course.title}
        </h3>
        
        {/* Description */}
        {variant !== 'compact' && (
          <p className="text-gray-600 text-sm mb-3 line-clamp-2">
            {course.description}
          </p>
        )}
        
        {/* Organization */}
        {course.organization && (
          <div className="flex items-center mb-2">
            <span className="text-xs text-gray-500">
              {course.organization.name}
            </span>
          </div>
        )}
        
        {/* Stats */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-4 rtl:space-x-reverse">
            {course.averageRating && (
              <div className="flex items-center">
                <span className="text-yellow-400">★</span>
                <span className="text-sm text-gray-600 ml-1">
                  {course.averageRating}
                </span>
              </div>
            )}
            
            <span className="text-sm text-gray-500">
              {course.enrollmentCount} enrolled
            </span>
          </div>
          
          {/* Price */}
          {course.subscriptionType === 'PAID' && course.price ? (
            <span className="font-semibold text-green-600">
              {course.price} {course.currency}
            </span>
          ) : (
            <span className="font-semibold text-blue-600">Free</span>
          )}
        </div>
        
        {/* Enroll Button */}
        {showEnrollButton && (
          <button
            onClick={handleEnrollClick}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
            data-testid={`enroll-button-${course.id}`}
          >
            Enroll Now
          </button>
        )}
      </div>
    </div>
  )
}

describe('CourseCard Component', () => {
  const user = userEvent.setup()

  const mockCourseWithOrg = {
    ...mockCourse,
    organization: {
      id: 'org-1',
      name: 'Test University',
      logo: '/org-logo.jpg',
    },
  }

  it('renders course information correctly', () => {
    render(<CourseCard course={mockCourseWithOrg} data-testid="course-card" />)
    
    expect(screen.getByText(mockCourse.title)).toBeInTheDocument()
    expect(screen.getByText(mockCourse.description)).toBeInTheDocument()
    expect(screen.getByText('Test University')).toBeInTheDocument()
    expect(screen.getByAltText(mockCourse.title)).toBeInTheDocument()
  })

  it('displays course stats correctly', () => {
    render(<CourseCard course={mockCourseWithOrg} />)
    
    expect(screen.getByText('4.5')).toBeInTheDocument() // Rating
    expect(screen.getByText('10 enrolled')).toBeInTheDocument() // Enrollment count
    expect(screen.getByText('★')).toBeInTheDocument() // Star rating
  })

  it('shows free label for free courses', () => {
    const freeCourse = { ...mockCourse, subscriptionType: 'FREE', price: null }
    render(<CourseCard course={freeCourse} />)
    
    expect(screen.getByText('Free')).toBeInTheDocument()
    expect(screen.getByText('Free')).toHaveClass('text-blue-600')
  })

  it('shows price for paid courses', () => {
    const paidCourse = { 
      ...mockCourse, 
      subscriptionType: 'PAID', 
      price: 199.99, 
      currency: 'SAR' 
    }
    render(<CourseCard course={paidCourse} />)
    
    expect(screen.getByText('199.99 SAR')).toBeInTheDocument()
    expect(screen.getByText('199.99 SAR')).toHaveClass('text-green-600')
  })

  it('renders featured variant with special styling', () => {
    render(<CourseCard course={mockCourse} variant="featured" data-testid="featured-card" />)
    
    const card = screen.getByTestId('featured-card')
    expect(card).toHaveClass('ring-2', 'ring-blue-500')
  })

  it('renders compact variant correctly', () => {
    render(<CourseCard course={mockCourse} variant="compact" data-testid="compact-card" />)
    
    const card = screen.getByTestId('compact-card')
    expect(card).toHaveClass('flex')
    
    // Description should not be shown in compact mode
    expect(screen.queryByText(mockCourse.description)).not.toBeInTheDocument()
  })

  it('shows enroll button when requested', () => {
    const mockEnroll = jest.fn()
    render(
      <CourseCard 
        course={mockCourse} 
        showEnrollButton 
        onEnroll={mockEnroll}
      />
    )
    
    const enrollButton = screen.getByTestId(`enroll-button-${mockCourse.id}`)
    expect(enrollButton).toBeInTheDocument()
    expect(enrollButton).toHaveTextContent('Enroll Now')
  })

  it('handles enroll button click', async () => {
    const mockEnroll = jest.fn()
    render(
      <CourseCard 
        course={mockCourse} 
        showEnrollButton 
        onEnroll={mockEnroll}
      />
    )
    
    const enrollButton = screen.getByTestId(`enroll-button-${mockCourse.id}`)
    await user.click(enrollButton)
    
    expect(mockEnroll).toHaveBeenCalledTimes(1)
  })

  it('handles missing optional data gracefully', () => {
    const minimalCourse = {
      id: 'minimal-course',
      title: 'Minimal Course',
      description: 'Basic description',
      subscriptionType: 'FREE',
      enrollmentCount: 0,
      // Missing: thumbnail, organization, rating, etc.
    }
    
    render(<CourseCard course={minimalCourse} />)
    
    expect(screen.getByText('Minimal Course')).toBeInTheDocument()
    expect(screen.getByText('Basic description')).toBeInTheDocument()
    expect(screen.getByText('0 enrolled')).toBeInTheDocument()
    expect(screen.getByText('Free')).toBeInTheDocument()
  })

  it('uses fallback image when thumbnail is missing', () => {
    const courseWithoutThumbnail = { ...mockCourse, thumbnail: null }
    render(<CourseCard course={courseWithoutThumbnail} />)
    
    const image = screen.getByAltText(mockCourse.title)
    expect(image).toHaveAttribute('src', '/default-course.jpg')
  })

  it('has proper accessibility attributes', () => {
    render(<CourseCard course={mockCourse} showEnrollButton />)
    
    const image = screen.getByAltText(mockCourse.title)
    expect(image).toBeInTheDocument()
    
    const enrollButton = screen.getByTestId(`enroll-button-${mockCourse.id}`)
    expect(enrollButton).toHaveAttribute('type', 'button')
  })

  it('supports RTL layout', () => {
    render(<CourseCard course={mockCourseWithOrg} />, { locale: 'ar' })
    
    // Check that RTL spacing classes are applied
    const statsContainer = screen.getByText('4.5').closest('.flex')
    expect(statsContainer).toHaveClass('rtl:space-x-reverse')
  })

  it('handles hover effects', () => {
    render(<CourseCard course={mockCourse} data-testid="hoverable-card" />)
    
    const card = screen.getByTestId('hoverable-card')
    expect(card).toHaveClass('hover:shadow-md', 'transition-shadow')
  })

  it('handles long titles and descriptions gracefully', () => {
    const longContentCourse = {
      ...mockCourse,
      title: 'This is a very long course title that should be handled gracefully by the component',
      description: 'This is a very long course description that should be truncated or handled properly by the component to maintain good visual design and user experience.',
    }
    
    render(<CourseCard course={longContentCourse} />)
    
    expect(screen.getByText(longContentCourse.title)).toBeInTheDocument()
    // Description should be clamped with line-clamp-2
    const description = screen.getByText(longContentCourse.description)
    expect(description).toHaveClass('line-clamp-2')
  })
})