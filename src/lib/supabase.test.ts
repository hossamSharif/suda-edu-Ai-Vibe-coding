import { describe, it, expect, jest, beforeEach } from '@jest/globals';

// Mock the Supabase client
const mockCreateClient = jest.fn();
jest.mock('@supabase/supabase-js', () => ({
  createClient: mockCreateClient,
}));

describe('Supabase Client Configuration', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.resetModules();
    
    // Reset environment variables
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  describe('Environment Variable Validation', () => {
    it('should throw error when SUPABASE_URL is missing', async () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = '';
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key';

      await expect(async () => {
        await import('./supabase');
      }).rejects.toThrow('Missing Supabase environment variables. Please check your .env.local file.');
    });

    it('should throw error when SUPABASE_ANON_KEY is missing', async () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = '';

      await expect(async () => {
        await import('./supabase');
      }).rejects.toThrow('Missing Supabase environment variables. Please check your .env.local file.');
    });

    it('should initialize client when all variables are present', async () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key';

      const mockClient = {
        auth: { persistSession: true },
        from: jest.fn(),
      };
      mockCreateClient.mockReturnValue(mockClient as any);

      const { supabase } = await import('./supabase');
      expect(supabase).toBeDefined();
      expect(mockCreateClient).toHaveBeenCalledWith(
        'https://test.supabase.co',
        'test-anon-key',
        {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
          },
        }
      );
    });
  });

  describe('Server-side Client Creation', () => {
    beforeEach(() => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key';
    });

    it('should throw error when SERVICE_ROLE_KEY is missing', async () => {
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;

      const { createServerSupabaseClient } = await import('./supabase');
      
      expect(() => createServerSupabaseClient()).toThrow(
        'Missing SUPABASE_SERVICE_ROLE_KEY environment variable.'
      );
    });

    it('should create server client with service role key', async () => {
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';

      const mockServerClient = {
        auth: { autoRefreshToken: false },
        from: jest.fn(),
      };
      mockCreateClient.mockReturnValue(mockServerClient as any);

      const { createServerSupabaseClient } = await import('./supabase');
      const serverClient = createServerSupabaseClient();

      expect(serverClient).toBeDefined();
      expect(mockCreateClient).toHaveBeenCalledWith(
        'https://test.supabase.co',
        'test-service-role-key',
        {
          auth: {
            autoRefreshToken: false,
            persistSession: false,
          },
        }
      );
    });
  });

  describe('Connection Testing', () => {
    beforeEach(() => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key';
    });

    it('should return success when database is properly connected', async () => {
      const mockFrom = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue({
            data: [{ count: 1 }],
            error: null,
          }),
        }),
      });

      const mockClient = { from: mockFrom };
      mockCreateClient.mockReturnValue(mockClient as any);

      const { testSupabaseConnection } = await import('./supabase');
      const result = await testSupabaseConnection();

      expect(result).toEqual({
        success: true,
        message: 'Supabase connection successful!',
        needsSetup: false,
      });
    });

    it('should detect when database tables need setup', async () => {
      const mockFrom = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue({
            data: null,
            error: { message: 'relation "users" does not exist' },
          }),
        }),
      });

      const mockClient = { from: mockFrom };
      mockCreateClient.mockReturnValue(mockClient as any);

      const { testSupabaseConnection } = await import('./supabase');
      const result = await testSupabaseConnection();

      expect(result).toEqual({
        success: false,
        message: 'Database connected but tables not created yet. Run database setup.',
        needsSetup: true,
      });
    });

    it('should handle database connection errors', async () => {
      const mockFrom = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue({
            data: null,
            error: { message: 'Database connection failed' },
          }),
        }),
      });

      const mockClient = { from: mockFrom };
      mockCreateClient.mockReturnValue(mockClient as any);

      const { testSupabaseConnection } = await import('./supabase');
      const result = await testSupabaseConnection();

      expect(result).toEqual({
        success: false,
        message: 'Connection failed: Database connection failed',
        needsSetup: false,
      });
    });

    it('should handle unexpected errors', async () => {
      const mockFrom = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockRejectedValue(new Error('Network error')),
        }),
      });

      const mockClient = { from: mockFrom };
      mockCreateClient.mockReturnValue(mockClient as any);

      const { testSupabaseConnection } = await import('./supabase');
      const result = await testSupabaseConnection();

      expect(result).toEqual({
        success: false,
        message: 'Connection error: Network error',
        needsSetup: false,
      });
    });

    it('should handle unknown errors', async () => {
      const mockFrom = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockRejectedValue('Unknown error string'),
        }),
      });

      const mockClient = { from: mockFrom };
      mockCreateClient.mockReturnValue(mockClient as any);

      const { testSupabaseConnection } = await import('./supabase');
      const result = await testSupabaseConnection();

      expect(result).toEqual({
        success: false,
        message: 'Connection error: Unknown error',
        needsSetup: false,
      });
    });
  });

  describe('Client Configuration Options', () => {
    beforeEach(() => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key';
    });

    it('should configure client-side client with correct auth options', async () => {
      const mockClient = {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      };
      mockCreateClient.mockReturnValue(mockClient as any);

      await import('./supabase');

      expect(mockCreateClient).toHaveBeenCalledWith(
        'https://test.supabase.co',
        'test-anon-key',
        {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
          },
        }
      );
    });

    it('should configure server-side client with correct auth options', async () => {
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';

      const mockClient = {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      };
      mockCreateClient.mockReturnValue(mockClient as any);

      const { createServerSupabaseClient } = await import('./supabase');
      createServerSupabaseClient();

      expect(mockCreateClient).toHaveBeenLastCalledWith(
        'https://test.supabase.co',
        'test-service-role-key',
        {
          auth: {
            autoRefreshToken: false,
            persistSession: false,
          },
        }
      );
    });
  });
});