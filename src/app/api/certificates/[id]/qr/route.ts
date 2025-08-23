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
    const { searchParams } = new URL(request.url);
    const size = parseInt(searchParams.get('size') || '200');

    // Get certificate details
    const certificates = await mcp__supabase__read_records({
      table: 'certificates',
      filter: { 
        id: id,
        is_revoked: false,
      },
      select: ['id', 'verification_code', 'certificate_number'],
    });

    if (!certificates || certificates.length === 0) {
      return NextResponse.json(
        { error: 'Certificate not found' }, 
        { status: 404 }
      );
    }

    const certificate = certificates[0];

    // Create verification URL
    const verificationUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'https://platform.example.com'}/verify-certificate?code=${certificate.verification_code}`;

    // TODO: Generate actual QR code using a library like qrcode
    // For now, we'll create a simple SVG QR code placeholder
    const qrCodeSVG = generateSimpleQRCodeSVG(verificationUrl, size);

    return new NextResponse(qrCodeSVG, {
      headers: {
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'public, max-age=86400', // Cache for 24 hours
      },
    });

  } catch (error) {
    console.error('Error generating QR code:', error);
    return NextResponse.json(
      { error: 'Failed to generate QR code' }, 
      { status: 500 }
    );
  }
}

function generateSimpleQRCodeSVG(data: string, size: number): string {
  // This is a placeholder QR code implementation
  // In a real implementation, you would use a QR code library like 'qrcode'
  
  const gridSize = 25; // 25x25 grid for QR code
  const cellSize = size / gridSize;
  
  // Create a simple pattern based on the data hash
  const hash = hashString(data);
  const pattern = generatePattern(hash, gridSize);

  let pathData = '';
  
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      if (pattern[y][x]) {
        pathData += `M${x * cellSize},${y * cellSize}h${cellSize}v${cellSize}h-${cellSize}z`;
      }
    }
  }

  return `
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <!-- QR Code Pattern -->
  <rect width="${size}" height="${size}" fill="white"/>
  <path d="${pathData}" fill="black"/>
  
  <!-- Finder patterns (corners) -->
  <g fill="black">
    <!-- Top-left finder pattern -->
    <rect x="0" y="0" width="${cellSize * 7}" height="${cellSize * 7}"/>
    <rect x="${cellSize}" y="${cellSize}" width="${cellSize * 5}" height="${cellSize * 5}" fill="white"/>
    <rect x="${cellSize * 2}" y="${cellSize * 2}" width="${cellSize * 3}" height="${cellSize * 3}"/>
    
    <!-- Top-right finder pattern -->
    <rect x="${size - cellSize * 7}" y="0" width="${cellSize * 7}" height="${cellSize * 7}"/>
    <rect x="${size - cellSize * 6}" y="${cellSize}" width="${cellSize * 5}" height="${cellSize * 5}" fill="white"/>
    <rect x="${size - cellSize * 5}" y="${cellSize * 2}" width="${cellSize * 3}" height="${cellSize * 3}"/>
    
    <!-- Bottom-left finder pattern -->
    <rect x="0" y="${size - cellSize * 7}" width="${cellSize * 7}" height="${cellSize * 7}"/>
    <rect x="${cellSize}" y="${size - cellSize * 6}" width="${cellSize * 5}" height="${cellSize * 5}" fill="white"/>
    <rect x="${cellSize * 2}" y="${size - cellSize * 5}" width="${cellSize * 3}" height="${cellSize * 3}"/>
  </g>
  
  <!-- Center logo area -->
  <rect x="${size * 0.375}" y="${size * 0.375}" width="${size * 0.25}" height="${size * 0.25}" fill="white" stroke="black" stroke-width="2"/>
  <text x="${size * 0.5}" y="${size * 0.52}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${size * 0.06}" font-weight="bold" fill="black">VERIFY</text>
</svg>`.trim();
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}

function generatePattern(hash: number, gridSize: number): boolean[][] {
  const pattern: boolean[][] = [];
  let seed = hash;
  
  for (let y = 0; y < gridSize; y++) {
    pattern[y] = [];
    for (let x = 0; x < gridSize; x++) {
      // Skip finder pattern areas
      if ((x < 7 && y < 7) || 
          (x >= gridSize - 7 && y < 7) || 
          (x < 7 && y >= gridSize - 7)) {
        pattern[y][x] = false;
        continue;
      }
      
      // Skip center area for logo
      if (x >= gridSize * 0.375 && x < gridSize * 0.625 && 
          y >= gridSize * 0.375 && y < gridSize * 0.625) {
        pattern[y][x] = false;
        continue;
      }
      
      // Generate pseudo-random pattern
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      pattern[y][x] = (seed % 100) < 45; // ~45% fill rate
    }
  }
  
  return pattern;
}