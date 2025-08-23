'use client';

import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Filter, 
  Search, 
  ArrowUpDown,
  Play,
  Pause,
  RotateCcw,
  Star,
  BarChart3,
  Download,
  Eye,
  MessageSquare
} from 'lucide-react';

// Mock data for evaluations queue - in real app this would come from tRPC
const mockSubmissions = [
  {
    id: 'sub_001',
    user: {
      id: 'user_001',
      name: 'أحمد محمد علي',
      email: 'ahmed@example.com',
      avatar: null,
    },
    examination: {
      id: 'exam_001',
      title: 'امتحان أساسيات البرمجة',
      titleTranslations: {
        ar: 'امتحان أساسيات البرمجة',
        en: 'Programming Fundamentals Exam'
      },
      passingScore: 70,
      timeLimit: 90,
      course: {
        id: 'course_001',
        title: 'أساسيات البرمجة بـ JavaScript',
        titleTranslations: {
          ar: 'أساسيات البرمجة بـ JavaScript',
          en: 'JavaScript Programming Fundamentals'
        },
        organization: {
          name: 'كلية الحاسوب والمعلومات',
          nameTranslations: {
            ar: 'كلية الحاسوب والمعلومات',
            en: 'College of Computer and Information'
          }
        }
      }
    },
    status: 'SUBMITTED',
    attemptNumber: 1,
    submittedAt: new Date('2024-01-15T10:30:00'),
    evaluationPriority: 3,
    timeSpent: 5400, // 90 minutes in seconds
    answersCount: 25,
    evaluator: null,
  },
  {
    id: 'sub_002',
    user: {
      id: 'user_002',
      name: 'فاطمة سعد الدين',
      email: 'fatima@example.com',
      avatar: null,
    },
    examination: {
      id: 'exam_002',
      title: 'امتحان قواعد البيانات المتقدم',
      titleTranslations: {
        ar: 'امتحان قواعد البيانات المتقدم',
        en: 'Advanced Database Systems Exam'
      },
      passingScore: 75,
      timeLimit: 120,
      course: {
        id: 'course_002',
        title: 'قواعد البيانات المتقدمة',
        titleTranslations: {
          ar: 'قواعد البيانات المتقدمة',
          en: 'Advanced Database Systems'
        },
        organization: {
          name: 'كلية الحاسوب والمعلومات',
          nameTranslations: {
            ar: 'كلية الحاسوب والمعلومات',
            en: 'College of Computer and Information'
          }
        }
      }
    },
    status: 'UNDER_EVALUATION',
    attemptNumber: 2,
    submittedAt: new Date('2024-01-14T15:45:00'),
    evaluationPriority: 5,
    timeSpent: 7200, // 120 minutes in seconds
    answersCount: 30,
    evaluator: {
      id: 'eval_001',
      name: 'د. محمد الأحمدي',
      email: 'ahmad@suda-edu.com',
    },
  },
  {
    id: 'sub_003',
    user: {
      id: 'user_003',
      name: 'خالد عبدالله النور',
      email: 'khalid@example.com',
      avatar: null,
    },
    examination: {
      id: 'exam_001',
      title: 'امتحان أساسيات البرمجة',
      titleTranslations: {
        ar: 'امتحان أساسيات البرمجة',
        en: 'Programming Fundamentals Exam'
      },
      passingScore: 70,
      timeLimit: 90,
      course: {
        id: 'course_001',
        title: 'أساسيات البرمجة بـ JavaScript',
        titleTranslations: {
          ar: 'أساسيات البرمجة بـ JavaScript',
          en: 'JavaScript Programming Fundamentals'
        },
        organization: {
          name: 'كلية الحاسوب والمعلومات',
          nameTranslations: {
            ar: 'كلية الحاسوب والمعلومات',
            en: 'College of Computer and Information'
          }
        }
      }
    },
    status: 'SUBMITTED',
    attemptNumber: 1,
    submittedAt: new Date('2024-01-15T14:20:00'),
    evaluationPriority: 1,
    timeSpent: 4800, // 80 minutes in seconds
    answersCount: 23,
    evaluator: null,
  },
];

const mockQueueStats = {
  pending: 15,
  inProgress: 8,
  completed: 142,
  highPriority: 4,
  averageEvaluationTime: 2400, // 40 minutes average
};

