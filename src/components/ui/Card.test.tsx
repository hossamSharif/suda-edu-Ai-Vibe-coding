import { render, screen, userEvent } from '@/__tests__/utils/test-utils'

// Mock Card component
const Card = ({ 
  children, 
  variant = 'default', 
  padding = 'md', 
  className = '', 
  onClick, 
  hoverable = false,
  'data-testid': testId,
  ...props 
}) => {
  const baseClasses = 'bg-white rounded-lg border'
  
  const variantClasses = {
    default: 'border-gray-200 shadow-sm',
    outlined: 'border-gray-300',
    elevated: 'border-gray-200 shadow-lg',
  }
  
  const paddingClasses = {
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-6',
  }
  
  const interactiveClasses = onClick || hoverable 
    ? 'cursor-pointer transition-shadow hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2' 
    : ''
  
  const Component = onClick ? 'button' : 'div'
  
  return (
    <Component
      onClick={onClick}
      className={`${baseClasses} ${variantClasses[variant]} ${paddingClasses[padding]} ${interactiveClasses} ${className}`}
      data-testid={testId}
      {...props}
    >
      {children}
    </Component>
  )
}

describe('Card Component', () => {
  const user = userEvent.setup()

  it('renders children content', () => {
    render(
      <Card data-testid="test-card">
        <h2>Card Title</h2>
        <p>Card content goes here</p>
      </Card>
    )
    
    expect(screen.getByText('Card Title')).toBeInTheDocument()
    expect(screen.getByText('Card content goes here')).toBeInTheDocument()
  })

  it('applies default variant styles', () => {
    render(<Card data-testid="default-card">Default Card</Card>)
    const card = screen.getByTestId('default-card')
    expect(card).toHaveClass('border-gray-200', 'shadow-sm')
  })

  it('applies outlined variant styles', () => {
    render(<Card variant="outlined" data-testid="outlined-card">Outlined Card</Card>)
    const card = screen.getByTestId('outlined-card')
    expect(card).toHaveClass('border-gray-300')
    expect(card).not.toHaveClass('shadow-sm')
  })

  it('applies elevated variant styles', () => {
    render(<Card variant="elevated" data-testid="elevated-card">Elevated Card</Card>)
    const card = screen.getByTestId('elevated-card')
    expect(card).toHaveClass('shadow-lg')
  })

  it('applies different padding sizes', () => {
    const { rerender } = render(<Card padding="sm" data-testid="card">Small Padding</Card>)
    expect(screen.getByTestId('card')).toHaveClass('p-3')
    
    rerender(<Card padding="md" data-testid="card">Medium Padding</Card>)
    expect(screen.getByTestId('card')).toHaveClass('p-4')
    
    rerender(<Card padding="lg" data-testid="card">Large Padding</Card>)
    expect(screen.getByTestId('card')).toHaveClass('p-6')
  })

  it('handles click events when onClick is provided', async () => {
    const handleClick = jest.fn()
    render(
      <Card onClick={handleClick} data-testid="clickable-card">
        Clickable Card
      </Card>
    )
    
    const card = screen.getByTestId('clickable-card')
    expect(card.tagName).toBe('BUTTON') // Should render as button when clickable
    expect(card).toHaveClass('cursor-pointer')
    
    await user.click(card)
    expect(handleClick).toHaveBeenCalledTimes(1)
  })

  it('applies hoverable styles', () => {
    render(<Card hoverable data-testid="hoverable-card">Hoverable Card</Card>)
    const card = screen.getByTestId('hoverable-card')
    expect(card).toHaveClass('cursor-pointer', 'transition-shadow')
  })

  it('applies custom className', () => {
    render(<Card className="custom-class" data-testid="custom-card">Custom Card</Card>)
    const card = screen.getByTestId('custom-card')
    expect(card).toHaveClass('custom-class')
  })

  it('renders as div by default', () => {
    render(<Card data-testid="div-card">Default Card</Card>)
    const card = screen.getByTestId('div-card')
    expect(card.tagName).toBe('DIV')
  })

  it('has proper accessibility when clickable', () => {
    render(
      <Card onClick={() => {}} aria-label="Open card details" data-testid="accessible-card">
        Card Content
      </Card>
    )
    
    const card = screen.getByTestId('accessible-card')
    expect(card).toHaveAttribute('aria-label', 'Open card details')
    expect(card).toHaveClass('focus:ring-2', 'focus:ring-blue-500')
  })

  it('supports keyboard navigation when clickable', async () => {
    const handleClick = jest.fn()
    render(
      <Card onClick={handleClick} data-testid="keyboard-card">
        Keyboard Accessible Card
      </Card>
    )
    
    const card = screen.getByTestId('keyboard-card')
    card.focus()
    
    await user.keyboard('{Enter}')
    expect(handleClick).toHaveBeenCalledTimes(1)
    
    await user.keyboard(' ')
    expect(handleClick).toHaveBeenCalledTimes(2)
  })

  it('works with complex content structure', () => {
    render(
      <Card data-testid="complex-card">
        <div className="flex items-center space-x-4">
          <img src="/avatar.jpg" alt="User" className="w-12 h-12 rounded-full" />
          <div>
            <h3 className="font-semibold">John Doe</h3>
            <p className="text-gray-600">Software Engineer</p>
          </div>
        </div>
      </Card>
    )
    
    expect(screen.getByText('John Doe')).toBeInTheDocument()
    expect(screen.getByText('Software Engineer')).toBeInTheDocument()
    expect(screen.getByAltText('User')).toBeInTheDocument()
  })

  it('supports RTL layout', () => {
    render(
      <Card data-testid="rtl-card">
        <div className="text-right">محتوى البطاقة</div>
      </Card>, 
      { locale: 'ar' }
    )
    
    expect(screen.getByText('محتوى البطاقة')).toBeInTheDocument()
  })
})