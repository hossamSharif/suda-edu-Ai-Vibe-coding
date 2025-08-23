'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertTriangle, 
  Eye, 
  Download, 
  Filter,
  Search,
  RefreshCw,
  FileText,
  CreditCard,
  Banknote,
  Smartphone
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { toast } from 'react-hot-toast';
import { PaymentProofViewer } from '@/components/admin/PaymentProofViewer';

interface Subscription {
  id: string;
  user_id: string;
  course_id: string;
  subscription_type: string;
  payment_method: string;
  payment_status: string;
  payment_proof?: string;
  amount?: number;
  currency?: string;
  status: string;
  admin_notes?: string;
  created_at: string;
  updated_at: string;
  user_profiles?: {
    name: string;
    email: string;
  };
  courses?: {
    title: string;
    title_translations: any;
    organizations?: {
      name: string;
      name_translations: any;
    };
  };
}

type FilterStatus = 'ALL' | 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
type FilterPaymentMethod = 'ALL' | 'STRIPE' | 'BANK_TRANSFER' | 'CASH';

export function SubscriptionApprovalInterface() {
  const t = useTranslations('admin');
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('UNDER_REVIEW');
  const [filterPaymentMethod, setFilterPaymentMethod] = useState<FilterPaymentMethod>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubscription, setSelectedSubscription] = useState<Subscription | null>(null);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [approvalData, setApprovalData] = useState({ approved: true, notes: '' });
  const [showPaymentProofViewer, setShowPaymentProofViewer] = useState(false);
  const [selectedPaymentProof, setSelectedPaymentProof] = useState<{url: string, fileName?: string, subscription: Subscription} | null>(null);
  const [selectedSubscriptions, setSelectedSubscriptions] = useState<Set<string>>(new Set());
  const [showBulkApprovalModal, setShowBulkApprovalModal] = useState(false);
  const [bulkApprovalData, setBulkApprovalData] = useState({ approved: true, notes: '' });

  const { data: subscriptionsData, isLoading, refetch } = api.subscription.getPendingSubscriptions.useQuery({
    limit: 50,
    offset: 0,
  });

  const approveSubscriptionMutation = api.subscription.approveSubscription.useMutation({
    onSuccess: () => {
      toast.success(t('subscriptionStatusUpdated'));
      refetch();
      setShowApprovalModal(false);
      setSelectedSubscription(null);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  useEffect(() => {
    if (subscriptionsData) {
      setSubscriptions(subscriptionsData.subscriptions || []);
    }
    setLoading(isLoading);
  }, [subscriptionsData, isLoading]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const filteredSubscriptions = subscriptions.filter(sub => {
    // Status filter
    if (filterStatus !== 'ALL' && sub.status !== filterStatus) {
      return false;
    }

    // Payment method filter
    if (filterPaymentMethod !== 'ALL' && sub.payment_method !== filterPaymentMethod) {
      return false;
    }

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const userName = sub.user_profiles?.name?.toLowerCase() || '';
      const userEmail = sub.user_profiles?.email?.toLowerCase() || '';
      const courseTitle = sub.courses?.title?.toLowerCase() || '';
      
      if (!userName.includes(query) && !userEmail.includes(query) && !courseTitle.includes(query)) {
        return false;
      }
    }

    return true;
  });

  const handleApproveSubscription = async () => {
    if (!selectedSubscription) return;

    await approveSubscriptionMutation.mutateAsync({
      id: selectedSubscription.id,
      approved: approvalData.approved,
      adminNotes: approvalData.notes,
    });
  };

  const openApprovalModal = (subscription: Subscription, approved: boolean) => {
    setSelectedSubscription(subscription);
    setApprovalData({ approved, notes: '' });
    setShowApprovalModal(true);
  };

  const openPaymentProofViewer = (subscription: Subscription) => {
    if (subscription.payment_proof) {
      setSelectedPaymentProof({
        url: subscription.payment_proof,
        fileName: `payment-proof-${subscription.id}`,
        subscription
      });
      setShowPaymentProofViewer(true);
    }
  };

  const closePaymentProofViewer = () => {
    setShowPaymentProofViewer(false);
    setSelectedPaymentProof(null);
  };

  const toggleSubscriptionSelection = (subscriptionId: string) => {
    const newSelected = new Set(selectedSubscriptions);
    if (newSelected.has(subscriptionId)) {
      newSelected.delete(subscriptionId);
    } else {
      newSelected.add(subscriptionId);
    }
    setSelectedSubscriptions(newSelected);
  };

  const selectAllVisible = () => {
    const visibleIds = filteredSubscriptions
      .filter(s => s.status === 'PENDING' || s.status === 'UNDER_REVIEW')
      .map(s => s.id);
    setSelectedSubscriptions(new Set(visibleIds));
  };

  const clearSelection = () => {
    setSelectedSubscriptions(new Set());
  };

  const openBulkApprovalModal = (approved: boolean) => {
    setBulkApprovalData({ approved, notes: '' });
    setShowBulkApprovalModal(true);
  };

  const handleBulkApproval = async () => {
    const promises = Array.from(selectedSubscriptions).map(id =>
      approveSubscriptionMutation.mutateAsync({
        id,
        approved: bulkApprovalData.approved,
        adminNotes: bulkApprovalData.notes,
      })
    );

    try {
      await Promise.all(promises);
      toast.success(`تم ${bulkApprovalData.approved ? 'اعتماد' : 'رفض'} ${selectedSubscriptions.size} اشتراك بنجاح`);
      setShowBulkApprovalModal(false);
      setSelectedSubscriptions(new Set());
      refetch();
    } catch (error) {
      toast.error('فشل في معالجة العمليات المتعددة');
    }
  };

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case 'STRIPE':
        return <CreditCard className="w-4 h-4" />;
      case 'BANK_TRANSFER':
        return <Banknote className="w-4 h-4" />;
      case 'CASH':
        return <Smartphone className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      'PENDING': { 
        bg: 'bg-yellow-100', 
        text: 'text-yellow-800', 
        icon: Clock,
        label: 'في الانتظار'
      },
      'UNDER_REVIEW': { 
        bg: 'bg-blue-100', 
        text: 'text-blue-800', 
        icon: Eye,
        label: 'تحت المراجعة'
      },
      'APPROVED': { 
        bg: 'bg-green-100', 
        text: 'text-green-800', 
        icon: CheckCircle,
        label: 'معتمد'
      },
      'REJECTED': { 
        bg: 'bg-red-100', 
        text: 'text-red-800', 
        icon: XCircle,
        label: 'مرفوض'
      },
      'ACTIVE': { 
        bg: 'bg-green-100', 
        text: 'text-green-800', 
        icon: CheckCircle,
        label: 'نشط'
      },
    };

    const config = statusConfig[status] || statusConfig['PENDING'];
    const Icon = config.icon;

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </span>
    );
  };

  const formatAmount = (amount?: number, currency?: string) => {
    if (!amount) return 'مجاني';
    return new Intl.NumberFormat('ar-SA', {
      style: 'currency',
      currency: currency || 'SAR',
    }).format(amount);
  };

  if (loading) {
    return <SubscriptionSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">في الانتظار</p>
              <p className="text-2xl font-bold text-yellow-600">
                {subscriptions.filter(s => s.status === 'PENDING').length}
              </p>
            </div>
            <Clock className="w-8 h-8 text-yellow-600" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">تحت المراجعة</p>
              <p className="text-2xl font-bold text-blue-600">
                {subscriptions.filter(s => s.status === 'UNDER_REVIEW').length}
              </p>
            </div>
            <Eye className="w-8 h-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">معتمد</p>
              <p className="text-2xl font-bold text-green-600">
                {subscriptions.filter(s => s.status === 'APPROVED' || s.status === 'ACTIVE').length}
              </p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">مرفوض</p>
              <p className="text-2xl font-bold text-red-600">
                {subscriptions.filter(s => s.status === 'REJECTED').length}
              </p>
            </div>
            <XCircle className="w-8 h-8 text-red-600" />
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white p-4 rounded-lg shadow-sm border">
        <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
          <div className="flex flex-wrap gap-4">
            {/* Status Filter */}
            <div className="flex items-center space-x-2 space-x-reverse">
              <Filter className="w-4 h-4 text-gray-500" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as FilterStatus)}
                className="border border-gray-300 rounded-md px-3 py-1 text-sm"
              >
                <option value="ALL">جميع الحالات</option>
                <option value="PENDING">في الانتظار</option>
                <option value="UNDER_REVIEW">تحت المراجعة</option>
                <option value="APPROVED">معتمد</option>
                <option value="REJECTED">مرفوض</option>
              </select>
            </div>

            {/* Payment Method Filter */}
            <div className="flex items-center space-x-2 space-x-reverse">
              <CreditCard className="w-4 h-4 text-gray-500" />
              <select
                value={filterPaymentMethod}
                onChange={(e) => setFilterPaymentMethod(e.target.value as FilterPaymentMethod)}
                className="border border-gray-300 rounded-md px-3 py-1 text-sm"
              >
                <option value="ALL">جميع طرق الدفع</option>
                <option value="STRIPE">بطاقة ائتمان</option>
                <option value="BANK_TRANSFER">تحويل بنكي</option>
                <option value="CASH">دفع نقدي</option>
              </select>
            </div>
          </div>

          <div className="flex items-center space-x-4 space-x-reverse">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="البحث في الاشتراكات..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-md text-sm w-64"
              />
            </div>

            {/* Bulk Operations */}
            {selectedSubscriptions.size > 0 && (
              <div className="flex items-center space-x-2 space-x-reverse border-l border-gray-200 pl-4">
                <span className="text-sm text-gray-600">
                  {selectedSubscriptions.size} محدد
                </span>
                <Button
                  onClick={() => openBulkApprovalModal(true)}
                  size="sm"
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  <CheckCircle className="w-4 h-4 mr-1" />
                  اعتماد الكل
                </Button>
                <Button
                  onClick={() => openBulkApprovalModal(false)}
                  size="sm"
                  variant="outline"
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <XCircle className="w-4 h-4 mr-1" />
                  رفض الكل
                </Button>
                <Button
                  onClick={clearSelection}
                  size="sm"
                  variant="outline"
                >
                  إلغاء التحديد
                </Button>
              </div>
            )}

            {/* Refresh Button */}
            <Button
              onClick={handleRefresh}
              disabled={refreshing}
              variant="outline"
              size="sm"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              تحديث
            </Button>
          </div>
        </div>
      </div>

      {/* Subscriptions List */}
      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        {/* Select All Header */}
        {filteredSubscriptions.filter(s => s.status === 'PENDING' || s.status === 'UNDER_REVIEW').length > 0 && (
          <div className="bg-gray-50 px-6 py-3 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={selectedSubscriptions.size > 0 && 
                    filteredSubscriptions
                      .filter(s => s.status === 'PENDING' || s.status === 'UNDER_REVIEW')
                      .every(s => selectedSubscriptions.has(s.id))
                  }
                  onChange={(e) => {
                    if (e.target.checked) {
                      selectAllVisible();
                    } else {
                      clearSelection();
                    }
                  }}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <span className="mr-3 text-sm text-gray-700">
                  تحديد جميع الاشتراكات القابلة للمعالجة ({filteredSubscriptions.filter(s => s.status === 'PENDING' || s.status === 'UNDER_REVIEW').length})
                </span>
              </label>
              {selectedSubscriptions.size > 0 && (
                <span className="text-sm text-blue-600">
                  {selectedSubscriptions.size} من {filteredSubscriptions.filter(s => s.status === 'PENDING' || s.status === 'UNDER_REVIEW').length} محدد
                </span>
              )}
            </div>
          </div>
        )}

        {filteredSubscriptions.length === 0 ? (
          <div className="text-center py-12">
            <AlertTriangle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              لا توجد اشتراكات
            </h3>
            <p className="text-gray-500">
              لا توجد اشتراكات تطابق المعايير المحددة
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredSubscriptions.map((subscription) => (
              <SubscriptionRow
                key={subscription.id}
                subscription={subscription}
                onApprove={() => openApprovalModal(subscription, true)}
                onReject={() => openApprovalModal(subscription, false)}
                onViewPaymentProof={() => openPaymentProofViewer(subscription)}
                onToggleSelection={() => toggleSubscriptionSelection(subscription.id)}
                isSelected={selectedSubscriptions.has(subscription.id)}
                isSelectable={subscription.status === 'PENDING' || subscription.status === 'UNDER_REVIEW'}
                getStatusBadge={getStatusBadge}
                getPaymentMethodIcon={getPaymentMethodIcon}
                formatAmount={formatAmount}
              />
            ))}
          </div>
        )}
      </div>

      {/* Approval Modal */}
      {showApprovalModal && selectedSubscription && (
        <ApprovalModal
          subscription={selectedSubscription}
          approved={approvalData.approved}
          notes={approvalData.notes}
          onNotesChange={(notes) => setApprovalData(prev => ({ ...prev, notes }))}
          onConfirm={handleApproveSubscription}
          onCancel={() => setShowApprovalModal(false)}
          loading={approveSubscriptionMutation.isLoading}
        />
      )}

      {/* Payment Proof Viewer */}
      {showPaymentProofViewer && selectedPaymentProof && (
        <PaymentProofViewer
          fileUrl={selectedPaymentProof.url}
          fileName={selectedPaymentProof.fileName}
          subscription={selectedPaymentProof.subscription}
          onClose={closePaymentProofViewer}
        />
      )}

      {/* Bulk Approval Modal */}
      {showBulkApprovalModal && (
        <BulkApprovalModal
          subscriptionCount={selectedSubscriptions.size}
          approved={bulkApprovalData.approved}
          notes={bulkApprovalData.notes}
          onNotesChange={(notes) => setBulkApprovalData(prev => ({ ...prev, notes }))}
          onConfirm={handleBulkApproval}
          onCancel={() => setShowBulkApprovalModal(false)}
          loading={approveSubscriptionMutation.isLoading}
        />
      )}
    </div>
  );
}