const mockWorkloadData = [
  {
    evaluator: {
      id: 'eval_001',
      name: 'د. محمد الأحمدي',
      email: 'ahmad@suda-edu.com',
    },
    activeEvaluations: 3,
    completedToday: 5,
    totalCompleted: 89,
  },
  {
    evaluator: {
      id: 'eval_002',
      name: 'د. سارة المطيري',
      email: 'sarah@suda-edu.com',
    },
    activeEvaluations: 2,
    completedToday: 3,
    totalCompleted: 76,
  },
  {
    evaluator: {
      id: 'eval_003',
      name: 'د. عبدالرحمن القحطاني',
      email: 'abdulrahman@suda-edu.com',
    },
    activeEvaluations: 1,
    completedToday: 7,
    totalCompleted: 103,
  },
];

interface EvaluationQueuePageProps {}

function EvaluationQueuePage({}: EvaluationQueuePageProps) {
  const [activeTab, setActiveTab] = useState<'queue' | 'workload' | 'analytics'>('queue');
  const [submissions, setSubmissions] = useState(mockSubmissions);
  const [filteredSubmissions, setFilteredSubmissions] = useState(mockSubmissions);
  const [queueStats] = useState(mockQueueStats);
  const [workloadData] = useState(mockWorkloadData);
  
  // Filters
  const [statusFilter, setStatusFilter] = useState<'all' | 'SUBMITTED' | 'UNDER_EVALUATION'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [courseFilter, setCourseFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'priority' | 'submitted' | 'student'>('priority');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  // Selection for bulk operations
  const [selectedSubmissions, setSelectedSubmissions] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState<'assign' | 'priority' | ''>('');
  const [selectedEvaluator, setSelectedEvaluator] = useState('');
  const [newPriority, setNewPriority] = useState(0);

  // Apply filters and sorting
  useEffect(() => {
    let filtered = [...submissions];

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(sub => sub.status === statusFilter);
    }

    // Priority filter
    if (priorityFilter !== 'all') {
      if (priorityFilter === 'high') filtered = filtered.filter(sub => sub.evaluationPriority >= 4);
      else if (priorityFilter === 'medium') filtered = filtered.filter(sub => sub.evaluationPriority >= 2 && sub.evaluationPriority < 4);
      else if (priorityFilter === 'low') filtered = filtered.filter(sub => sub.evaluationPriority < 2);
    }

    // Search term
    if (searchTerm) {
      filtered = filtered.filter(sub =>
        sub.user.name.includes(searchTerm) ||
        sub.user.email.includes(searchTerm) ||
        sub.examination.title.includes(searchTerm) ||
        sub.examination.course.title.includes(searchTerm)
      );
    }

    // Sort
    filtered.sort((a, b) => {
      let aVal: any, bVal: any;
      
      switch (sortBy) {
        case 'priority':
          aVal = a.evaluationPriority;
          bVal = b.evaluationPriority;
          break;
        case 'submitted':
          aVal = a.submittedAt.getTime();
          bVal = b.submittedAt.getTime();
          break;
        case 'student':
          aVal = a.user.name;
          bVal = b.user.name;
          break;
        default:
          aVal = a.evaluationPriority;
          bVal = b.evaluationPriority;
      }

      if (sortOrder === 'desc') {
        return bVal > aVal ? 1 : -1;
      }
      return aVal > bVal ? 1 : -1;
    });

    setFilteredSubmissions(filtered);
  }, [submissions, statusFilter, priorityFilter, courseFilter, searchTerm, sortBy, sortOrder]);

  const handleStartEvaluation = (submissionId: string) => {
    // In real app: api.evaluation.startEvaluation.mutate({ submissionId })
    setSubmissions(prev => prev.map(sub => 
      sub.id === submissionId 
        ? { 
            ...sub, 
            status: 'UNDER_EVALUATION' as const,
            evaluator: {
              id: 'current_admin',
              name: 'المشرف الحالي',
              email: 'current@admin.com'
            }
          }
        : sub
    ));
  };

  const handleAssignEvaluator = (submissionId: string, evaluatorId: string) => {
    const evaluator = mockWorkloadData.find(w => w.evaluator.id === evaluatorId)?.evaluator;
    if (evaluator) {
      setSubmissions(prev => prev.map(sub => 
        sub.id === submissionId 
          ? { ...sub, evaluator }
          : sub
      ));
    }
  };

  const handleUpdatePriority = (submissionId: string, priority: number) => {
    setSubmissions(prev => prev.map(sub => 
      sub.id === submissionId 
        ? { ...sub, evaluationPriority: priority }
        : sub
    ));
  };

  const handleBulkAction = () => {
    if (bulkAction === 'assign' && selectedEvaluator) {
      const evaluator = mockWorkloadData.find(w => w.evaluator.id === selectedEvaluator)?.evaluator;
      if (evaluator) {
        setSubmissions(prev => prev.map(sub => 
          selectedSubmissions.includes(sub.id)
            ? { ...sub, evaluator }
            : sub
        ));
      }
    } else if (bulkAction === 'priority') {
      setSubmissions(prev => prev.map(sub => 
        selectedSubmissions.includes(sub.id)
          ? { ...sub, evaluationPriority: newPriority }
          : sub
      ));
    }
    
    setSelectedSubmissions([]);
    setBulkAction('');
    setSelectedEvaluator('');
    setNewPriority(0);
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}س ${minutes}د`;
    return `${minutes}د`;
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const getPriorityColor = (priority: number) => {
    if (priority >= 4) return 'text-red-600 bg-red-50';
    if (priority >= 2) return 'text-orange-600 bg-orange-50';
    return 'text-gray-600 bg-gray-50';
  };

  const getPriorityLabel = (priority: number) => {
    if (priority >= 4) return 'عالية';
    if (priority >= 2) return 'متوسطة';
    return 'منخفضة';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SUBMITTED': return 'text-blue-600 bg-blue-50';
      case 'UNDER_EVALUATION': return 'text-orange-600 bg-orange-50';
      case 'EVALUATION_COMPLETE': return 'text-green-600 bg-green-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'SUBMITTED': return 'مُرسَل';
      case 'UNDER_EVALUATION': return 'قيد التصحيح';
      case 'EVALUATION_COMPLETE': return 'مكتمل';
      default: return 'غير معروف';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            قائمة انتظار التصحيح
          </h1>
          <p className="text-gray-600">
            إدارة وتصحيح الامتحانات المُرسَلة من الطلاب
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <Clock className="h-8 w-8 text-blue-600" />
              <div className="mr-4">
                <p className="text-sm font-medium text-gray-600">في الانتظار</p>
                <p className="text-2xl font-bold text-gray-900">{queueStats.pending}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-orange-600" />
              <div className="mr-4">
                <p className="text-sm font-medium text-gray-600">قيد التصحيح</p>
                <p className="text-2xl font-bold text-gray-900">{queueStats.inProgress}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <CheckCircle className="h-8 w-8 text-green-600" />
              <div className="mr-4">
                <p className="text-sm font-medium text-gray-600">مكتملة</p>
                <p className="text-2xl font-bold text-gray-900">{queueStats.completed}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <AlertCircle className="h-8 w-8 text-red-600" />
              <div className="mr-4">
                <p className="text-sm font-medium text-gray-600">أولوية عالية</p>
                <p className="text-2xl font-bold text-gray-900">{queueStats.highPriority}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <BarChart3 className="h-8 w-8 text-purple-600" />
              <div className="mr-4">
                <p className="text-sm font-medium text-gray-600">متوسط التصحيح</p>
                <p className="text-2xl font-bold text-gray-900">{formatTime(queueStats.averageEvaluationTime)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('queue')}
                className={`py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                  activeTab === 'queue'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                قائمة الانتظار
              </button>
              <button
                onClick={() => setActiveTab('workload')}
                className={`py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                  activeTab === 'workload'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                توزيع أعباء العمل
              </button>
              <button
                onClick={() => setActiveTab('analytics')}
                className={`py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                  activeTab === 'analytics'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                تحليلات التصحيح
              </button>
            </nav>
          </div>
        </div>

        {activeTab === 'queue' && (
          <>
            {/* Filters and Search */}
            <div className="bg-white rounded-lg shadow mb-6 p-6">
              <div className="flex flex-wrap items-center gap-4 mb-4">
                <div className="flex-1 min-w-64">
                  <div className="relative">
                    <Search className="absolute right-3 top-3 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="بحث عن طالب أو امتحان..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="block w-full pr-10 border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-right"
                    />
                  </div>
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">جميع الحالات</option>
                  <option value="SUBMITTED">مُرسَل</option>
                  <option value="UNDER_EVALUATION">قيد التصحيح</option>
                </select>

                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value as any)}
                  className="border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">جميع الأولويات</option>
                  <option value="high">أولوية عالية</option>
                  <option value="medium">أولوية متوسطة</option>
                  <option value="low">أولوية منخفضة</option>
                </select>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                    className="p-2 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    <ArrowUpDown className="h-4 w-4" />
                  </button>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="priority">الأولوية</option>
                    <option value="submitted">تاريخ الإرسال</option>
                    <option value="student">اسم الطالب</option>
                  </select>
                </div>
              </div>

              {/* Bulk Actions */}
              {selectedSubmissions.length > 0 && (
                <div className="flex items-center gap-4 p-4 bg-blue-50 rounded-lg">
                  <span className="text-sm font-medium text-blue-900">
                    {selectedSubmissions.length} عنصر محدد
                  </span>
                  
                  <select
                    value={bulkAction}
                    onChange={(e) => setBulkAction(e.target.value as any)}
                    className="border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">اختر إجراءً...</option>
                    <option value="assign">تعيين مصحح</option>
                    <option value="priority">تغيير الأولوية</option>
                  </select>

                  {bulkAction === 'assign' && (
                    <select
                      value={selectedEvaluator}
                      onChange={(e) => setSelectedEvaluator(e.target.value)}
                      className="border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">اختر مصححاً...</option>
                      {mockWorkloadData.map(evaluator => (
                        <option key={evaluator.evaluator.id} value={evaluator.evaluator.id}>
                          {evaluator.evaluator.name}
                        </option>
                      ))}
                    </select>
                  )}

                  {bulkAction === 'priority' && (
                    <input
                      type="number"
                      min="0"
                      max="10"
                      placeholder="الأولوية الجديدة"
                      value={newPriority}
                      onChange={(e) => setNewPriority(parseInt(e.target.value) || 0)}
                      className="w-32 border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    />
                  )}

                  <button
                    onClick={handleBulkAction}
                    disabled={
                      !bulkAction ||
                      (bulkAction === 'assign' && !selectedEvaluator) ||
                      (bulkAction === 'priority' && !newPriority)
                    }
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    تطبيق
                  </button>

                  <button
                    onClick={() => setSelectedSubmissions([])}
                    className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    إلغاء التحديد
                  </button>
                </div>
              )}
            </div>

            {/* Submissions Table */}
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <input
                          type="checkbox"
                          checked={selectedSubmissions.length === filteredSubmissions.length}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedSubmissions(filteredSubmissions.map(s => s.id));
                            } else {
                              setSelectedSubmissions([]);
                            }
                          }}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        الطالب
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        الامتحان
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        الحالة
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        الأولوية
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        المصحح
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        تاريخ الإرسال
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        الإجراءات
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredSubmissions.map((submission) => (
                      <tr key={submission.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={selectedSubmissions.includes(submission.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedSubmissions([...selectedSubmissions, submission.id]);
                              } else {
                                setSelectedSubmissions(selectedSubmissions.filter(id => id !== submission.id));
                              }
                            }}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                              <span className="text-sm font-medium text-gray-700">
                                {submission.user.name.charAt(0)}
                              </span>
                            </div>
                            <div className="mr-4">
                              <div className="text-sm font-medium text-gray-900">
                                {submission.user.name}
                              </div>
                              <div className="text-sm text-gray-500">
                                {submission.user.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm font-medium text-gray-900">
                            {submission.examination.title}
                          </div>
                          <div className="text-sm text-gray-500">
                            {submission.examination.course.title}
                          </div>
                          <div className="text-xs text-gray-400">
                            المحاولة {submission.attemptNumber} • {submission.answersCount} سؤال
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(submission.status)}`}>
                            {getStatusLabel(submission.status)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <Star className={`h-4 w-4 ml-1 ${submission.evaluationPriority >= 4 ? 'text-red-500 fill-current' : 'text-gray-300'}`} />
                            <span className={`text-sm font-medium px-2 py-1 rounded ${getPriorityColor(submission.evaluationPriority)}`}>
                              {getPriorityLabel(submission.evaluationPriority)}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {submission.evaluator ? (
                            <div className="text-sm">
                              <div className="font-medium text-gray-900">
                                {submission.evaluator.name}
                              </div>
                              <div className="text-gray-500">
                                {submission.evaluator.email}
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-400 text-sm">غير مُعيَّن</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatDate(submission.submittedAt)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center gap-2">
                            {submission.status === 'SUBMITTED' && (
                              <button
                                onClick={() => handleStartEvaluation(submission.id)}
                                className="text-blue-600 hover:text-blue-900 p-1"
                                title="بدء التصحيح"
                              >
                                <Play className="h-4 w-4" />
                              </button>
                            )}
                            
                            <button
                              className="text-green-600 hover:text-green-900 p-1"
                              title="عرض الامتحان"
                            >
                              <Eye className="h-4 w-4" />
                            </button>

                            <div className="relative inline-block text-right">
                              <select
                                onChange={(e) => handleUpdatePriority(submission.id, parseInt(e.target.value))}
                                value={submission.evaluationPriority}
                                className="appearance-none bg-transparent border-none text-xs p-1 focus:ring-0"
                                title="تغيير الأولوية"
                              >
                                <option value={0}>منخفضة جداً</option>
                                <option value={1}>منخفضة</option>
                                <option value={2}>متوسطة</option>
                                <option value={3}>متوسطة عالية</option>
                                <option value={4}>عالية</option>
                                <option value={5}>عالية جداً</option>
                              </select>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              {filteredSubmissions.length === 0 && (
                <div className="text-center py-12">
                  <Clock className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">لا توجد عمليات إرسال</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    لا توجد امتحانات تطابق معايير البحث المحددة.
                  </p>
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'workload' && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-6">توزيع أعباء العمل</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {workloadData.map((evaluatorData) => (
                <div key={evaluatorData.evaluator.id} className="border border-gray-200 rounded-lg p-6">
                  <div className="flex items-center mb-4">
                    <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                      <span className="text-lg font-medium text-blue-700">
                        {evaluatorData.evaluator.name.charAt(0)}
                      </span>
                    </div>
                    <div className="mr-4">
                      <h4 className="text-lg font-medium text-gray-900">
                        {evaluatorData.evaluator.name}
                      </h4>
                      <p className="text-sm text-gray-500">
                        {evaluatorData.evaluator.email}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">العمل النشط:</span>
                      <span className="text-sm font-medium text-orange-600">
                        {evaluatorData.activeEvaluations} امتحان
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">مكتمل اليوم:</span>
                      <span className="text-sm font-medium text-green-600">
                        {evaluatorData.completedToday} امتحان
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">إجمالي مكتمل:</span>
                      <span className="text-sm font-medium text-blue-600">
                        {evaluatorData.totalCompleted} امتحان
                      </span>
                    </div>

                    <div className="pt-4 border-t border-gray-200">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">حالة العبء:</span>
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          evaluatorData.activeEvaluations >= 5 
                            ? 'bg-red-100 text-red-800' 
                            : evaluatorData.activeEvaluations >= 3
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {evaluatorData.activeEvaluations >= 5 ? 'مثقل' : 
                           evaluatorData.activeEvaluations >= 3 ? 'متوسط' : 'متاح'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-6">
            {/* Quick Analytics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">متوسط وقت التصحيح</p>
                    <p className="text-2xl font-bold text-gray-900">{formatTime(queueStats.averageEvaluationTime)}</p>
                  </div>
                  <Clock className="h-8 w-8 text-blue-600" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">معدل النجاح</p>
                    <p className="text-2xl font-bold text-gray-900">73%</p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">اتساق التصحيح</p>
                    <p className="text-2xl font-bold text-gray-900">87%</p>
                  </div>
                  <BarChart3 className="h-8 w-8 text-purple-600" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">المتوسط العام</p>
                    <p className="text-2xl font-bold text-gray-900">78.5</p>
                  </div>
                  <Star className="h-8 w-8 text-yellow-600" />
                </div>
              </div>
            </div>

            {/* Charts Placeholder */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">تحليلات التصحيح التفصيلية</h3>
              <div className="h-64 bg-gray-100 rounded-lg flex items-center justify-center">
                <div className="text-center">
                  <BarChart3 className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-gray-500">سيتم إضافة الرسوم البيانية قريباً</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default EvaluationQueuePage;