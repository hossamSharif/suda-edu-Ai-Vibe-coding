'use client';

import { useState, useEffect } from 'react';
import { useAdmin, withAdminAuth } from '@/lib/admin-auth';
import { useTranslations } from 'next-intl';
import { QuestionModal } from '@/components/admin/QuestionModal';
import { 
  PlusIcon, 
  MagnifyingGlassIcon, 
  FunnelIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  DocumentDuplicateIcon,
  TagIcon,
  BookOpenIcon,
  ClockIcon
} from '@heroicons/react/24/outline';

type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'ESSAY' | 'SHORT_ANSWER';
type QuestionLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

interface Question {
  id: string;
  type: QuestionType;
  questionText: string;
  questionTextTranslations: Record<string, string>;
  explanation?: string;
  explanationTranslations?: Record<string, string>;
  points: number;
  allowPartialCredit: boolean;
  options?: Array<{
    id: string;
    text: string;
    textTranslations: Record<string, string>;
    isCorrect: boolean;
  }>;
  evaluationRubric?: string;
  expectedKeywords?: string[];
  tags: string[];
  category: string;
  level: QuestionLevel;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<QuestionType | 'all'>('all');
  const [levelFilter, setLevelFilter] = useState<QuestionLevel | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedQuestions, setSelectedQuestions] = useState<string[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewQuestion, setPreviewQuestion] = useState<Question | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  
  const { adminUser } = useAdmin();
  const t = useTranslations('admin');

  // Mock questions data for development
  const mockQuestions: Question[] = [
    {
      id: '1',
      type: 'MULTIPLE_CHOICE',
      questionText: 'ما هي أساسيات البرمجة الشيئية في JavaScript؟',
      questionTextTranslations: {
        ar: 'ما هي أساسيات البرمجة الشيئية في JavaScript؟',
        en: 'What are the fundamentals of Object-Oriented Programming in JavaScript?',
        es: '¿Cuáles son los fundamentos de la Programación Orientada a Objetos en JavaScript?'
      },
      explanation: 'البرمجة الشيئية تعتمد على المفاهيم الأساسية مثل الكائنات والفئات',
      explanationTranslations: {
        ar: 'البرمجة الشيئية تعتمد على المفاهيم الأساسية مثل الكائنات والفئات',
        en: 'Object-oriented programming is based on fundamental concepts like objects and classes',
        es: 'La programación orientada a objetos se basa en conceptos fundamentales como objetos y clases'
      },
      points: 5,
      allowPartialCredit: true,
      options: [
        {
          id: '1a',
          text: 'الكائنات والفئات والوراثة',
          textTranslations: {
            ar: 'الكائنات والفئات والوراثة',
            en: 'Objects, Classes, and Inheritance',
            es: 'Objetos, Clases y Herencia'
          },
          isCorrect: true
        },
        {
          id: '1b',
          text: 'المتغيرات والدوال فقط',
          textTranslations: {
            ar: 'المتغيرات والدوال فقط',
            en: 'Variables and Functions only',
            es: 'Solo Variables y Funciones'
          },
          isCorrect: false
        },
        {
          id: '1c',
          text: 'HTML و CSS',
          textTranslations: {
            ar: 'HTML و CSS',
            en: 'HTML and CSS',
            es: 'HTML y CSS'
          },
          isCorrect: false
        }
      ],
      tags: ['javascript', 'oop', 'programming-basics'],
      category: 'تقنية المعلومات',
      level: 'INTERMEDIATE',
      usageCount: 12,
      createdAt: '2024-01-15T10:00:00Z',
      updatedAt: '2024-01-20T15:30:00Z',
      createdBy: 'admin@suda-edu.com'
    },
    {
      id: '2',
      type: 'TRUE_FALSE',
      questionText: 'هل يمكن استخدام JavaScript في تطوير الخوادم؟',
      questionTextTranslations: {
        ar: 'هل يمكن استخدام JavaScript في تطوير الخوادم؟',
        en: 'Can JavaScript be used for server-side development?',
        es: '¿Se puede usar JavaScript para el desarrollo del lado del servidor?'
      },
      explanation: 'نعم، يمكن استخدام JavaScript في الخوادم باستخدام Node.js',
      explanationTranslations: {
        ar: 'نعم، يمكن استخدام JavaScript في الخوادم باستخدام Node.js',
        en: 'Yes, JavaScript can be used on servers using Node.js',
        es: 'Sí, JavaScript se puede usar en servidores usando Node.js'
      },
      points: 2,
      allowPartialCredit: false,
      tags: ['javascript', 'nodejs', 'server-side'],
      category: 'تقنية المعلومات',
      level: 'BEGINNER',
      usageCount: 8,
      createdAt: '2024-01-10T08:00:00Z',
      updatedAt: '2024-01-18T12:00:00Z',
      createdBy: 'admin@suda-edu.com'
    },
    {
      id: '3',
      type: 'ESSAY',
      questionText: 'اشرح مفهوم إدارة المشاريع الرشيقة (Agile) وفوائدها.',
      questionTextTranslations: {
        ar: 'اشرح مفهوم إدارة المشاريع الرشيقة (Agile) وفوائدها.',
        en: 'Explain the concept of Agile project management and its benefits.',
        es: 'Explica el concepto de gestión de proyectos Agile y sus beneficios.'
      },
      evaluationRubric: 'يجب أن تتضمن الإجابة تعريف Agile، مبادئها الأساسية، وعلى الأقل 3 فوائد',
      expectedKeywords: ['مرونة', 'تكرارات', 'فرق', 'تحسين مستمر', 'عملاء'],
      points: 15,
      allowPartialCredit: true,
      tags: ['project-management', 'agile', 'methodology'],
      category: 'إدارة الأعمال',
      level: 'INTERMEDIATE',
      usageCount: 5,
      createdAt: '2024-01-05T14:00:00Z',
      updatedAt: '2024-01-12T09:30:00Z',
      createdBy: 'admin@suda-edu.com'
    },
    {
      id: '4',
      type: 'SHORT_ANSWER',
      questionText: 'ما هي الكلمات المفتاحية الأساسية في اللغة الإنجليزية للأعمال؟',
      questionTextTranslations: {
        ar: 'ما هي الكلمات المفتاحية الأساسية في اللغة الإنجليزية للأعمال؟',
        en: 'What are the key vocabulary words in Business English?',
        es: '¿Cuáles son las palabras clave del vocabulario en inglés comercial?'
      },
      expectedKeywords: ['meeting', 'deadline', 'project', 'team', 'budget', 'client'],
      points: 8,
      allowPartialCredit: true,
      tags: ['english', 'business', 'vocabulary'],
      category: 'اللغات',
      level: 'BEGINNER',
      usageCount: 15,
      createdAt: '2024-01-08T11:00:00Z',
      updatedAt: '2024-01-22T16:45:00Z',
      createdBy: 'admin@suda-edu.com'
    }
  ];

  const categories = ['all', 'تقنية المعلومات', 'إدارة الأعمال', 'اللغات'];

  useEffect(() => {
    // Simulate API call
    const loadQuestions = async () => {
      setLoading(true);
      // In real implementation, use: const result = await api.question.getQuestionBank.query();
      await new Promise(resolve => setTimeout(resolve, 1000));
      setQuestions(mockQuestions);
      setLoading(false);
    };

    loadQuestions();
  }, []);

  const filteredQuestions = questions.filter(question => {
    const matchesSearch = question.questionText.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         question.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesType = typeFilter === 'all' || question.type === typeFilter;
    const matchesLevel = levelFilter === 'all' || question.level === levelFilter;
    const matchesCategory = categoryFilter === 'all' || question.category === categoryFilter;
                         
    return matchesSearch && matchesType && matchesLevel && matchesCategory;
  });

  const getTypeDisplay = (type: QuestionType) => {
    const typeLabels = {
      MULTIPLE_CHOICE: 'اختيار متعدد',
      TRUE_FALSE: 'صح/خطأ',
      ESSAY: 'مقالي',
      SHORT_ANSWER: 'إجابة قصيرة'
    };
    return typeLabels[type];
  };

  const getLevelDisplay = (level: QuestionLevel) => {
    const levelLabels = {
      BEGINNER: 'مبتدئ',
      INTERMEDIATE: 'متوسط',
      ADVANCED: 'متقدم'
    };
    return levelLabels[level];
  };

  const getLevelColor = (level: QuestionLevel) => {
    const colors = {
      BEGINNER: 'bg-green-100 text-green-800',
      INTERMEDIATE: 'bg-yellow-100 text-yellow-800',
      ADVANCED: 'bg-red-100 text-red-800'
    };
    return colors[level];
  };

  const getTypeColor = (type: QuestionType) => {
    const colors = {
      MULTIPLE_CHOICE: 'bg-blue-100 text-blue-800',
      TRUE_FALSE: 'bg-purple-100 text-purple-800',
      ESSAY: 'bg-orange-100 text-orange-800',
      SHORT_ANSWER: 'bg-cyan-100 text-cyan-800'
    };
    return colors[type];
  };

  const handlePreview = (question: Question) => {
    setPreviewQuestion(question);
    setShowPreviewModal(true);
  };

  const handleEdit = (question: Question) => {
    setEditingQuestion(question);
    setShowCreateModal(true);
  };

  const handleDuplicate = async (questionId: string) => {
    // In real implementation: await api.question.duplicate.mutate({ id: questionId });
    const original = questions.find(q => q.id === questionId);
    if (original) {
      const duplicated = {
        ...original,
        id: `${questionId}_copy`,
        questionText: `${original.questionText} (نسخة)`,
        usageCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      setQuestions([...questions, duplicated]);
    }
  };

  const handleSaveQuestion = (questionData: any) => {
    if (editingQuestion) {
      // Update existing question
      setQuestions(questions.map(q => 
        q.id === editingQuestion.id 
          ? {
              ...q,
              ...questionData,
              updatedAt: new Date().toISOString()
            }
          : q
      ));
    } else {
      // Create new question
      const newQuestion: Question = {
        id: `new_${Date.now()}`,
        ...questionData,
        usageCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: adminUser?.email || 'admin@suda-edu.com'
      };
      setQuestions([newQuestion, ...questions]);
    }
  };

  const handleCloseModal = () => {
    setShowCreateModal(false);
    setEditingQuestion(null);
  };

  const handleBulkAction = async (action: 'delete' | 'tag' | 'category') => {
    if (selectedQuestions.length === 0) return;

    switch (action) {
      case 'delete':
        setQuestions(questions.filter(q => !selectedQuestions.includes(q.id)));
        break;
      case 'tag':
        // In real implementation, show tag selection modal
        console.log('Bulk tag action for:', selectedQuestions);
        break;
      case 'category':
        // In real implementation, show category selection modal
        console.log('Bulk category action for:', selectedQuestions);
        break;
    }
    
    setSelectedQuestions([]);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">جاري تحميل بنك الأسئلة...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6 lg:pr-64" dir="rtl">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">بنك الأسئلة</h1>
              <p className="text-gray-600 mt-1">إدارة وتنظيم الأسئلة القابلة للإعادة الاستخدام</p>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <PlusIcon className="w-5 h-5 ml-2" />
              إضافة سؤال جديد
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="flex items-center">
                <div className="text-blue-600">
                  <BookOpenIcon className="w-6 h-6" />
                </div>
                <div className="mr-3">
                  <p className="text-sm text-gray-600">إجمالي الأسئلة</p>
                  <p className="text-2xl font-bold text-gray-900">{questions.length}</p>
                </div>
              </div>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="flex items-center">
                <div className="text-green-600">
                  <DocumentDuplicateIcon className="w-6 h-6" />
                </div>
                <div className="mr-3">
                  <p className="text-sm text-gray-600">الأكثر استخداماً</p>
                  <p className="text-2xl font-bold text-gray-900">{Math.max(...questions.map(q => q.usageCount))}</p>
                </div>
              </div>
            </div>
            <div className="bg-yellow-50 p-4 rounded-lg">
              <div className="flex items-center">
                <div className="text-yellow-600">
                  <TagIcon className="w-6 h-6" />
                </div>
                <div className="mr-3">
                  <p className="text-sm text-gray-600">الفئات</p>
                  <p className="text-2xl font-bold text-gray-900">{categories.length - 1}</p>
                </div>
              </div>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg">
              <div className="flex items-center">
                <div className="text-purple-600">
                  <ClockIcon className="w-6 h-6" />
                </div>
                <div className="mr-3">
                  <p className="text-sm text-gray-600">المحدثة حديثاً</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {questions.filter(q => 
                      new Date(q.updatedAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
                    ).length}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-5 gap-4">
            {/* Search */}
            <div className="xl:col-span-2">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="البحث في الأسئلة والعلامات..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Type Filter */}
            <div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as any)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">جميع الأنواع</option>
                <option value="MULTIPLE_CHOICE">اختيار متعدد</option>
                <option value="TRUE_FALSE">صح/خطأ</option>
                <option value="ESSAY">مقالي</option>
                <option value="SHORT_ANSWER">إجابة قصيرة</option>
              </select>
            </div>

            {/* Level Filter */}
            <div>
              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value as any)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">جميع المستويات</option>
                <option value="BEGINNER">مبتدئ</option>
                <option value="INTERMEDIATE">متوسط</option>
                <option value="ADVANCED">متقدم</option>
              </select>
            </div>

            {/* Category Filter */}
            <div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {categories.map(category => (
                  <option key={category} value={category}>
                    {category === 'all' ? 'جميع الفئات' : category}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Bulk Actions */}
          {selectedQuestions.length > 0 && (
            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-sm text-blue-800">
                  تم تحديد {selectedQuestions.length} سؤال
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleBulkAction('tag')}
                    className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                  >
                    إضافة علامات
                  </button>
                  <button
                    onClick={() => handleBulkAction('category')}
                    className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                  >
                    تغيير الفئة
                  </button>
                  <button
                    onClick={() => handleBulkAction('delete')}
                    className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
                  >
                    حذف المحدد
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Questions Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredQuestions.map((question) => (
            <div key={question.id} className="bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow">
              {/* Card Header */}
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getTypeColor(question.type)}`}>
                        {getTypeDisplay(question.type)}
                      </span>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getLevelColor(question.level)}`}>
                        {getLevelDisplay(question.level)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">{question.category}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={selectedQuestions.includes(question.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedQuestions([...selectedQuestions, question.id]);
                      } else {
                        setSelectedQuestions(selectedQuestions.filter(id => id !== question.id));
                      }
                    }}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Card Content */}
              <div className="p-4">
                <h3 className="text-sm font-medium text-gray-900 mb-3 line-clamp-2">
                  {question.questionText}
                </h3>

                {/* Tags */}
                <div className="flex flex-wrap gap-1 mb-3">
                  {question.tags.slice(0, 3).map((tag) => (
                    <span key={tag} className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-800">
                      {tag}
                    </span>
                  ))}
                  {question.tags.length > 3 && (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-800">
                      +{question.tags.length - 3}
                    </span>
                  )}
                </div>

                {/* Stats */}
                <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                  <span>النقاط: {question.points}</span>
                  <span>الاستخدام: {question.usageCount}</span>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handlePreview(question)}
                      className="text-blue-600 hover:text-blue-800 p-1 rounded"
                      title="معاينة"
                    >
                      <EyeIcon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleEdit(question)}
                      className="text-gray-600 hover:text-gray-800 p-1 rounded"
                      title="تعديل"
                    >
                      <PencilIcon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDuplicate(question.id)}
                      className="text-green-600 hover:text-green-800 p-1 rounded"
                      title="نسخ"
                    >
                      <DocumentDuplicateIcon className="w-4 h-4" />
                    </button>
                    <button
                      className="text-red-600 hover:text-red-800 p-1 rounded"
                      title="حذف"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-xs text-gray-400">
                    {new Date(question.updatedAt).toLocaleDateString('ar')}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {filteredQuestions.length === 0 && (
          <div className="bg-white rounded-lg shadow-sm p-12">
            <div className="text-center">
              <BookOpenIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-lg font-medium text-gray-900">لا توجد أسئلة</p>
              <p className="text-sm text-gray-500 mt-1">لم يتم العثور على أي أسئلة تطابق المعايير المحددة</p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="mt-4 inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <PlusIcon className="w-5 h-5 ml-2" />
                إضافة أول سؤال
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {showPreviewModal && previewQuestion && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50" dir="rtl">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">معاينة السؤال</h3>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="absolute top-4 left-4 text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>
            <div className="p-6">
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getTypeColor(previewQuestion.type)}`}>
                    {getTypeDisplay(previewQuestion.type)}
                  </span>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getLevelColor(previewQuestion.level)}`}>
                    {getLevelDisplay(previewQuestion.level)}
                  </span>
                  <span className="text-sm text-gray-600">({previewQuestion.points} نقاط)</span>
                </div>
              </div>
              
              <h4 className="text-lg font-medium text-gray-900 mb-4">
                {previewQuestion.questionText}
              </h4>

              {previewQuestion.type === 'MULTIPLE_CHOICE' && previewQuestion.options && (
                <div className="mb-4">
                  <h5 className="text-sm font-medium text-gray-700 mb-2">الخيارات:</h5>
                  <ul className="space-y-2">
                    {previewQuestion.options.map((option) => (
                      <li key={option.id} className={`p-2 rounded border ${option.isCorrect ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'}`}>
                        <span className="text-sm">{option.text}</span>
                        {option.isCorrect && <span className="text-xs text-green-600 mr-2">(الإجابة الصحيحة)</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {previewQuestion.explanation && (
                <div className="mb-4">
                  <h5 className="text-sm font-medium text-gray-700 mb-2">الشرح:</h5>
                  <p className="text-sm text-gray-600 bg-blue-50 p-3 rounded">
                    {previewQuestion.explanation}
                  </p>
                </div>
              )}

              {previewQuestion.evaluationRubric && (
                <div className="mb-4">
                  <h5 className="text-sm font-medium text-gray-700 mb-2">معايير التقييم:</h5>
                  <p className="text-sm text-gray-600 bg-yellow-50 p-3 rounded">
                    {previewQuestion.evaluationRubric}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-1 mb-4">
                <span className="text-sm font-medium text-gray-700">العلامات:</span>
                {previewQuestion.tags.map((tag) => (
                  <span key={tag} className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-800">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Question Modal */}
      <QuestionModal
        isOpen={showCreateModal}
        onClose={handleCloseModal}
        onSave={handleSaveQuestion}
        question={editingQuestion}
        categories={categories}
      />
    </div>
  );
}

export default withAdminAuth(AdminQuestionsPage);