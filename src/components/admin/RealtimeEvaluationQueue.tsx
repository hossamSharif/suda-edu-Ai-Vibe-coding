'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { 
  Clock, 
  User, 
  BookOpen, 
  AlertCircle, 
  CheckCircle, 
  ArrowRight,
  RefreshCw,
  Users,
  Timer
} from 'lucide-react';
import { useEvaluationQueue } from '@/hooks/useRealtimeUpdates';
import { RealtimeStatus } from '@/components/common/RealtimeStatus';

interface EvaluationQueueItem {
  submissionId: string;
  status: 'SUBMITTED' | 'UNDER_EVALUATION';
  userId: string;
  examinationId: string;
  evaluatedBy?: string;
  evaluationPriority: number;
  updatedAt: string;
  // Additional data from API
  user?: {
    name: string;
    email: string;
  };
  examination?: {
    title: string;
    course?: {
      title: string;
    };
  };
  submittedAt?: string;
  timeInQueue?: number; // in minutes
}

interface RealtimeEvaluationQueueProps {
  onAssignEvaluation?: (submissionId: string) => void;
  onStartEvaluation?: (submissionId: string) => void;
  currentEvaluatorId?: string;
  className?: string;
}

export function RealtimeEvaluationQueue({
  onAssignEvaluation,
  onStartEvaluation,
  currentEvaluatorId,
  className = ''
}: RealtimeEvaluationQueueProps) {
  const t = useTranslations('admin');
  
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [filterStatus, setFilterStatus] = useState<'all' | 'submitted' | 'under_evaluation'>('all');
  const [sortBy, setSortBy] = useState<'priority' | 'time' | 'course'>('priority');

  // Real-time evaluation queue
  const { queueData, newSubmissionCount, resetNewSubmissionCount } = useEvaluationQueue();
  
  // Mock connection status for now
  const isConnected = true;
  const error = null;

  // Mock data enhancement - in real app this would come from API
  const [enhancedQueue, setEnhancedQueue] = useState<EvaluationQueueItem[]>([]);

  useEffect(() => {
    // Mock queue items for display - in real app this would come from queueData
    const mockQueue: EvaluationQueueItem[] = [
      {
        submissionId: '1',
        status: 'SUBMITTED',
        userId: 'user1',
        examinationId: 'exam1',
        evaluationPriority: 5,
        updatedAt: new Date().toISOString(),
        user: { name: 'أحمد محمد', email: 'ahmed@example.com' },
        examination: { title: 'امتحان نهائي - الوحدة الأولى', course: { title: 'البرمجة بـ JavaScript' }},
        submittedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        timeInQueue: 120
      },
      {
        submissionId: '2',
        status: 'UNDER_EVALUATION',
        userId: 'user2',
        examinationId: 'exam2',
        evaluationPriority: 3,
        evaluatedBy: 'evaluator1',
        updatedAt: new Date().toISOString(),
        user: { name: 'فاطمة أحمد', email: 'fatima@example.com' },
        examination: { title: 'امتحان منتصف الفصل', course: { title: 'تصميم واجهات المستخدم' }},
        submittedAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
        timeInQueue: 60
      }
    ];
    
    setEnhancedQueue(mockQueue);
  }, [queueData]);

  // Filter and sort queue
  const filteredQueue = enhancedQueue
    .filter(item => {
      if (filterStatus === 'all') return true;
      if (filterStatus === 'submitted') return item.status === 'SUBMITTED';
      if (filterStatus === 'under_evaluation') return item.status === 'UNDER_EVALUATION';
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'priority':
          return b.evaluationPriority - a.evaluationPriority;
        case 'time':
          return (a.timeInQueue || 0) - (b.timeInQueue || 0);
        case 'course':
          return (a.examination?.course?.title || '').localeCompare(
            b.examination?.course?.title || '', 'ar'
          );
        default:
          return 0;
      }
    });

  const handleAssignToSelf = (submissionId: string) => {
    if (onAssignEvaluation) {
      onAssignEvaluation(submissionId);
    }
  };

  const handleStartEvaluation = (submissionId: string) => {
    if (onStartEvaluation) {
      onStartEvaluation(submissionId);
    }
  };

  const handleBulkAssign = () => {
    selectedItems.forEach(submissionId => {
      handleAssignToSelf(submissionId);
    });
    setSelectedItems([]);
  };

  const getTimeInQueueColor = (minutes: number) => {
    if (minutes < 60) return 'text-green-600';
    if (minutes < 360) return 'text-yellow-600'; // 6 hours
    return 'text-red-600';
  };

  const getPriorityColor = (priority: number) => {
    if (priority >= 5) return 'text-red-600 bg-red-50';
    if (priority >= 3) return 'text-yellow-600 bg-yellow-50';
    return 'text-green-600 bg-green-50';
  };

  return (
    <div className={`bg-white rounded-lg shadow-sm ${className}`} dir="rtl">
      {/* Header with real-time status */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">طابور التقييم المباشر</h2>
            <p className="text-gray-600 mt-1">مراقبة وإدارة طلبات التقييم في الوقت الفعلي</p>
          </div>
          
          <RealtimeStatus />
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-blue-600">إجمالي الطلبات</p>
                <p className="text-2xl font-bold text-blue-700">{queueData?.queueLength || enhancedQueue.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-yellow-50 p-4 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Clock className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-yellow-600">في انتظار التقييم</p>
                <p className="text-2xl font-bold text-yellow-700">{queueData?.pendingSubmissions || enhancedQueue.filter(item => item.status === 'SUBMITTED').length}</p>
              </div>
            </div>
          </div>

          <div className="bg-orange-50 p-4 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <RefreshCw className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-orange-600">قيد التقييم</p>
                <p className="text-2xl font-bold text-orange-700">{queueData?.inProgressSubmissions || enhancedQueue.filter(item => item.status === 'UNDER_EVALUATION').length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters and controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="px-3 py-1 border border-gray-300 rounded-md text-sm"
            >
              <option value="all">جميع الحالات</option>
              <option value="submitted">في الانتظار</option>
              <option value="under_evaluation">قيد التقييم</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-1 border border-gray-300 rounded-md text-sm"
            >
              <option value="priority">ترتيب حسب الأولوية</option>
              <option value="time">ترتيب حسب الوقت</option>
              <option value="course">ترتيب حسب الدورة</option>
            </select>
          </div>

          {selectedItems.length > 0 && (
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-600">
                تم اختيار {selectedItems.length} عنصر
              </span>
              <button
                onClick={handleBulkAssign}
                className="px-4 py-1 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700"
              >
                تعيين للتقييم
              </button>
              <button
                onClick={() => setSelectedItems([])}
                className="px-4 py-1 border border-gray-300 text-gray-700 text-sm rounded-md hover:bg-gray-50"
              >
                إلغاء التحديد
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Connection error */}
      {error && (
        <div className="p-4 bg-red-50 border-b border-red-200">
          <div className="flex items-center gap-2 text-red-700">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">خطأ في الاتصال: {error}</span>
          </div>
        </div>
      )}

      {/* Queue list */}
      <div className="divide-y divide-gray-200">
        {filteredQueue.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد طلبات تقييم</h3>
            <p className="text-gray-600">لا توجد طلبات تقييم تحتاج إلى مراجعة حالياً</p>
          </div>
        ) : (
          filteredQueue.map((item) => (
            <div key={item.submissionId} className="p-4 hover:bg-gray-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {/* Selection checkbox */}
                  <input
                    type="checkbox"
                    checked={selectedItems.includes(item.submissionId)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedItems([...selectedItems, item.submissionId]);
                      } else {
                        setSelectedItems(selectedItems.filter(id => id !== item.submissionId));
                      }
                    }}
                    className="rounded border-gray-300"
                  />

                  {/* Priority indicator */}
                  <div className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(item.evaluationPriority)}`}>
                    أولوية {item.evaluationPriority}
                  </div>

                  {/* Content */}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <User className="h-4 w-4 text-gray-400" />
                      <span className="font-medium text-gray-900">{item.user?.name}</span>
                      <span className="text-gray-500 text-sm">({item.user?.email})</span>
                    </div>

                    <div className="flex items-center gap-2 mb-2">
                      <BookOpen className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-700">{item.examination?.title}</span>
                      <span className="text-gray-500 text-sm">- {item.examination?.course?.title}</span>
                    </div>

                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <div className="flex items-center gap-1">
                        <Timer className="h-3 w-3" />
                        <span className={getTimeInQueueColor(item.timeInQueue || 0)}>
                          في الطابور منذ {item.timeInQueue} دقيقة
                        </span>
                      </div>
                      
                      <span>تم التسليم: {new Date(item.submittedAt || '').toLocaleDateString('ar-SA')}</span>
                      
                      {item.status === 'UNDER_EVALUATION' && item.evaluatedBy && (
                        <span className="text-orange-600">
                          قيد التقييم بواسطة: {item.evaluatedBy}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  {item.status === 'SUBMITTED' && (
                    <button
                      onClick={() => handleAssignToSelf(item.submissionId)}
                      className="px-3 py-1 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 flex items-center gap-1"
                    >
                      <User className="h-3 w-3" />
                      تعيين لي
                    </button>
                  )}

                  {item.status === 'UNDER_EVALUATION' && item.evaluatedBy === currentEvaluatorId && (
                    <button
                      onClick={() => handleStartEvaluation(item.submissionId)}
                      className="px-3 py-1 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 flex items-center gap-1"
                    >
                      <ArrowRight className="h-3 w-3" />
                      متابعة التقييم
                    </button>
                  )}

                  <button
                    onClick={() => window.open(`/admin/evaluations/${item.submissionId}`, '_blank')}
                    className="px-3 py-1 border border-gray-300 text-gray-700 text-sm rounded-md hover:bg-gray-50"
                  >
                    عرض التفاصيل
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer with connection status */}
      <div className="p-4 bg-gray-50 border-t border-gray-200">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            {isConnected ? (
              <>
                <CheckCircle className="h-4 w-4 text-green-600" />
                <span className="text-green-700">متصل بالطابور المباشر</span>
              </>
            ) : (
              <>
                <AlertCircle className="h-4 w-4 text-red-600" />
                <span className="text-red-700">غير متصل - قد تكون البيانات قديمة</span>
              </>
            )}
          </div>
          
          <div className="text-gray-600">
            آخر تحديث: {new Date().toLocaleTimeString('ar-SA')}
          </div>
        </div>
      </div>
    </div>
  );
}