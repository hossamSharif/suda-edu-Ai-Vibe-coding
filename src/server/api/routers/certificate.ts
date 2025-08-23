import { z } from 'zod';
import { 
  adminProcedure, 
  createTRPCRouter, 
  protectedProcedure,
  publicProcedure,
} from '@/server/api/trpc';
import { TRPCError } from '@trpc/server';

// MCP Supabase function declarations
declare const mcp__supabase__create_record: (params: { 
  table: string; 
  data: any; 
  returning?: string[] 
}) => Promise<any>;

declare const mcp__supabase__read_records: (params: { 
  table: string; 
  filter?: any; 
  select?: string[] 
}) => Promise<any>;

declare const mcp__supabase__update_record: (params: { 
  table: string; 
  filter: any; 
  data: any; 
  returning?: string[] 
}) => Promise<any>;

// T067: Certificate generation system with PDF support
// T068: QR code verification system
// T069: Multi-language certificate templates
// T070: Digital certificate storage and retrieval

export const certificateRouter = createTRPCRouter({

  // T067: Build certificate generation system (PDF)
  
  // Generate certificate for successful examination completion
  generateCertificate: adminProcedure
    .input(z.object({
      submissionId: z.string(),
      templateId: z.string().optional(),
      language: z.enum(['AR', 'EN', 'ES', 'FR']).optional().default('AR'),
      customData: z.record(z.string(), z.any()).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Get submission details with evaluation results
      const submissions = await mcp__supabase__read_records({
        table: 'examination_submissions',
        filter: { 
          id: input.submissionId,
          status: 'EVALUATION_COMPLETE',
          passed: true,
        },
        select: [
          'id', 'user_id', 'examination_id', 'obtained_points', 
          'total_points', 'percentage', 'evaluated_at'
        ],
      });

      if (!submissions || submissions.length === 0) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Submission not found or not eligible for certificate',
        });
      }

      const submission = submissions[0];

      // Check if certificate already exists
      const existingCertificates = await mcp__supabase__read_records({
        table: 'certificates',
        filter: { 
          submission_id: input.submissionId,
          is_revoked: false,
        },
        select: ['id', 'certificate_number'],
      });

      if (existingCertificates && existingCertificates.length > 0) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'Certificate already exists for this submission',
        });
      }

      // Get user details
      const users = await mcp__supabase__read_records({
        table: 'users',
        filter: { id: submission.user_id },
        select: ['id', 'name', 'email'],
      });

      if (!users || users.length === 0) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'User not found',
        });
      }

      const user = users[0];

      // Get examination and course details
      const examinations = await mcp__supabase__read_records({
        table: 'examinations',
        filter: { id: submission.examination_id },
        select: ['id', 'title', 'course_id'],
      });

      if (!examinations || examinations.length === 0) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Examination not found',
        });
      }

      const examination = examinations[0];

      // Get course and organization details
      const courses = await mcp__supabase__read_records({
        table: 'courses',
        filter: { id: examination.course_id },
        select: ['id', 'title', 'organization_id'],
      });

      if (!courses || courses.length === 0) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Course not found',
        });
      }

      const course = courses[0];

      // Get organization details
      const organizations = await mcp__supabase__read_records({
        table: 'organizations',
        filter: { id: course.organization_id },
        select: ['id', 'name', 'logo'],
      });

      const organization = organizations?.[0];

      // Generate unique certificate number
      const certificateNumber = `CERT-${Date.now()}-${Math.random().toString(36).substr(2, 8).toUpperCase()}`;
      
      // Generate unique verification code
      const verificationCode = `${Math.random().toString(36).substr(2, 4)}-${Math.random().toString(36).substr(2, 4)}-${Math.random().toString(36).substr(2, 4)}`.toUpperCase();

      // Prepare certificate data
      const certificateData = {
        certificateNumber,
        recipientName: user.name,
        courseName: course.title,
        organizationName: organization?.name || 'Educational Platform',
        completionDate: new Date(submission.evaluated_at).toLocaleDateString(),
        score: `${submission.percentage}%`,
        points: `${submission.obtained_points}/${submission.total_points}`,
        language: input.language,
        verificationCode,
        ...input.customData,
      };

      // Generate QR code URL for verification
      const qrCodeData = {
        type: 'certificate_verification',
        verificationCode,
        certificateNumber,
        recipientName: user.name,
        courseName: course.title,
      };

      // For now, we'll create a simple verification URL
      const verificationUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'https://platform.example.com'}/verify-certificate?code=${verificationCode}`;

      // Create certificate record in database
      const certificateRecords = await mcp__supabase__create_record({
        table: 'certificates',
        data: {
          user_id: submission.user_id,
          course_id: examination.course_id,
          submission_id: input.submissionId,
          certificate_number: certificateNumber,
          recipient_name: user.name,
          course_name: course.title,
          organization_name: organization?.name || 'Educational Platform',
          verification_code: verificationCode,
          language: input.language,
          issued_at: new Date().toISOString(),
        },
        returning: ['id', 'certificate_number', 'verification_code'],
      });

      const certificate = Array.isArray(certificateRecords) ? certificateRecords[0] : certificateRecords;

      // TODO: Generate actual PDF certificate
      // For now, we'll create a placeholder PDF URL
      const pdfUrl = `/api/certificates/${certificate.id}/pdf`;

      // Update certificate with PDF URL
      await mcp__supabase__update_record({
        table: 'certificates',
        filter: { id: certificate.id },
        data: { 
          pdf_url: pdfUrl,
          qr_code_url: verificationUrl,
        },
      });

      return {
        certificate: {
          id: certificate.id,
          certificateNumber: certificate.certificate_number,
          verificationCode: certificate.verification_code,
          pdfUrl,
          verificationUrl,
        },
        certificateData,
        generatedAt: new Date().toISOString(),
      };
    }),

  // Create certificate template
  createCertificateTemplate: adminProcedure
    .input(z.object({
      name: z.string(),
      language: z.enum(['AR', 'EN', 'ES', 'FR']),
      templateData: z.object({
        layout: z.string(), // 'landscape' | 'portrait'
        backgroundColor: z.string().optional(),
        primaryColor: z.string().optional(),
        secondaryColor: z.string().optional(),
        font: z.string().optional(),
        logoPosition: z.string().optional(),
        textElements: z.array(z.object({
          type: z.string(), // 'title', 'recipient', 'course', 'organization', 'date', etc.
          text: z.string(),
          x: z.number(),
          y: z.number(),
          fontSize: z.number(),
          fontWeight: z.string().optional(),
          color: z.string().optional(),
          textAlign: z.string().optional(),
        })),
        imageElements: z.array(z.object({
          type: z.string(), // 'logo', 'seal', 'signature', etc.
          url: z.string(),
          x: z.number(),
          y: z.number(),
          width: z.number(),
          height: z.number(),
        })).optional(),
      }),
      isDefault: z.boolean().optional().default(false),
    }))
    .mutation(async ({ ctx, input }) => {
      // Create template record (using a simple JSON storage approach)
      const templateRecord = await mcp__supabase__create_record({
        table: 'users', // Using users table's learning_preferences for template storage
        data: {
          role: 'ADMIN',
          name: `Certificate Template: ${input.name}`,
          email: `template-${Date.now()}@internal.system`,
          learning_preferences: {
            certificateTemplate: {
              name: input.name,
              language: input.language,
              templateData: input.templateData,
              isDefault: input.isDefault,
              createdAt: new Date().toISOString(),
              createdBy: ctx.userId,
            },
          },
        },
        returning: ['id'],
      });

      const template = Array.isArray(templateRecord) ? templateRecord[0] : templateRecord;

      return {
        templateId: template.id,
        name: input.name,
        language: input.language,
        isDefault: input.isDefault,
      };
    }),

  // Get available certificate templates
  getCertificateTemplates: adminProcedure
    .input(z.object({
      language: z.enum(['AR', 'EN', 'ES', 'FR']).optional(),
    }))
    .query(async ({ ctx, input }) => {
      // Get all template records (stored in users table for simplicity)
      const templateUsers = await mcp__supabase__read_records({
        table: 'users',
        filter: { 
          role: 'ADMIN',
          name_like: '%Certificate Template:%',
        },
        select: ['id', 'name', 'learning_preferences'],
      });

      if (!templateUsers || templateUsers.length === 0) {
        return [];
      }

      const templates = templateUsers
        .filter(user => user.learning_preferences?.certificateTemplate)
        .map(user => {
          const template = user.learning_preferences.certificateTemplate;
          return {
            templateId: user.id,
            name: template.name,
            language: template.language,
            isDefault: template.isDefault,
            createdAt: template.createdAt,
            preview: {
              layout: template.templateData.layout,
              backgroundColor: template.templateData.backgroundColor,
              primaryColor: template.templateData.primaryColor,
            },
          };
        })
        .filter(template => !input.language || template.language === input.language);

      return templates;
    }),

  // T068: QR code verification system
  
  // Public verification endpoint
  verifyCertificate: publicProcedure
    .input(z.object({
      verificationCode: z.string(),
    }))
    .query(async ({ ctx, input }) => {
      // Find certificate by verification code
      const certificates = await mcp__supabase__read_records({
        table: 'certificates',
        filter: { 
          verification_code: input.verificationCode,
          is_revoked: false,
        },
        select: [
          'id', 'certificate_number', 'recipient_name', 'course_name', 
          'organization_name', 'issued_at', 'expires_at', 'language'
        ],
      });

      if (!certificates || certificates.length === 0) {
        return {
          isValid: false,
          error: 'Certificate not found or has been revoked',
        };
      }

      const certificate = certificates[0];

      // Check if certificate has expired
      if (certificate.expires_at && new Date(certificate.expires_at) < new Date()) {
        return {
          isValid: false,
          error: 'Certificate has expired',
        };
      }

      return {
        isValid: true,
        certificate: {
          certificateNumber: certificate.certificate_number,
          recipientName: certificate.recipient_name,
          courseName: certificate.course_name,
          organizationName: certificate.organization_name,
          issuedAt: certificate.issued_at,
          expiresAt: certificate.expires_at,
          language: certificate.language,
        },
        verifiedAt: new Date().toISOString(),
      };
    }),

  // Generate QR code for certificate
  generateQRCode: adminProcedure
    .input(z.object({
      certificateId: z.string(),
      size: z.number().optional().default(200),
    }))
    .mutation(async ({ ctx, input }) => {
      // Get certificate details
      const certificates = await mcp__supabase__read_records({
        table: 'certificates',
        filter: { 
          id: input.certificateId,
          is_revoked: false,
        },
        select: ['id', 'verification_code', 'certificate_number'],
      });

      if (!certificates || certificates.length === 0) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Certificate not found',
        });
      }

      const certificate = certificates[0];

      // Create verification URL
      const verificationUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'https://platform.example.com'}/verify-certificate?code=${certificate.verification_code}`;

      // TODO: Generate actual QR code image
      // For now, we'll return a placeholder QR code URL
      const qrCodeUrl = `/api/certificates/${certificate.id}/qr?size=${input.size}`;

      // Update certificate with QR code URL
      await mcp__supabase__update_record({
        table: 'certificates',
        filter: { id: input.certificateId },
        data: { qr_code_url: qrCodeUrl },
      });

      return {
        qrCodeUrl,
        verificationUrl,
        certificateNumber: certificate.certificate_number,
      };
    }),

  // T069: Multi-language certificate templates (built into the above functions)
  
  // Get localized certificate text
  getCertificateLocalizedText: adminProcedure
    .input(z.object({
      language: z.enum(['AR', 'EN', 'ES', 'FR']),
      certificateType: z.string().optional().default('completion'),
    }))
    .query(async ({ ctx, input }) => {
      const localizedTexts = {
        AR: {
          title: 'شهادة إتمام',
          subtitle: 'هذا يشهد بأن',
          completion: 'قد أتم بنجاح دورة',
          organization: 'مقدمة من',
          date: 'تاريخ الإنجاز',
          score: 'النتيجة',
          signature: 'المدير العام',
          verification: 'للتحقق من صحة هذه الشهادة، يرجى زيارة',
        },
        EN: {
          title: 'Certificate of Completion',
          subtitle: 'This is to certify that',
          completion: 'has successfully completed the course',
          organization: 'presented by',
          date: 'Date of Completion',
          score: 'Score',
          signature: 'Director General',
          verification: 'To verify this certificate, please visit',
        },
        ES: {
          title: 'Certificado de Finalización',
          subtitle: 'Esto certifica que',
          completion: 'ha completado exitosamente el curso',
          organization: 'presentado por',
          date: 'Fecha de Finalización',
          score: 'Puntuación',
          signature: 'Director General',
          verification: 'Para verificar este certificado, visite',
        },
        FR: {
          title: 'Certificat d\'Achèvement',
          subtitle: 'Ceci certifie que',
          completion: 'a terminé avec succès le cours',
          organization: 'présenté par',
          date: 'Date d\'Achèvement',
          score: 'Score',
          signature: 'Directeur Général',
          verification: 'Pour vérifier ce certificat, visitez',
        },
      };

      return {
        language: input.language,
        certificateType: input.certificateType,
        texts: localizedTexts[input.language],
        rtl: input.language === 'AR',
        font: input.language === 'AR' ? 'Noto Sans Arabic' : 'Inter',
      };
    }),

  // T070: Digital certificate storage and retrieval
  
  // Get user's certificates
  getMyCertificates: protectedProcedure
    .input(z.object({
      courseId: z.string().optional(),
      language: z.enum(['AR', 'EN', 'ES', 'FR']).optional(),
    }))
    .query(async ({ ctx, input }) => {
      const filter: any = { 
        user_id: ctx.userId,
        is_revoked: false,
      };
      
      if (input.courseId) {
        filter.course_id = input.courseId;
      }
      
      if (input.language) {
        filter.language = input.language;
      }

      const certificates = await mcp__supabase__read_records({
        table: 'certificates',
        filter,
        select: [
          'id', 'certificate_number', 'recipient_name', 'course_name',
          'organization_name', 'issued_at', 'expires_at', 'language',
          'pdf_url', 'qr_code_url', 'verification_code'
        ],
      });

      return (certificates || []).map(cert => ({
        id: cert.id,
        certificateNumber: cert.certificate_number,
        recipientName: cert.recipient_name,
        courseName: cert.course_name,
        organizationName: cert.organization_name,
        issuedAt: cert.issued_at,
        expiresAt: cert.expires_at,
        language: cert.language,
        pdfUrl: cert.pdf_url,
        qrCodeUrl: cert.qr_code_url,
        verificationCode: cert.verification_code,
        isExpired: cert.expires_at ? new Date(cert.expires_at) < new Date() : false,
      }));
    }),

  // Download certificate PDF
  downloadCertificate: protectedProcedure
    .input(z.object({
      certificateId: z.string(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Verify ownership or admin access
      const certificates = await mcp__supabase__read_records({
        table: 'certificates',
        filter: { 
          id: input.certificateId,
          is_revoked: false,
        },
        select: ['id', 'user_id', 'pdf_url', 'certificate_number'],
      });

      if (!certificates || certificates.length === 0) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Certificate not found',
        });
      }

      const certificate = certificates[0];

      // Check if user owns the certificate or is admin
      if (certificate.user_id !== ctx.userId && ctx.user?.role !== 'ADMIN') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You do not have permission to access this certificate',
        });
      }

      // TODO: Generate or serve actual PDF file
      const downloadUrl = certificate.pdf_url || `/api/certificates/${certificate.id}/pdf`;

      return {
        certificateId: certificate.id,
        certificateNumber: certificate.certificate_number,
        downloadUrl,
        contentType: 'application/pdf',
        filename: `Certificate_${certificate.certificate_number}.pdf`,
      };
    }),

  // Share certificate on social media
  shareCertificate: protectedProcedure
    .input(z.object({
      certificateId: z.string(),
      platform: z.enum(['linkedin', 'twitter', 'facebook', 'email']),
    }))
    .mutation(async ({ ctx, input }) => {
      // Verify ownership
      const certificates = await mcp__supabase__read_records({
        table: 'certificates',
        filter: { 
          id: input.certificateId,
          user_id: ctx.userId,
          is_revoked: false,
        },
        select: ['id', 'certificate_number', 'course_name', 'organization_name', 'verification_code'],
      });

      if (!certificates || certificates.length === 0) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Certificate not found or access denied',
        });
      }

      const certificate = certificates[0];

      const verificationUrl = `${process.env.NEXT_PUBLIC_APP_URL}/verify-certificate?code=${certificate.verification_code}`;
      
      const shareText = `I've successfully completed "${certificate.course_name}" from ${certificate.organization_name}! 🎓`;
      
      const shareUrls = {
        linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(verificationUrl)}&title=${encodeURIComponent(shareText)}`,
        twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(verificationUrl)}`,
        facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(verificationUrl)}&quote=${encodeURIComponent(shareText)}`,
        email: `mailto:?subject=${encodeURIComponent(`Certificate: ${certificate.course_name}`)}&body=${encodeURIComponent(`${shareText}\n\nVerify certificate: ${verificationUrl}`)}`,
      };

      return {
        platform: input.platform,
        shareUrl: shareUrls[input.platform],
        shareText,
        verificationUrl,
      };
    }),

  // Admin: Get all certificates
  getAllCertificates: adminProcedure
    .input(z.object({
      userId: z.string().optional(),
      courseId: z.string().optional(),
      organizationId: z.string().optional(),
      status: z.enum(['active', 'expired', 'revoked']).optional(),
      limit: z.number().optional().default(20),
    }))
    .query(async ({ ctx, input }) => {
      const filter: any = {};
      
      if (input.userId) filter.user_id = input.userId;
      if (input.courseId) filter.course_id = input.courseId;
      
      if (input.status === 'revoked') {
        filter.is_revoked = true;
      } else {
        filter.is_revoked = false;
        
        if (input.status === 'expired') {
          filter.expires_at_lt = new Date().toISOString();
        } else if (input.status === 'active') {
          filter.expires_at_gte = new Date().toISOString();
        }
      }

      const certificates = await mcp__supabase__read_records({
        table: 'certificates',
        filter,
        select: [
          'id', 'certificate_number', 'recipient_name', 'course_name',
          'organization_name', 'issued_at', 'expires_at', 'is_revoked',
          'revoked_at', 'revoked_reason'
        ],
      });

      return (certificates || []).slice(0, input.limit).map(cert => ({
        id: cert.id,
        certificateNumber: cert.certificate_number,
        recipientName: cert.recipient_name,
        courseName: cert.course_name,
        organizationName: cert.organization_name,
        issuedAt: cert.issued_at,
        expiresAt: cert.expires_at,
        isRevoked: cert.is_revoked,
        revokedAt: cert.revoked_at,
        revokedReason: cert.revoked_reason,
        status: cert.is_revoked ? 'revoked' : 
               (cert.expires_at && new Date(cert.expires_at) < new Date()) ? 'expired' : 'active',
      }));
    }),

  // Admin: Revoke certificate
  revokeCertificate: adminProcedure
    .input(z.object({
      certificateId: z.string(),
      reason: z.string(),
    }))
    .mutation(async ({ ctx, input }) => {
      const result = await mcp__supabase__update_record({
        table: 'certificates',
        filter: { id: input.certificateId },
        data: {
          is_revoked: true,
          revoked_at: new Date().toISOString(),
          revoked_reason: input.reason,
        },
        returning: ['id', 'certificate_number', 'recipient_name'],
      });

      const certificate = Array.isArray(result) ? result[0] : result;

      return {
        certificateId: certificate.id,
        certificateNumber: certificate.certificate_number,
        recipientName: certificate.recipient_name,
        revokedAt: new Date().toISOString(),
        reason: input.reason,
      };
    }),

  // Get certificate analytics
  getCertificateAnalytics: adminProcedure
    .input(z.object({
      organizationId: z.string().optional(),
      dateFrom: z.string().optional(),
      dateTo: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const filter: any = { is_revoked: false };
      
      if (input.organizationId) {
        // Note: We would need to join with courses table to filter by organization
        // For now, we'll filter by organization_name
        filter.organization_name_like = '%'; // Placeholder
      }
      
      if (input.dateFrom) {
        filter.issued_at_gte = input.dateFrom;
      }
      
      if (input.dateTo) {
        filter.issued_at_lte = input.dateTo;
      }

      const certificates = await mcp__supabase__read_records({
        table: 'certificates',
        filter,
        select: ['id', 'issued_at', 'language', 'organization_name'],
      });

      if (!certificates || certificates.length === 0) {
        return {
          totalIssued: 0,
          issuedThisMonth: 0,
          languageDistribution: {},
          organizationDistribution: {},
          monthlyTrend: [],
        };
      }

      const now = new Date();
      const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

      const issuedThisMonth = certificates.filter(cert => 
        new Date(cert.issued_at) >= thisMonthStart
      ).length;

      const languageDistribution = certificates.reduce((acc, cert) => {
        acc[cert.language] = (acc[cert.language] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const organizationDistribution = certificates.reduce((acc, cert) => {
        acc[cert.organization_name] = (acc[cert.organization_name] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      return {
        totalIssued: certificates.length,
        issuedThisMonth,
        languageDistribution,
        organizationDistribution,
        monthlyTrend: [], // TODO: Calculate monthly trend
      };
    }),

});