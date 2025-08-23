import { createTRPCRouter, publicProcedure, protectedProcedure } from '@/server/api/trpc';
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { emailService } from '@/lib/email-service';

export const authRouter = createTRPCRouter({
  // Register new user
  register: publicProcedure
    .input(z.object({
      email: z.string().email(),
      name: z.string().min(1),
      password: z.string().min(6),
      language: z.enum(['AR', 'EN', 'ES', 'FR']).optional().default('AR'),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        // Create user in Supabase Auth
        const { data: authData, error: authError } = await ctx.supabase.auth.signUp({
          email: input.email,
          password: input.password,
          options: {
            data: {
              name: input.name,
              language: input.language,
            }
          }
        });

        if (authError) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: authError.message,
          });
        }

        if (!authData.user) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to create user',
          });
        }

        // Create user profile in our database
        const { data: userProfile, error: profileError } = await ctx.supabase
          .from('user_profiles')
          .insert({
            id: authData.user.id,
            name: input.name,
            language: input.language || 'AR',
            role: 'USER',
          })
          .select()
          .single();

        if (profileError) {
          // Clean up auth user if profile creation fails
          await ctx.supabase.auth.admin.deleteUser(authData.user.id);
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to create user profile',
          });
        }

        // Send welcome email (non-blocking)
        emailService.sendWelcomeEmail({
          userEmail: input.email,
          userName: input.name,
          userId: authData.user.id,
          language: input.language.toLowerCase() as 'ar' | 'en' | 'es' | 'fr',
        }).catch(error => {
          console.error('Failed to send welcome email:', error);
          // Don't fail registration if email fails
        });

        return {
          user: userProfile,
          session: authData.session,
          message: 'Registration successful. Please check your email for verification.',
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Registration failed',
        });
      }
    }),

  // Login user
  login: publicProcedure
    .input(z.object({
      email: z.string().email(),
      password: z.string(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const { data: authData, error: authError } = await ctx.supabase.auth.signInWithPassword({
          email: input.email,
          password: input.password,
        });

        if (authError) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'Invalid email or password',
          });
        }

        if (!authData.user || !authData.session) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'Login failed',
          });
        }

        // Get user profile
        const { data: userProfile, error: profileError } = await ctx.supabase
          .from('user_profiles')
          .select('*')
          .eq('id', authData.user.id)
          .single();

        if (profileError) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to fetch user profile',
          });
        }

        return {
          user: userProfile,
          session: authData.session,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Login failed',
        });
      }
    }),

  // Logout user
  logout: protectedProcedure
    .mutation(async ({ ctx }) => {
      try {
        const { error } = await ctx.supabase.auth.signOut();
        
        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Logout failed',
          });
        }

        return { success: true };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Logout failed',
        });
      }
    }),

  // Get current user profile
  getProfile: protectedProcedure
    .query(async ({ ctx }) => {
      try {
        const { data: userProfile, error } = await ctx.supabase
          .from('user_profiles')
          .select('*')
          .eq('id', ctx.user.id)
          .single();

        if (error) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'User profile not found',
          });
        }

        return userProfile;
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch profile',
        });
      }
    }),

  // Update user profile
  updateProfile: protectedProcedure
    .input(z.object({
      name: z.string().min(1).optional(),
      avatar: z.string().url().optional(),
      bio: z.string().optional(),
      language: z.enum(['AR', 'EN', 'ES', 'FR']).optional(),
      notificationsEnabled: z.boolean().optional(),
      emailNotifications: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const { data: updatedProfile, error } = await ctx.supabase
          .from('user_profiles')
          .update({
            ...input,
            updated_at: new Date().toISOString(),
          })
          .eq('id', ctx.user.id)
          .select()
          .single();

        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to update profile',
          });
        }

        return updatedProfile;
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Profile update failed',
        });
      }
    }),

  // Change password
  changePassword: protectedProcedure
    .input(z.object({
      currentPassword: z.string(),
      newPassword: z.string().min(6),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        // Verify current password by attempting to sign in
        const { error: verifyError } = await ctx.supabase.auth.signInWithPassword({
          email: ctx.user.email!,
          password: input.currentPassword,
        });

        if (verifyError) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'Current password is incorrect',
          });
        }

        // Update password
        const { error: updateError } = await ctx.supabase.auth.updateUser({
          password: input.newPassword,
        });

        if (updateError) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to update password',
          });
        }

        return { success: true };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Password change failed',
        });
      }
    }),

  // Request password reset
  resetPassword: publicProcedure
    .input(z.object({
      email: z.string().email(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const { error } = await ctx.supabase.auth.resetPasswordForEmail(input.email, {
          redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/reset-password`,
        });

        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to send reset email',
          });
        }

        return { success: true };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Password reset failed',
        });
      }
    }),

  // Verify email token
  verifyEmail: publicProcedure
    .input(z.object({
      token: z.string(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const { data, error } = await ctx.supabase.auth.verifyOtp({
          token_hash: input.token,
          type: 'email'
        });

        if (error) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Invalid or expired verification token',
          });
        }

        if (!data.user) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Email verification failed',
          });
        }

        // Update user verification status in our database
        const { error: updateError } = await ctx.supabase
          .from('user_profiles')
          .update({ 
            is_verified: true,
            updated_at: new Date().toISOString(),
          })
          .eq('id', data.user.id);

        if (updateError) {
          console.warn('Failed to update user verification status:', updateError);
          // Don't throw error as the email is already verified in Auth
        }

        return { success: true };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Email verification failed',
        });
      }
    }),

  // Get current session
  getSession: protectedProcedure
    .query(async ({ ctx }) => {
      try {
        const { data: { session }, error } = await ctx.supabase.auth.getSession();

        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to get session',
          });
        }

        return {
          session,
          user: ctx.user,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Session retrieval failed',
        });
      }
    }),

  // Refresh session
  refreshSession: publicProcedure
    .mutation(async ({ ctx }) => {
      try {
        const { data, error } = await ctx.supabase.auth.refreshSession();

        if (error) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'Failed to refresh session',
          });
        }

        return {
          session: data.session,
          user: data.user,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Session refresh failed',
        });
      }
    }),

  // Social login - Get OAuth URL
  getOAuthUrl: publicProcedure
    .input(z.object({
      provider: z.enum(['google', 'facebook']),
      redirectTo: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const { data, error } = await ctx.supabase.auth.signInWithOAuth({
          provider: input.provider,
          options: {
            redirectTo: input.redirectTo || `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
            queryParams: {
              access_type: 'offline',
              prompt: 'consent',
            },
          },
        });

        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: `Failed to get ${input.provider} OAuth URL: ${error.message}`,
          });
        }

        return {
          url: data.url,
          provider: input.provider,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'OAuth URL generation failed',
        });
      }
    }),

  // Handle OAuth callback and create user profile
  handleOAuthCallback: publicProcedure
    .input(z.object({
      code: z.string(),
      state: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        // Exchange code for session
        const { data, error } = await ctx.supabase.auth.exchangeCodeForSession(input.code);

        if (error) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'Failed to exchange OAuth code for session',
          });
        }

        if (!data.user || !data.session) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'OAuth authentication failed',
          });
        }

        // Check if user profile already exists
        const { data: existingProfile } = await ctx.supabase
          .from('user_profiles')
          .select('*')
          .eq('id', data.user.id)
          .single();

        if (!existingProfile) {
          // Create user profile for new OAuth user
          const { data: userProfile, error: profileError } = await ctx.supabase
            .from('user_profiles')
            .insert({
              id: data.user.id,
              name: data.user.user_metadata?.full_name || data.user.user_metadata?.name || 'User',
              avatar: data.user.user_metadata?.avatar_url,
              language: 'AR', // Default language
              role: 'USER',
              is_verified: true, // OAuth users are automatically verified
            })
            .select()
            .single();

          if (profileError) {
            throw new TRPCError({
              code: 'INTERNAL_SERVER_ERROR',
              message: 'Failed to create user profile',
            });
          }

          // Send welcome email for new OAuth users (non-blocking)
          emailService.sendWelcomeEmail({
            userEmail: data.user.email!,
            userName: userProfile.name,
            userId: data.user.id,
            language: 'ar', // Default language for OAuth users
          }).catch(error => {
            console.error('Failed to send welcome email to OAuth user:', error);
            // Don't fail registration if email fails
          });

          return {
            user: userProfile,
            session: data.session,
            isNewUser: true,
          };
        }

        return {
          user: existingProfile,
          session: data.session,
          isNewUser: false,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'OAuth callback handling failed',
        });
      }
    }),

  // Guest to registered user conversion
  convertGuestToUser: publicProcedure
    .input(z.object({
      name: z.string().min(1),
      email: z.string().email(),
      password: z.string().min(6),
      language: z.enum(['AR', 'EN', 'ES', 'FR']).optional().default('AR'),
      guestSessionData: z.object({
        progress: z.record(z.any()).optional(),
        notes: z.array(z.any()).optional(),
        bookmarks: z.array(z.string()).optional(),
        enrollments: z.array(z.string()).optional(),
      }).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        // Create user in Supabase Auth
        const { data: authData, error: authError } = await ctx.supabase.auth.signUp({
          email: input.email,
          password: input.password,
          options: {
            data: {
              name: input.name,
              language: input.language,
            }
          }
        });

        if (authError) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: authError.message,
          });
        }

        if (!authData.user) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to create user',
          });
        }

        // Create user profile in our database
        const { data: userProfile, error: profileError } = await ctx.supabase
          .from('user_profiles')
          .insert({
            id: authData.user.id,
            name: input.name,
            language: input.language || 'AR',
            role: 'USER',
          })
          .select()
          .single();

        if (profileError) {
          // Clean up auth user if profile creation fails
          await ctx.supabase.auth.admin.deleteUser(authData.user.id);
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to create user profile',
          });
        }

        // Transfer guest data if provided
        if (input.guestSessionData) {
          try {
            // Transfer course enrollments
            if (input.guestSessionData.enrollments && input.guestSessionData.enrollments.length > 0) {
              const enrollmentPromises = input.guestSessionData.enrollments.map(async (courseId) => {
                return ctx.supabase
                  .from('subscriptions')
                  .insert({
                    user_id: authData.user.id,
                    course_id: courseId,
                    subscription_type: 'FREE',
                    payment_method: 'FREE',
                    payment_status: 'COMPLETED',
                    status: 'ACTIVE',
                  });
              });
              await Promise.all(enrollmentPromises);
            }

            // TODO: Transfer notes, bookmarks, and progress data
            // This would require additional database tables for user progress tracking
          } catch (transferError) {
            console.warn('Failed to transfer some guest data:', transferError);
            // Don't fail the conversion if data transfer fails
          }
        }

        // Send welcome email (non-blocking)
        emailService.sendWelcomeEmail({
          userEmail: input.email,
          userName: input.name,
          userId: authData.user.id,
          language: input.language.toLowerCase() as 'ar' | 'en' | 'es' | 'fr',
        }).catch(error => {
          console.error('Failed to send welcome email for converted guest:', error);
          // Don't fail conversion if email fails
        });

        return {
          user: userProfile,
          session: authData.session,
          message: 'Account created successfully. Please check your email for verification.',
          guestDataTransferred: !!input.guestSessionData,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Guest conversion failed',
        });
      }
    }),

  // Get guest session data (for conversion preview)
  getGuestSessionSummary: publicProcedure
    .query(async ({ ctx }) => {
      // This would typically be called with guest session token or local storage data
      // For now, return empty summary
      return {
        hasProgress: false,
        courseCount: 0,
        notesCount: 0,
        bookmarksCount: 0,
        enrollments: [],
      };
    }),

  // Handle implicit OAuth flow (access token from URL hash)
  handleImplicitOAuth: publicProcedure
    .input(z.object({
      accessToken: z.string(),
      tokenType: z.string().default('Bearer'),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        // Use the access token to get user info from Google
        const { error, data } = await ctx.supabase.auth.setSession({
          access_token: input.accessToken,
          refresh_token: '', // Implicit flow doesn't provide refresh token
        });

        if (error) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'Invalid access token',
          });
        }

        const user = data.user;
        if (!user) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'Failed to get user information',
          });
        }

        return {
          user: {
            id: user.id,
            email: user.email!,
            name: user.user_metadata?.full_name || user.email!.split('@')[0],
          },
          session: data.session,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'OAuth authentication failed',
        });
      }
    }),
});