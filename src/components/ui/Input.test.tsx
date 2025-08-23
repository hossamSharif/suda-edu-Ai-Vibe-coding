import { render, screen, userEvent } from '@/__tests__/utils/test-utils'

// Mock Input component
const Input = ({ 
  label, 
  placeholder, 
  type = 'text', 
  value, 
  onChange, 
  error, 
  required, 
  disabled, 
  helperText, 
  dir,
  'data-testid': testId,
  ...props 
}) => {
  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        dir={dir}
        data-testid={testId}
        className={`
          block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
          ${error ? 'border-red-300 text-red-900 focus:ring-red-500 focus:border-red-500' : 'border-gray-300'}
          ${disabled ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}
        `}
        {...props}
      />
      {helperText && (
        <p className="text-sm text-gray-500">{helperText}</p>
      )}
      {error && (
        <p className="text-sm text-red-600" role="alert">{error}</p>
      )}
    </div>
  )
}

describe('Input Component', () => {
  const user = userEvent.setup()

  it('renders with label and placeholder', () => {
    render(
      <Input 
        label="Email Address" 
        placeholder="Enter your email"
        data-testid="email-input"
      />
    )
    
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/enter your email/i)).toBeInTheDocument()
  })

  it('handles text input', async () => {
    const handleChange = jest.fn()
    render(
      <Input 
        label="Name" 
        value=""
        onChange={handleChange}
        data-testid="name-input"
      />
    )
    
    const input = screen.getByLabelText(/name/i)
    await user.type(input, 'John Doe')
    
    expect(handleChange).toHaveBeenCalledWith('J')
    expect(handleChange).toHaveBeenCalledWith('o')
    // Should be called for each character typed
    expect(handleChange).toHaveBeenCalledTimes(8)
  })

  it('shows required indicator', () => {
    render(<Input label="Required Field" required />)
    expect(screen.getByText('*')).toBeInTheDocument()
  })

  it('displays error message', () => {
    render(<Input label="Email" error="Invalid email address" />)
    const errorMessage = screen.getByRole('alert')
    expect(errorMessage).toHaveTextContent('Invalid email address')
    expect(errorMessage).toHaveClass('text-red-600')
  })

  it('displays helper text', () => {
    render(<Input label="Password" helperText="Must be at least 8 characters" />)
    expect(screen.getByText('Must be at least 8 characters')).toBeInTheDocument()
  })

  it('can be disabled', () => {
    render(<Input label="Disabled Input" disabled />)
    const input = screen.getByLabelText(/disabled input/i)
    expect(input).toBeDisabled()
    expect(input).toHaveClass('cursor-not-allowed')
  })

  it('supports different input types', () => {
    const { rerender } = render(<Input label="Email" type="email" />)
    expect(screen.getByLabelText(/email/i)).toHaveAttribute('type', 'email')

    rerender(<Input label="Password" type="password" />)
    expect(screen.getByLabelText(/password/i)).toHaveAttribute('type', 'password')

    rerender(<Input label="Number" type="number" />)
    expect(screen.getByLabelText(/number/i)).toHaveAttribute('type', 'number')
  })

  it('supports RTL direction', () => {
    render(<Input label="Arabic Text" dir="rtl" />)
    expect(screen.getByLabelText(/arabic text/i)).toHaveAttribute('dir', 'rtl')
  })

  it('applies error styles when error prop is present', () => {
    render(<Input label="Email" error="Required field" />)
    const input = screen.getByLabelText(/email/i)
    expect(input).toHaveClass('border-red-300')
  })

  it('has proper accessibility attributes', () => {
    render(
      <Input 
        label="Email Address" 
        required 
        helperText="We'll never share your email"
        error="Invalid format"
      />
    )
    
    const input = screen.getByLabelText(/email address/i)
    expect(input).toBeRequired()
    
    const errorMessage = screen.getByRole('alert')
    expect(errorMessage).toBeInTheDocument()
  })

  it('supports controlled component pattern', async () => {
    const Component = () => {
      const [value, setValue] = React.useState('')
      return (
        <Input 
          label="Controlled Input"
          value={value}
          onChange={setValue}
        />
      )
    }
    
    render(<Component />)
    const input = screen.getByLabelText(/controlled input/i)
    
    await user.type(input, 'test')
    expect(input).toHaveValue('test')
  })
})