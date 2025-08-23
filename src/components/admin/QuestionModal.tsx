'use client';

import { useState, useEffect } from 'react';
import { XMarkIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';

type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'ESSAY' | 'SHORT_ANSWER';
type QuestionLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

interface QuestionOption {
  id: string;
  text: string;
  textTranslations: Record<string, string>;
  isCorrect: boolean;
}

interface QuestionFormData {
  type: QuestionType;
  questionText: string;
  questionTextTranslations: Record<string, string>;
  explanation: string;
  explanationTranslations: Record<string, string>;
  points: number;
  allowPartialCredit: boolean;
  options: QuestionOption[];
  evaluationRubric: string;
  expectedKeywords: string[];
  tags: string[];
  category: string;
  level: QuestionLevel;
}

interface QuestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: QuestionFormData) => void;
  question?: any; // For editing existing questions
  categories: string[];
}

export function QuestionModal({ isOpen, onClose, onSave, question, categories }: QuestionModalProps) {
  const [currentLanguage, setCurrentLanguage] = useState<'ar' | 'en' | 'es'>('ar');
  const [formData, setFormData] = useState<QuestionFormData>({
    type: 'MULTIPLE_CHOICE',
    questionText: '',
    questionTextTranslations: { ar: '', en: '', es: '' },
    explanation: '',
    explanationTranslations: { ar: '', en: '', es: '' },
    points: 1,
    allowPartialCredit: false,
    options: [
      { id: '1', text: '', textTranslations: { ar: '', en: '', es: '' }, isCorrect: true },
      { id: '2', text: '', textTranslations: { ar: '', en: '', es: '' }, isCorrect: false }
    ],
    evaluationRubric: '',
    expectedKeywords: [],
    tags: [],
    category: categories[1] || '',
    level: 'BEGINNER'
  });

  const [newTag, setNewTag] = useState('');
  const [newKeyword, setNewKeyword] = useState('');

  useEffect(() => {
    if (question) {
      setFormData({
        type: question.type,
        questionText: question.questionText,
        questionTextTranslations: question.questionTextTranslations || { ar: question.questionText, en: '', es: '' },
        explanation: question.explanation || '',
        explanationTranslations: question.explanationTranslations || { ar: question.explanation || '', en: '', es: '' },
        points: question.points,
        allowPartialCredit: question.allowPartialCredit,
        options: question.options || [],
        evaluationRubric: question.evaluationRubric || '',
        expectedKeywords: question.expectedKeywords || [],
        tags: question.tags || [],
        category: question.category,
        level: question.level
      });
    }
  }, [question]);

  const updateQuestionText = (value: string) => {
    setFormData(prev => ({
      ...prev,
      questionText: currentLanguage === 'ar' ? value : prev.questionText,
      questionTextTranslations: {
        ...prev.questionTextTranslations,
        [currentLanguage]: value
      }
    }));
  };

  const updateExplanation = (value: string) => {
    setFormData(prev => ({
      ...prev,
      explanation: currentLanguage === 'ar' ? value : prev.explanation,
      explanationTranslations: {
        ...prev.explanationTranslations,
        [currentLanguage]: value
      }
    }));
  };

  const addOption = () => {
    const newOption: QuestionOption = {
      id: (formData.options.length + 1).toString(),
      text: '',
      textTranslations: { ar: '', en: '', es: '' },
      isCorrect: false
    };
    setFormData(prev => ({
      ...prev,
      options: [...prev.options, newOption]
    }));
  };

  const removeOption = (optionId: string) => {
    setFormData(prev => ({
      ...prev,
      options: prev.options.filter(opt => opt.id !== optionId)
    }));
  };

  const updateOption = (optionId: string, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      options: prev.options.map(opt => 
        opt.id === optionId 
          ? { ...opt, [field]: value }
          : opt
      )
    }));
  };

  const updateOptionText = (optionId: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      options: prev.options.map(opt => 
        opt.id === optionId 
          ? { 
              ...opt, 
              text: currentLanguage === 'ar' ? value : opt.text,
              textTranslations: {
                ...opt.textTranslations,
                [currentLanguage]: value
              }
            }
          : opt
      )
    }));
  };

  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag('');
    }
  };

  const removeTag = (tag: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tag)
    }));
  };

  const addKeyword = () => {
    if (newKeyword.trim() && !formData.expectedKeywords.includes(newKeyword.trim())) {
      setFormData(prev => ({
        ...prev,
        expectedKeywords: [...prev.expectedKeywords, newKeyword.trim()]
      }));
      setNewKeyword('');
    }
  };

  const removeKeyword = (keyword: string) => {
    setFormData(prev => ({
      ...prev,
      expectedKeywords: prev.expectedKeywords.filter(k => k !== keyword)
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!formData.questionText.trim()) {
      alert('يرجى إدخال نص السؤال');
      return;
    }

    if (formData.type === 'MULTIPLE_CHOICE' && formData.options.length < 2) {
      alert('يجب أن يحتوي سؤال الاختيار المتعدد على خيارين على الأقل');
      return;
    }

    if (formData.type === 'MULTIPLE_CHOICE' && !formData.options.some(opt => opt.isCorrect)) {
      alert('يجب تحديد إجابة صحيحة واحدة على الأقل');
      return;
    }

    onSave(formData);
    onClose();
  };

  const getLanguageLabel = (lang: 'ar' | 'en' | 'es') => {
    const labels = {
      ar: 'العربية',
      en: 'English',
      es: 'Español'
    };
    return labels[lang];
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50" dir="rtl">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[95vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">
              {question ? 'تعديل السؤال' : 'إضافة سؤال جديد'}
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Language Switcher */}
            <div className="flex items-center gap-2 mb-4">
              <span className="text-sm font-medium text-gray-700">اللغة:</span>
              {(['ar', 'en', 'es'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setCurrentLanguage(lang)}
                  className={`px-3 py-1 text-sm rounded-md ${
                    currentLanguage === lang
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {getLanguageLabel(lang)}
                </button>
              ))}
            </div>

            {/* Basic Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Question Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  نوع السؤال *
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value as QuestionType }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="MULTIPLE_CHOICE">اختيار متعدد</option>
                  <option value="TRUE_FALSE">صح/خطأ</option>
                  <option value="ESSAY">مقالي</option>
                  <option value="SHORT_ANSWER">إجابة قصيرة</option>
                </select>
              </div>

              {/* Level */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  المستوى *
                </label>
                <select
                  value={formData.level}
                  onChange={(e) => setFormData(prev => ({ ...prev, level: e.target.value as QuestionLevel }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="BEGINNER">مبتدئ</option>
                  <option value="INTERMEDIATE">متوسط</option>
                  <option value="ADVANCED">متقدم</option>
                </select>
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الفئة *
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  {categories.filter(c => c !== 'all').map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>

              {/* Points */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  النقاط *
                </label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={formData.points}
                  onChange={(e) => setFormData(prev => ({ ...prev, points: parseFloat(e.target.value) }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            {/* Question Text */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                نص السؤال ({getLanguageLabel(currentLanguage)}) *
              </label>
              <textarea
                value={formData.questionTextTranslations[currentLanguage]}
                onChange={(e) => updateQuestionText(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={3}
                required={currentLanguage === 'ar'}
                placeholder={`أدخل نص السؤال باللغة ${getLanguageLabel(currentLanguage)}`}
              />
            </div>

            {/* Options for Multiple Choice */}
            {formData.type === 'MULTIPLE_CHOICE' && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-medium text-gray-700">
                    خيارات الإجابة ({getLanguageLabel(currentLanguage)})
                  </label>
                  <button
                    type="button"
                    onClick={addOption}
                    className="inline-flex items-center px-3 py-1 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700"
                  >
                    <PlusIcon className="w-4 h-4 ml-1" />
                    إضافة خيار
                  </button>
                </div>
                <div className="space-y-3">
                  {formData.options.map((option, index) => (
                    <div key={option.id} className="flex items-center gap-3 p-3 border border-gray-200 rounded-md">
                      <input
                        type="radio"
                        name="correctAnswer"
                        checked={option.isCorrect}
                        onChange={() => {
                          setFormData(prev => ({
                            ...prev,
                            options: prev.options.map(opt => ({
                              ...opt,
                              isCorrect: opt.id === option.id
                            }))
                          }));
                        }}
                        className="w-4 h-4 text-blue-600"
                      />
                      <input
                        type="text"
                        value={option.textTranslations[currentLanguage]}
                        onChange={(e) => updateOptionText(option.id, e.target.value)}
                        className="flex-1 border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder={`الخيار ${index + 1}`}
                        required={currentLanguage === 'ar'}
                      />
                      {formData.options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeOption(option.id)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Partial Credit */}
            {(formData.type === 'MULTIPLE_CHOICE' || formData.type === 'SHORT_ANSWER') && (
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="allowPartialCredit"
                  checked={formData.allowPartialCredit}
                  onChange={(e) => setFormData(prev => ({ ...prev, allowPartialCredit: e.target.checked }))}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="allowPartialCredit" className="mr-2 text-sm text-gray-700">
                  السماح بالدرجات الجزئية
                </label>
              </div>
            )}

            {/* Explanation */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                الشرح ({getLanguageLabel(currentLanguage)})
              </label>
              <textarea
                value={formData.explanationTranslations[currentLanguage]}
                onChange={(e) => updateExplanation(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={3}
                placeholder={`شرح الإجابة الصحيحة باللغة ${getLanguageLabel(currentLanguage)}`}
              />
            </div>

            {/* Evaluation Rubric for Essay Questions */}
            {formData.type === 'ESSAY' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  معايير التقييم
                </label>
                <textarea
                  value={formData.evaluationRubric}
                  onChange={(e) => setFormData(prev => ({ ...prev, evaluationRubric: e.target.value }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                  placeholder="اكتب معايير التقييم لهذا السؤال المقالي..."
                />
              </div>
            )}

            {/* Expected Keywords for Short Answer */}
            {formData.type === 'SHORT_ANSWER' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الكلمات المفتاحية المتوقعة
                </label>
                <div className="flex items-center gap-2 mb-3">
                  <input
                    type="text"
                    value={newKeyword}
                    onChange={(e) => setNewKeyword(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addKeyword())}
                    className="flex-1 border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="أضف كلمة مفتاحية..."
                  />
                  <button
                    type="button"
                    onClick={addKeyword}
                    className="px-3 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
                  >
                    إضافة
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.expectedKeywords.map((keyword) => (
                    <span key={keyword} className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                      {keyword}
                      <button
                        type="button"
                        onClick={() => removeKeyword(keyword)}
                        className="mr-2 text-blue-600 hover:text-blue-800"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Tags */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                العلامات
              </label>
              <div className="flex items-center gap-2 mb-3">
                <input
                  type="text"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                  className="flex-1 border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="أضف علامة..."
                />
                <button
                  type="button"
                  onClick={addTag}
                  className="px-3 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
                >
                  إضافة
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.tags.map((tag) => (
                  <span key={tag} className="inline-flex items-center px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-sm">
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="mr-2 text-gray-600 hover:text-gray-800"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              {question ? 'حفظ التغييرات' : 'إنشاء السؤال'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}