// Extract SubscriptionRow component for better organization
function SubscriptionRow({ 
  subscription, 
  onApprove, 
  onReject, 
  onViewPaymentProof,
  onToggleSelection,
  isSelected,
  isSelectable,
  getStatusBadge, 
  getPaymentMethodIcon, 
  formatAmount 
}: {
  subscription: Subscription;
  onApprove: () => void;
  onReject: () => void;
  onViewPaymentProof: () => void;
  onToggleSelection: () => void;
  isSelected: boolean;
  isSelectable: boolean;
  getStatusBadge: (status: string) => React.ReactNode;
  getPaymentMethodIcon: (method: string) => React.ReactNode;
  formatAmount: (amount?: number, currency?: string) => string;
}) {
  return (
    <div className={`p-6 hover:bg-gray-50 transition-colors ${isSelected ? 'bg-blue-50 border-l-4 border-blue-500' : ''}`}>
      <div className="flex items-center justify-between">
        {/* Selection Checkbox */}
        {isSelectable && (
          <div className="flex-shrink-0 mr-4">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={onToggleSelection}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
          </div>
        )}
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-3 space-x-reverse">
            <div className="flex-shrink-0">
              {getPaymentMethodIcon(subscription.payment_method)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {subscription.user_profiles?.name || 'مستخدم غير معروف'}
              </p>
              <p className="text-sm text-gray-500 truncate">
                {subscription.user_profiles?.email}
              </p>
            </div>
          </div>
          
          <div className="mt-2">
            <p className="text-sm font-medium text-gray-900">
              {subscription.courses?.title || 'دورة غير معروفة'}
            </p>
            <div className="flex items-center space-x-4 space-x-reverse mt-1">
              <span className="text-sm text-gray-500">
                {formatAmount(subscription.amount, subscription.currency)}
              </span>
              <span className="text-sm text-gray-500">
                {new Date(subscription.created_at).toLocaleDateString('ar-SA')}
              </span>
              {getStatusBadge(subscription.status)}
            </div>
          </div>

          {subscription.admin_notes && (
            <div className="mt-2 p-2 bg-gray-100 rounded text-sm text-gray-700">
              <strong>ملاحظات الإدارة:</strong> {subscription.admin_notes}
            </div>
          )}
        </div>

        <div className="flex items-center space-x-2 space-x-reverse ml-4">
          {subscription.payment_proof && (
            <Button
              size="sm"
              variant="outline"
              onClick={onViewPaymentProof}
            >
              <Eye className="w-4 h-4 mr-1" />
              عرض الإثبات
            </Button>
          )}

          {(subscription.status === 'PENDING' || subscription.status === 'UNDER_REVIEW') && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={onReject}
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <XCircle className="w-4 h-4 mr-1" />
                رفض
              </Button>
              <Button
                size="sm"
                onClick={onApprove}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                <CheckCircle className="w-4 h-4 mr-1" />
                اعتماد
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// Extract ApprovalModal component
function ApprovalModal({
  subscription,
  approved,
  notes,
  onNotesChange,
  onConfirm,
  onCancel,
  loading
}: {
  subscription: Subscription;
  approved: boolean;
  notes: string;
  onNotesChange: (notes: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          {approved ? 'اعتماد الاشتراك' : 'رفض الاشتراك'}
        </h3>
        
        <div className="space-y-4">
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">الطالب</p>
            <p className="font-medium">{subscription.user_profiles?.name}</p>
          </div>

          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">الدورة</p>
            <p className="font-medium">{subscription.courses?.title}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              ملاحظات الإدارة
            </label>
            <textarea
              value={notes}
              onChange={(e) => onNotesChange(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
              placeholder={approved ? 'ملاحظات الاعتماد (اختياري)' : 'سبب الرفض...'}
            />
          </div>
        </div>

        <div className="flex space-x-3 space-x-reverse mt-6">
          <Button onClick={onCancel} variant="outline" disabled={loading}>
            إلغاء
          </Button>
          <Button 
            onClick={onConfirm} 
            disabled={loading}
            className={approved ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}
          >
            {loading ? 'جارٍ المعالجة...' : (approved ? 'اعتماد' : 'رفض')}
          </Button>
        </div>
      </div>
    </div>
  );
}

// Extract BulkApprovalModal component
function BulkApprovalModal({
  subscriptionCount,
  approved,
  notes,
  onNotesChange,
  onConfirm,
  onCancel,
  loading
}: {
  subscriptionCount: number;
  approved: boolean;
  notes: string;
  onNotesChange: (notes: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          {approved ? 'اعتماد عدة اشتراكات' : 'رفض عدة اشتراكات'}
        </h3>
        
        <div className="space-y-4">
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">عدد الاشتراكات المحددة</p>
            <p className="font-medium text-2xl text-gray-900">{subscriptionCount}</p>
          </div>

          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-sm text-yellow-800">
              ⚠️ ستتم معالجة جميع الاشتراكات المحددة ({subscriptionCount}) بنفس القرار والملاحظات
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              ملاحظات مشتركة لجميع الاشتراكات
            </label>
            <textarea
              value={notes}
              onChange={(e) => onNotesChange(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
              placeholder={approved ? 'ملاحظات الاعتماد الجماعي (اختياري)' : 'سبب الرفض الجماعي...'}
            />
          </div>
        </div>

        <div className="flex space-x-3 space-x-reverse mt-6">
          <Button onClick={onCancel} variant="outline" disabled={loading}>
            إلغاء
          </Button>
          <Button 
            onClick={onConfirm} 
            disabled={loading}
            className={approved ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}
          >
            {loading ? 'جارٍ المعالجة...' : 
              (approved ? `اعتماد ${subscriptionCount} اشتراك` : `رفض ${subscriptionCount} اشتراك`)
            }
          </Button>
        </div>
      </div>
    </div>
  );
}

function SubscriptionSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="bg-white p-6 rounded-lg shadow-sm border animate-pulse">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-4 bg-gray-200 rounded w-48"></div>
              <div className="h-3 bg-gray-200 rounded w-32"></div>
            </div>
            <div className="flex space-x-2 space-x-reverse">
              <div className="h-8 bg-gray-200 rounded w-20"></div>
              <div className="h-8 bg-gray-200 rounded w-20"></div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}