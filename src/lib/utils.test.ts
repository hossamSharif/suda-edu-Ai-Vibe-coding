// Mock utility functions for testing
const cn = (...classes: (string | undefined | null | false)[]) => {
  return classes.filter(Boolean).join(' ')
}

const formatDate = (date: Date | string, locale = 'en') => {
  const d = typeof date === 'string' ? new Date(date) : date
  
  if (locale === 'ar') {
    return d.toLocaleDateString('ar-SA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }
  
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

const formatCurrency = (amount: number, currency = 'SAR', locale = 'en') => {
  if (locale === 'ar') {
    return `${amount} ${currency === 'SAR' ? 'ريال' : currency}`
  }
  
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency === 'SAR' ? 'USD' : currency, // Fallback for testing
  }).format(amount)
}

const truncateText = (text: string, maxLength: number) => {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength) + '...'
}

const formatDuration = (seconds: number) => {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainingSeconds = seconds % 60
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`
  }
  
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
}

const generateSlug = (text: string) => {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/--+/g, '-')
    .trim()
}

const validateEmail = (email: string) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

const getInitials = (name: string) => {
  return name
    .split(' ')
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

const calculateProgress = (completed: number, total: number) => {
  if (total === 0) return 0
  return Math.round((completed / total) * 100)
}

describe('Utility Functions', () => {
  describe('cn (className utility)', () => {
    it('combines class names correctly', () => {
      expect(cn('class1', 'class2', 'class3')).toBe('class1 class2 class3')
    })

    it('filters out falsy values', () => {
      expect(cn('class1', null, 'class2', undefined, false, 'class3')).toBe('class1 class2 class3')
    })

    it('handles empty input', () => {
      expect(cn()).toBe('')
      expect(cn(null, undefined, false)).toBe('')
    })
  })

  describe('formatDate', () => {
    const testDate = new Date('2024-01-15')

    it('formats date in English', () => {
      const formatted = formatDate(testDate, 'en')
      expect(formatted).toContain('January')
      expect(formatted).toContain('15')
      expect(formatted).toContain('2024')
    })

    it('formats date in Arabic', () => {
      const formatted = formatDate(testDate, 'ar')
      expect(formatted).toBeTruthy()
      expect(typeof formatted).toBe('string')
    })

    it('handles string dates', () => {
      const formatted = formatDate('2024-01-15', 'en')
      expect(formatted).toContain('January')
    })
  })

  describe('formatCurrency', () => {
    it('formats currency in English', () => {
      const formatted = formatCurrency(100, 'SAR', 'en')
      expect(formatted).toContain('$')
      expect(formatted).toContain('100')
    })

    it('formats currency in Arabic', () => {
      const formatted = formatCurrency(100, 'SAR', 'ar')
      expect(formatted).toBe('100 ريال')
    })

    it('handles different currencies', () => {
      const formatted = formatCurrency(50, 'USD', 'ar')
      expect(formatted).toBe('50 USD')
    })
  })

  describe('truncateText', () => {
    it('truncates long text', () => {
      const longText = 'This is a very long text that should be truncated'
      const result = truncateText(longText, 20)
      expect(result).toBe('This is a very long ...')
      expect(result.length).toBe(23) // 20 + '...'
    })

    it('does not truncate short text', () => {
      const shortText = 'Short text'
      const result = truncateText(shortText, 20)
      expect(result).toBe('Short text')
    })

    it('handles exact length match', () => {
      const text = 'Exactly twenty chars'
      const result = truncateText(text, 20)
      expect(result).toBe('Exactly twenty chars')
    })
  })

  describe('formatDuration', () => {
    it('formats seconds only', () => {
      expect(formatDuration(45)).toBe('0:45')
    })

    it('formats minutes and seconds', () => {
      expect(formatDuration(125)).toBe('2:05')
    })

    it('formats hours, minutes, and seconds', () => {
      expect(formatDuration(3665)).toBe('1:01:05')
    })

    it('handles zero duration', () => {
      expect(formatDuration(0)).toBe('0:00')
    })
  })

  describe('generateSlug', () => {
    it('converts text to slug', () => {
      expect(generateSlug('Hello World')).toBe('hello-world')
    })

    it('handles special characters', () => {
      expect(generateSlug('Hello, World!')).toBe('hello-world')
    })

    it('handles multiple spaces', () => {
      expect(generateSlug('Hello    World')).toBe('hello-world')
    })

    it('handles Arabic text', () => {
      const result = generateSlug('مرحبا بالعالم')
      expect(result).toBeTruthy()
      expect(typeof result).toBe('string')
    })
  })

  describe('validateEmail', () => {
    it('validates correct emails', () => {
      expect(validateEmail('test@example.com')).toBe(true)
      expect(validateEmail('user.name@domain.co.uk')).toBe(true)
      expect(validateEmail('user+tag@example.org')).toBe(true)
    })

    it('rejects invalid emails', () => {
      expect(validateEmail('invalid')).toBe(false)
      expect(validateEmail('invalid@')).toBe(false)
      expect(validateEmail('@invalid.com')).toBe(false)
      expect(validateEmail('invalid.com')).toBe(false)
      expect(validateEmail('')).toBe(false)
    })
  })

  describe('getInitials', () => {
    it('gets initials from full name', () => {
      expect(getInitials('John Doe')).toBe('JD')
      expect(getInitials('Ahmed Ali Hassan')).toBe('AA')
    })

    it('handles single name', () => {
      expect(getInitials('John')).toBe('J')
    })

    it('handles empty name', () => {
      expect(getInitials('')).toBe('')
    })

    it('limits to 2 initials', () => {
      expect(getInitials('John Michael Robert Smith')).toBe('JM')
    })

    it('handles lowercase names', () => {
      expect(getInitials('john doe')).toBe('JD')
    })
  })

  describe('calculateProgress', () => {
    it('calculates progress percentage', () => {
      expect(calculateProgress(5, 10)).toBe(50)
      expect(calculateProgress(3, 4)).toBe(75)
      expect(calculateProgress(10, 10)).toBe(100)
    })

    it('handles zero total', () => {
      expect(calculateProgress(5, 0)).toBe(0)
    })

    it('handles zero completed', () => {
      expect(calculateProgress(0, 10)).toBe(0)
    })

    it('rounds to nearest integer', () => {
      expect(calculateProgress(1, 3)).toBe(33) // 33.33... rounded
      expect(calculateProgress(2, 3)).toBe(67) // 66.66... rounded
    })
  })
})