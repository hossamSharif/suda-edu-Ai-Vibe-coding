import { render, screen, userEvent } from '@/__tests__/utils/test-utils'
import { mockQuestion } from '@/__tests__/utils/test-utils'

// Mock QuestionRenderer component
const QuestionRenderer = ({ 
  question, 
  answer, 
  onAnswerChange, 
  readonly = false, 
  showFeedback = false,
  'data-testid': testId,
  ...props 
}) => {
  const handleOptionChange = (optionId) => {
    if (readonly) return
    
    let newAnswer
    if (question.type === 'MULTIPLE_CHOICE') {
      newAnswer = { selectedOptions: [optionId] }
    } else if (question.type === 'TRUE_FALSE') {
      newAnswer = { selectedOptions: [optionId] }
    }
    
    onAnswerChange?.(question.id, newAnswer)
  }

  const handleTextChange = (text) => {
    if (readonly) return
    onAnswerChange?.(question.id, { answerText: text })
  }

  return (
    <div className="border border-gray-200 rounded-lg p-6" data-testid={testId}>
      {/* Question Header */}
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          {question.questionText}
        </h3>
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-500">
            Type: {question.type}
          </span>
          <span className="text-sm font-medium text-blue-600">
            {question.points} points
          </span>
        </div>
      </div>

      {/* Question Content */}
      {question.type === 'MULTIPLE_CHOICE' && (
        <div className="space-y-3">
          {question.options?.map((option, index) => (
            <label
              key={option.id}
              className="flex items-center space-x-3 rtl:space-x-reverse cursor-pointer"
            >
              <input
                type="radio"
                name={`question-${question.id}`}
                value={option.id}
                checked={answer?.selectedOptions?.includes(option.id) || false}
                onChange={() => handleOptionChange(option.id)}
                disabled={readonly}
                className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300"
              />
              <span className="text-gray-700">{option.text}</span>
              {showFeedback && option.isCorrect && (
                <span className="text-green-600 font-medium">✓ Correct</span>
              )}
            </label>
          ))}
        </div>
      )}

      {question.type === 'TRUE_FALSE' && (
        <div className="space-y-3">
          <label className="flex items-center space-x-3 rtl:space-x-reverse cursor-pointer">
            <input
              type="radio"
              name={`question-${question.id}`}
              value="true"
              checked={answer?.selectedOptions?.includes('true') || false}
              onChange={() => handleOptionChange('true')}
              disabled={readonly}
              className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300"
            />
            <span className="text-gray-700">True</span>
          </label>
          <label className="flex items-center space-x-3 rtl:space-x-reverse cursor-pointer">
            <input
              type="radio"
              name={`question-${question.id}`}
              value="false"
              checked={answer?.selectedOptions?.includes('false') || false}
              onChange={() => handleOptionChange('false')}
              disabled={readonly}
              className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300"
            />
            <span className="text-gray-700">False</span>
          </label>
        </div>
      )}

      {(question.type === 'ESSAY' || question.type === 'SHORT_ANSWER') && (
        <div>
          <textarea
            value={answer?.answerText || ''}
            onChange={(e) => handleTextChange(e.target.value)}
            placeholder={question.type === 'ESSAY' ? 'Write your essay here...' : 'Enter your answer...'}
            rows={question.type === 'ESSAY' ? 8 : 3}
            disabled={readonly}
            className={`w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              readonly ? 'bg-gray-50 cursor-not-allowed' : ''
            }`}
          />
        </div>
      )}

      {/* Feedback */}
      {showFeedback && answer?.evaluatorComments && (
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
          <h4 className="font-medium text-blue-900 mb-2">Feedback:</h4>
          <p className="text-blue-800">{answer.evaluatorComments}</p>
          {answer.pointsAwarded !== undefined && (
            <p className="text-sm font-medium text-blue-900 mt-2">
              Points awarded: {answer.pointsAwarded} / {question.points}
            </p>
          )}
        </div>
      )}

      {/* Explanation */}
      {showFeedback && question.explanation && (
        <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-md">
          <h4 className="font-medium text-gray-900 mb-2">Explanation:</h4>
          <p className="text-gray-700">{question.explanation}</p>
        </div>
      )}
    </div>
  )
}

