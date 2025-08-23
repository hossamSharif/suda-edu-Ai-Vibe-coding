import { NextRequest, NextResponse } from 'next/server';

// MCP Supabase function declarations
declare const mcp__supabase__read_records: (params: { 
  table: string; 
  filter?: any; 
  select?: string[] 
}) => Promise<any>;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Get certificate details
    const certificates = await mcp__supabase__read_records({
      table: 'certificates',
      filter: { 
        id: id,
        is_revoked: false,
      },
      select: [
        'id', 'certificate_number', 'recipient_name', 'course_name', 
        'organization_name', 'issued_at', 'language', 'verification_code'
      ],
    });

    if (!certificates || certificates.length === 0) {
      return NextResponse.json(
        { error: 'Certificate not found' }, 
        { status: 404 }
      );
    }

    const certificate = certificates[0];

    // TODO: Generate actual PDF using a library like PDFKit or Puppeteer
    // For now, we'll create a simple HTML-to-PDF response
    const htmlContent = generateCertificateHTML(certificate);

    // Return HTML that can be converted to PDF by browser
    return new NextResponse(htmlContent, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Disposition': `inline; filename="Certificate_${certificate.certificate_number}.html"`,
      },
    });

  } catch (error) {
    console.error('Error generating certificate PDF:', error);
    return NextResponse.json(
      { error: 'Failed to generate certificate PDF' }, 
      { status: 500 }
    );
  }
}

function generateCertificateHTML(certificate: any): string {
  const isArabic = certificate.language === 'AR';
  const direction = isArabic ? 'rtl' : 'ltr';
  const fontFamily = isArabic ? 'Noto Sans Arabic, sans-serif' : 'Inter, sans-serif';

  const texts = {
    AR: {
      title: 'شهادة إتمام',
      subtitle: 'هذا يشهد بأن',
      completion: 'قد أتم بنجاح دورة',
      organization: 'مقدمة من',
      date: 'تاريخ الإنجاز',
      verification: 'للتحقق من صحة هذه الشهادة، استخدم الرمز',
    },
    EN: {
      title: 'Certificate of Completion',
      subtitle: 'This is to certify that',
      completion: 'has successfully completed the course',
      organization: 'presented by',
      date: 'Date of Completion',
      verification: 'To verify this certificate, use code',
    },
    ES: {
      title: 'Certificado de Finalización',
      subtitle: 'Esto certifica que',
      completion: 'ha completado exitosamente el curso',
      organization: 'presentado por',
      date: 'Fecha de Finalización',
      verification: 'Para verificar este certificado, use el código',
    },
    FR: {
      title: 'Certificat d\'Achèvement',
      subtitle: 'Ceci certifie que',
      completion: 'a terminé avec succès le cours',
      organization: 'présenté par',
      date: 'Date d\'Achèvement',
      verification: 'Pour vérifier ce certificat, utilisez le code',
    },
  };

  const text = texts[certificate.language as keyof typeof texts] || texts.EN;

  return `
<!DOCTYPE html>
<html dir="${direction}" lang="${certificate.language.toLowerCase()}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${text.title} - ${certificate.recipient_name}</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: ${fontFamily};
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        
        .certificate {
            background: white;
            width: 800px;
            height: 600px;
            padding: 60px;
            border-radius: 20px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            text-align: center;
            position: relative;
            border: 8px solid #f8f9fa;
        }
        
        .certificate::before {
            content: '';
            position: absolute;
            top: 20px;
            left: 20px;
            right: 20px;
            bottom: 20px;
            border: 2px solid #e9ecef;
            border-radius: 12px;
        }
        
        .header {
            margin-bottom: 40px;
        }
        
        .title {
            font-size: 2.5rem;
            font-weight: 700;
            color: #2563eb;
            margin-bottom: 10px;
            letter-spacing: 2px;
        }
        
        .subtitle {
            font-size: 1.2rem;
            color: #6b7280;
            font-weight: 400;
        }
        
        .recipient {
            margin: 40px 0;
        }
        
        .recipient-name {
            font-size: 2.2rem;
            font-weight: 600;
            color: #1f2937;
            padding: 20px 0;
            border-bottom: 3px solid #2563eb;
            margin: 20px 0;
            display: inline-block;
            min-width: 400px;
        }
        
        .course-info {
            margin: 40px 0;
        }
        
        .course-name {
            font-size: 1.5rem;
            font-weight: 500;
            color: #374151;
            margin: 15px 0;
        }
        
        .organization {
            font-size: 1.2rem;
            color: #6b7280;
            margin: 15px 0;
        }
        
        .footer {
            margin-top: 50px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        
        .date {
            font-size: 1rem;
            color: #6b7280;
        }
        
        .verification {
            font-size: 0.9rem;
            color: #6b7280;
            text-align: center;
        }
        
        .verification-code {
            font-family: 'Courier New', monospace;
            font-weight: bold;
            color: #2563eb;
            letter-spacing: 1px;
        }
        
        .seal {
            position: absolute;
            bottom: 80px;
            right: 80px;
            width: 80px;
            height: 80px;
            border: 3px solid #2563eb;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            background: white;
            color: #2563eb;
            font-weight: 600;
            font-size: 0.8rem;
        }
        
        @media print {
            body {
                background: white;
                padding: 0;
            }
            
            .certificate {
                box-shadow: none;
                border: 2px solid #000;
                width: 100%;
                height: auto;
                min-height: 600px;
            }
        }
    </style>
</head>
<body>
    <div class="certificate">
        <div class="header">
            <h1 class="title">${text.title}</h1>
            <p class="subtitle">${text.subtitle}</p>
        </div>
        
        <div class="recipient">
            <div class="recipient-name">${certificate.recipient_name}</div>
        </div>
        
        <div class="course-info">
            <p>${text.completion}</p>
            <div class="course-name">"${certificate.course_name}"</div>
            <p class="organization">${text.organization} ${certificate.organization_name}</p>
        </div>
        
        <div class="footer">
            <div class="date">
                ${text.date}: ${new Date(certificate.issued_at).toLocaleDateString(
                  certificate.language === 'AR' ? 'ar-SA' :
                  certificate.language === 'ES' ? 'es-ES' :
                  certificate.language === 'FR' ? 'fr-FR' : 'en-US'
                )}
            </div>
            
            <div class="verification">
                ${text.verification}:<br>
                <span class="verification-code">${certificate.verification_code}</span>
            </div>
        </div>
        
        <div class="seal">
            VERIFIED
        </div>
    </div>
</body>
</html>
  `.trim();
}