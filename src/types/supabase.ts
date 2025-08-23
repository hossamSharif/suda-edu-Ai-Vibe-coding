// This file will be auto-generated from the Supabase database schema
// For now, we'll use a basic structure that will be updated after tables are created

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          name: string;
          avatar?: string;
          bio?: string;
          role: 'USER' | 'ADMIN' | 'ORGANIZATION_ADMIN';
          language: 'ar' | 'en' | 'es' | 'fr';
          is_rtl: boolean;
          is_verified: boolean;
          notifications_enabled: boolean;
          email_notifications: boolean;
          learning_preferences?: any;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          name: string;
          avatar?: string;
          bio?: string;
          role?: 'USER' | 'ADMIN' | 'ORGANIZATION_ADMIN';
          language?: 'ar' | 'en' | 'es' | 'fr';
          is_rtl?: boolean;
          is_verified?: boolean;
          notifications_enabled?: boolean;
          email_notifications?: boolean;
          learning_preferences?: any;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          name?: string;
          avatar?: string;
          bio?: string;
          role?: 'USER' | 'ADMIN' | 'ORGANIZATION_ADMIN';
          language?: 'ar' | 'en' | 'es' | 'fr';
          is_rtl?: boolean;
          is_verified?: boolean;
          notifications_enabled?: boolean;
          email_notifications?: boolean;
          learning_preferences?: any;
          created_at?: string;
          updated_at?: string;
        };
      };
      // Add more tables as they are created
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      user_role: 'USER' | 'ADMIN' | 'ORGANIZATION_ADMIN';
      language_code: 'ar' | 'en' | 'es' | 'fr';
      subscription_type: 'FREE' | 'PAID' | 'OFFLINE_PAYMENT';
      subscription_status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'ACTIVE' | 'EXPIRED';
      payment_method: 'STRIPE' | 'BANK_TRANSFER' | 'CASH' | 'FREE';
      payment_status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
      question_type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'ESSAY' | 'SHORT_ANSWER';
      submission_status: 'IN_PROGRESS' | 'SUBMITTED' | 'UNDER_EVALUATION' | 'EVALUATION_COMPLETE';
      review_status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'FLAGGED';
      course_level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}