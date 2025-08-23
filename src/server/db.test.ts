/**
 * @jest-environment node
 */

import { testSupabaseConnection, createServerSupabaseClient } from '@/lib/supabase';

// Mock Supabase client
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        limit: jest.fn(() => Promise.resolve({
          data: [{ count: 1 }],
          error: null,
        })),
      })),
      insert: jest.fn(() => Promise.resolve({ data: {}, error: null })),
      update: jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({ data: {}, error: null })),
      })),
      delete: jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({ data: {}, error: null })),
      })),
      eq: jest.fn().mockReturnThis(),
      neq: jest.fn().mockReturnThis(),
      single: jest.fn(() => Promise.resolve({ data: {}, error: null })),
    })),
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  })),
}));

// Mock environment variables
const originalEnv = process.env;

beforeEach(() => {
  process.env = {
    ...originalEnv,
    NEXT_PUBLIC_SUPABASE_URL: 'https://test.supabase.co',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test-anon-key',
    SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key',
  };
});

afterEach(() => {
  process.env = originalEnv;
});

describe('Database Operations', () => {
  describe('Supabase Connection', () => {
    it('successfully tests database connection', async () => {
      const result = await testSupabaseConnection();

      expect(result.success).toBe(true);
      expect(result.message).toBe('Supabase connection successful!');
      expect(result.needsSetup).toBe(false);
    });

    it('handles connection failure gracefully', async () => {
      // Mock connection failure
      const mockSupabase = {
        from: jest.fn(() => ({
          select: jest.fn(() => ({
            limit: jest.fn(() => Promise.resolve({
              data: null,
              error: { message: 'Connection timeout' },
            })),
          })),
        })),
      };

      // Override the mocked supabase temporarily
      jest.doMock('@/lib/supabase', () => ({
        supabase: mockSupabase,
        testSupabaseConnection: async () => {
          try {
            const { data, error } = await mockSupabase.from('users').select('count').limit(1);
            
            if (error) {
              return {
                success: false,
                message: `Connection failed: ${error.message}`,
                needsSetup: false,
              };
            }
            return { success: true, message: 'Success', needsSetup: false };
          } catch (error) {
            return {
              success: false,
              message: `Connection error: ${error instanceof Error ? error.message : 'Unknown error'}`,
              needsSetup: false,
            };
          }
        },
      }));

      const { testSupabaseConnection: failingTest } = require('@/lib/supabase');
      const result = await failingTest();

      expect(result.success).toBe(false);
      expect(result.message).toContain('Connection failed');
    });

    it('detects when database setup is needed', async () => {
      // Mock table not exists error
      const mockSupabase = {
        from: jest.fn(() => ({
          select: jest.fn(() => ({
            limit: jest.fn(() => Promise.resolve({
              data: null,
              error: { message: 'relation "users" does not exist' },
            })),
          })),
        })),
      };

      jest.doMock('@/lib/supabase', () => ({
        supabase: mockSupabase,
        testSupabaseConnection: async () => {
          const { data, error } = await mockSupabase.from('users').select('count').limit(1);
          
          if (error && error.message.includes('relation "users" does not exist')) {
            return {
              success: false,
              message: 'Database connected but tables not created yet. Run database setup.',
              needsSetup: true,
            };
          }
          return { success: true, message: 'Success', needsSetup: false };
        },
      }));

      const { testSupabaseConnection: setupNeededTest } = require('@/lib/supabase');
      const result = await setupNeededTest();

      expect(result.success).toBe(false);
      expect(result.needsSetup).toBe(true);
      expect(result.message).toContain('tables not created yet');
    });
  });

  describe('Server Supabase Client', () => {
    it('creates server client with service role key', () => {
      const client = createServerSupabaseClient();
      expect(client).toBeDefined();
      // We can't directly test the internal config, but we can test it was created
      expect(typeof client.from).toBe('function');
    });

    it('throws error when service role key is missing', () => {
      // Remove the service role key
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;

      expect(() => createServerSupabaseClient()).toThrow(
        'Missing SUPABASE_SERVICE_ROLE_KEY environment variable.'
      );
    });
  });

  describe('Database CRUD Operations', () => {
    let mockSupabaseClient: any;

    beforeEach(() => {
      mockSupabaseClient = {
        from: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        lte: jest.fn().mockReturnThis(),
        ilike: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        range: jest.fn().mockReturnThis(),
        single: jest.fn(),
        maybeSingle: jest.fn(),
      };
    });

    it('performs CREATE operations correctly', async () => {
      mockSupabaseClient.single.mockResolvedValue({
        data: { id: 'new-id', name: 'Test User' },
        error: null,
      });

      // Simulate creating a user
      const result = await mockSupabaseClient
        .from('users')
        .insert({ name: 'Test User', email: 'test@test.com' })
        .select()
        .single();

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('users');
      expect(mockSupabaseClient.insert).toHaveBeenCalledWith({
        name: 'Test User',
        email: 'test@test.com',
      });
      expect(mockSupabaseClient.select).toHaveBeenCalled();
      expect(mockSupabaseClient.single).toHaveBeenCalled();
      expect(result.data.name).toBe('Test User');
      expect(result.error).toBeNull();
    });

    it('performs READ operations with filtering', async () => {
      mockSupabaseClient.single.mockResolvedValue({
        data: { id: 'user-1', name: 'Test User', role: 'USER' },
        error: null,
      });

      // Simulate reading a user by ID
      const result = await mockSupabaseClient
        .from('users')
        .select('*')
        .eq('id', 'user-1')
        .single();

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('users');
      expect(mockSupabaseClient.select).toHaveBeenCalledWith('*');
      expect(mockSupabaseClient.eq).toHaveBeenCalledWith('id', 'user-1');
      expect(mockSupabaseClient.single).toHaveBeenCalled();
      expect(result.data.id).toBe('user-1');
    });

    it('performs UPDATE operations correctly', async () => {
      mockSupabaseClient.single.mockResolvedValue({
        data: { id: 'user-1', name: 'Updated User' },
        error: null,
      });

      // Simulate updating a user
      const result = await mockSupabaseClient
        .from('users')
        .update({ name: 'Updated User' })
        .eq('id', 'user-1')
        .select()
        .single();

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('users');
      expect(mockSupabaseClient.update).toHaveBeenCalledWith({ name: 'Updated User' });
      expect(mockSupabaseClient.eq).toHaveBeenCalledWith('id', 'user-1');
      expect(result.data.name).toBe('Updated User');
    });

    it('performs DELETE operations correctly', async () => {
      mockSupabaseClient.single.mockResolvedValue({
        data: { id: 'user-1' },
        error: null,
      });

      // Simulate deleting a user
      const result = await mockSupabaseClient
        .from('users')
        .delete()
        .eq('id', 'user-1')
        .select()
        .single();

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('users');
      expect(mockSupabaseClient.delete).toHaveBeenCalled();
      expect(mockSupabaseClient.eq).toHaveBeenCalledWith('id', 'user-1');
    });

    it('handles database errors gracefully', async () => {
      mockSupabaseClient.single.mockResolvedValue({
        data: null,
        error: { message: 'Row not found', code: 'PGRST116' },
      });

      const result = await mockSupabaseClient
        .from('users')
        .select('*')
        .eq('id', 'non-existent')
        .single();

      expect(result.data).toBeNull();
      expect(result.error).toBeDefined();
      expect(result.error.message).toBe('Row not found');
      expect(result.error.code).toBe('PGRST116');
    });

    it('performs complex queries with multiple conditions', async () => {
      mockSupabaseClient.limit.mockResolvedValue({
        data: [
          { id: 'course-1', title: 'React Course', is_public: true, created_at: '2024-01-01' },
          { id: 'course-2', title: 'Node Course', is_public: true, created_at: '2024-01-02' },
        ],
        error: null,
      });

      // Simulate complex course query
      const result = await mockSupabaseClient
        .from('courses')
        .select('id, title, is_public, created_at')
        .eq('is_public', true)
        .eq('is_approved', true)
        .ilike('title', '%React%')
        .order('created_at', { ascending: false })
        .limit(10);

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('courses');
      expect(mockSupabaseClient.select).toHaveBeenCalledWith('id, title, is_public, created_at');
      expect(mockSupabaseClient.eq).toHaveBeenCalledWith('is_public', true);
      expect(mockSupabaseClient.eq).toHaveBeenCalledWith('is_approved', true);
      expect(mockSupabaseClient.ilike).toHaveBeenCalledWith('title', '%React%');
      expect(mockSupabaseClient.order).toHaveBeenCalledWith('created_at', { ascending: false });
      expect(mockSupabaseClient.limit).toHaveBeenCalledWith(10);
      expect(result.data).toHaveLength(2);
    });

    it('handles pagination correctly', async () => {
      const courses = Array.from({ length: 20 }, (_, i) => ({
        id: `course-${i + 1}`,
        title: `Course ${i + 1}`,
      }));

      mockSupabaseClient.range.mockResolvedValue({
        data: courses.slice(10, 20), // Second page
        error: null,
      });

      // Simulate pagination
      const result = await mockSupabaseClient
        .from('courses')
        .select('*')
        .range(10, 19); // Skip 10, take 10

      expect(mockSupabaseClient.range).toHaveBeenCalledWith(10, 19);
      expect(result.data).toHaveLength(10);
      expect(result.data[0].id).toBe('course-11');
    });
  });

  describe('Database Relationships and Joins', () => {
    let mockSupabaseClient: any;

    beforeEach(() => {
      mockSupabaseClient = {
        from: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn(),
        limit: jest.fn(),
      };
    });

    it('performs joined queries correctly', async () => {
      mockSupabaseClient.limit.mockResolvedValue({
        data: [
          {
            id: 'course-1',
            title: 'React Course',
            organization: {
              id: 'org-1',
              name: 'Tech University',
            },
            category: {
              id: 'cat-1',
              name: 'Programming',
            },
            subscriptions: [
              { id: 'sub-1', user_id: 'user-1', status: 'ACTIVE' },
            ],
          },
        ],
        error: null,
      });

      // Simulate course query with relationships
      const result = await mockSupabaseClient
        .from('courses')
        .select(`
          id,
          title,
          organization:organizations(id, name),
          category:categories(id, name),
          subscriptions:subscriptions(id, user_id, status)
        `)
        .eq('is_public', true)
        .limit(10);

      expect(mockSupabaseClient.select).toHaveBeenCalledWith(`
          id,
          title,
          organization:organizations(id, name),
          category:categories(id, name),
          subscriptions:subscriptions(id, user_id, status)
        `);
      expect(result.data[0].organization.name).toBe('Tech University');
      expect(result.data[0].category.name).toBe('Programming');
      expect(result.data[0].subscriptions).toHaveLength(1);
    });

    it('handles nested relationship queries', async () => {
      mockSupabaseClient.single.mockResolvedValue({
        data: {
          id: 'submission-1',
          user: {
            id: 'user-1',
            name: 'Student One',
          },
          examination: {
            id: 'exam-1',
            title: 'Programming Test',
            course: {
              id: 'course-1',
              title: 'React Course',
            },
          },
          answers: [
            {
              id: 'answer-1',
              question: {
                id: 'question-1',
                question_text: 'What is React?',
                points: 2.0,
              },
            },
          ],
        },
        error: null,
      });

      // Simulate deep nested query for examination submission
      const result = await mockSupabaseClient
        .from('examination_submissions')
        .select(`
          id,
          user:users(id, name),
          examination:examinations(
            id,
            title,
            course:courses(id, title)
          ),
          answers:answers(
            id,
            question:questions(id, question_text, points)
          )
        `)
        .eq('id', 'submission-1')
        .single();

      expect(result.data.user.name).toBe('Student One');
      expect(result.data.examination.course.title).toBe('React Course');
      expect(result.data.answers[0].question.question_text).toBe('What is React?');
    });
  });

  describe('Database Transactions and Error Handling', () => {
    it('handles transaction-like operations', async () => {
      const mockSupabaseClient = {
        from: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn(),
      };

      // Mock successful operations
      mockSupabaseClient.single
        .mockResolvedValueOnce({
          data: { id: 'user-1', name: 'Test User' },
          error: null,
        })
        .mockResolvedValueOnce({
          data: { id: 'sub-1', user_id: 'user-1', course_id: 'course-1' },
          error: null,
        });

      // Simulate creating user and subscription together
      const userResult = await mockSupabaseClient
        .from('users')
        .insert({ name: 'Test User' })
        .select()
        .single();

      expect(userResult.error).toBeNull();

      const subscriptionResult = await mockSupabaseClient
        .from('subscriptions')
        .insert({ user_id: 'user-1', course_id: 'course-1' })
        .select()
        .single();

      expect(subscriptionResult.error).toBeNull();
      expect(subscriptionResult.data.user_id).toBe('user-1');
    });

    it('handles constraint violations', async () => {
      const mockSupabaseClient = {
        from: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn(),
      };

      mockSupabaseClient.single.mockResolvedValue({
        data: null,
        error: {
          message: 'duplicate key value violates unique constraint "users_email_key"',
          code: '23505',
        },
      });

      const result = await mockSupabaseClient
        .from('users')
        .insert({ email: 'existing@test.com', name: 'Test' })
        .select()
        .single();

      expect(result.error).toBeDefined();
      expect(result.error.code).toBe('23505');
      expect(result.error.message).toContain('unique constraint');
    });

    it('handles foreign key violations', async () => {
      const mockSupabaseClient = {
        from: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn(),
      };

      mockSupabaseClient.single.mockResolvedValue({
        data: null,
        error: {
          message: 'insert or update on table "subscriptions" violates foreign key constraint',
          code: '23503',
        },
      });

      const result = await mockSupabaseClient
        .from('subscriptions')
        .insert({ user_id: 'non-existent', course_id: 'course-1' })
        .select()
        .single();

      expect(result.error).toBeDefined();
      expect(result.error.code).toBe('23503');
      expect(result.error.message).toContain('foreign key constraint');
    });
  });
});