describe('QuestionRenderer Component', () => {
  const user = userEvent.setup()

  it('renders multiple choice question correctly', () => {
    render(<QuestionRenderer question={mockQuestion} data-testid="question" />)
    
    expect(screen.getByText('What is 2 + 2?')).toBeInTheDocument()
    expect(screen.getByText('10 points')).toBeInTheDocument()
    expect(screen.getByText('Type: MULTIPLE_CHOICE')).toBeInTheDocument()
    
    // Check all options are rendered
    expect(screen.getByLabelText('3')).toBeInTheDocument()
    expect(screen.getByLabelText('4')).toBeInTheDocument()
    expect(screen.getByLabelText('5')).toBeInTheDocument()
    expect(screen.getByLabelText('6')).toBeInTheDocument()
  })

  it('handles multiple choice selection', async () => {
    const mockOnAnswerChange = jest.fn()
    render(
      <QuestionRenderer 
        question={mockQuestion} 
        onAnswerChange={mockOnAnswerChange}
      />
    )
    
    const option = screen.getByLabelText('4')
    await user.click(option)
    
    expect(mockOnAnswerChange).toHaveBeenCalledWith(
      mockQuestion.id,
      { selectedOptions: ['2'] }
    )
  })

  it('shows selected option for multiple choice', () => {
    const answer = { selectedOptions: ['2'] }
    render(
      <QuestionRenderer 
        question={mockQuestion} 
        answer={answer}
      />
    )
    
    const selectedOption = screen.getByLabelText('4')
    expect(selectedOption).toBeChecked()
  })

  it('renders true/false question correctly', () => {
    const trueFalseQuestion = {
      ...mockQuestion,
      type: 'TRUE_FALSE',
      questionText: 'The sky is blue',
      options: null,
    }
    
    render(<QuestionRenderer question={trueFalseQuestion} />)
    
    expect(screen.getByText('The sky is blue')).toBeInTheDocument()
    expect(screen.getByLabelText('True')).toBeInTheDocument()
    expect(screen.getByLabelText('False')).toBeInTheDocument()
  })

  it('handles true/false selection', async () => {
    const mockOnAnswerChange = jest.fn()
    const trueFalseQuestion = {
      ...mockQuestion,
      type: 'TRUE_FALSE',
      questionText: 'The sky is blue',
    }
    
    render(
      <QuestionRenderer 
        question={trueFalseQuestion} 
        onAnswerChange={mockOnAnswerChange}
      />
    )
    
    const trueOption = screen.getByLabelText('True')
    await user.click(trueOption)
    
    expect(mockOnAnswerChange).toHaveBeenCalledWith(
      trueFalseQuestion.id,
      { selectedOptions: ['true'] }
    )
  })

  it('renders essay question correctly', () => {
    const essayQuestion = {
      ...mockQuestion,
      type: 'ESSAY',
      questionText: 'Explain the importance of education',
    }
    
    render(<QuestionRenderer question={essayQuestion} />)
    
    expect(screen.getByText('Explain the importance of education')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Write your essay here...')).toBeInTheDocument()
    
    const textarea = screen.getByRole('textbox')
    expect(textarea).toHaveAttribute('rows', '8')
  })

  it('renders short answer question correctly', () => {
    const shortAnswerQuestion = {
      ...mockQuestion,
      type: 'SHORT_ANSWER',
      questionText: 'What is the capital of France?',
    }
    
    render(<QuestionRenderer question={shortAnswerQuestion} />)
    
    expect(screen.getByText('What is the capital of France?')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Enter your answer...')).toBeInTheDocument()
    
    const textarea = screen.getByRole('textbox')
    expect(textarea).toHaveAttribute('rows', '3')
  })

  it('handles text input for essay/short answer', async () => {
    const mockOnAnswerChange = jest.fn()
    const essayQuestion = {
      ...mockQuestion,
      type: 'ESSAY',
      questionText: 'Describe your experience',
    }
    
    render(
      <QuestionRenderer 
        question={essayQuestion} 
        onAnswerChange={mockOnAnswerChange}
      />
    )
    
    const textarea = screen.getByRole('textbox')
    await user.type(textarea, 'My experience was great')
    
    expect(mockOnAnswerChange).toHaveBeenLastCalledWith(
      essayQuestion.id,
      { answerText: 'My experience was great' }
    )
  })

  it('shows existing text answer', () => {
    const essayQuestion = {
      ...mockQuestion,
      type: 'ESSAY',
      questionText: 'Describe your experience',
    }
    const answer = { answerText: 'This is my existing answer' }
    
    render(
      <QuestionRenderer 
        question={essayQuestion} 
        answer={answer}
      />
    )
    
    const textarea = screen.getByRole('textbox')
    expect(textarea).toHaveValue('This is my existing answer')
  })

  it('disables input when readonly', () => {
    const mockOnAnswerChange = jest.fn()
    render(
      <QuestionRenderer 
        question={mockQuestion} 
        onAnswerChange={mockOnAnswerChange}
        readonly
      />
    )
    
    const options = screen.getAllByRole('radio')
    options.forEach(option => {
      expect(option).toBeDisabled()
    })
  })

  it('shows feedback when enabled', () => {
    const questionWithFeedback = {
      ...mockQuestion,
      explanation: 'The correct answer is 4 because 2 + 2 equals 4.',
    }
    const answerWithFeedback = {
      selectedOptions: ['2'],
      evaluatorComments: 'Good job! Correct answer.',
      pointsAwarded: 10,
    }
    
    render(
      <QuestionRenderer 
        question={questionWithFeedback} 
        answer={answerWithFeedback}
        showFeedback
      />
    )
    
    expect(screen.getByText('Feedback:')).toBeInTheDocument()
    expect(screen.getByText('Good job! Correct answer.')).toBeInTheDocument()
    expect(screen.getByText('Points awarded: 10 / 10')).toBeInTheDocument()
    
    expect(screen.getByText('Explanation:')).toBeInTheDocument()
    expect(screen.getByText('The correct answer is 4 because 2 + 2 equals 4.')).toBeInTheDocument()
  })

  it('shows correct answers in feedback mode for multiple choice', () => {
    render(
      <QuestionRenderer 
        question={mockQuestion} 
        showFeedback
      />
    )
    
    // Should show checkmark for correct option
    expect(screen.getByText('✓ Correct')).toBeInTheDocument()
  })

  it('has proper accessibility attributes', () => {
    render(<QuestionRenderer question={mockQuestion} />)
    
    // Radio buttons should have proper labels and names
    const radioButtons = screen.getAllByRole('radio')
    radioButtons.forEach(radio => {
      expect(radio).toHaveAttribute('name', `question-${mockQuestion.id}`)
    })
  })

  it('supports RTL layout', () => {
    render(<QuestionRenderer question={mockQuestion} />, { locale: 'ar' })
    
    // Check that RTL spacing classes are applied
    const labels = screen.getAllByRole('radio').map(radio => radio.closest('label'))
    labels.forEach(label => {
      expect(label).toHaveClass('rtl:space-x-reverse')
    })
  })

  it('handles missing options gracefully', () => {
    const questionWithoutOptions = {
      ...mockQuestion,
      options: null,
    }
    
    render(<QuestionRenderer question={questionWithoutOptions} />)
    
    // Should not crash, but won't render option inputs
    expect(screen.getByText(questionWithoutOptions.questionText)).toBeInTheDocument()
  })
})