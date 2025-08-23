#!/usr/bin/env node

/**
 * Custom Check Command
 * Analyzes the app for errors using Playwright and automatically fixes them
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// Get the page parameter from command line args
const args = process.argv.slice(2);
const PAGE = args[0] || '/';

console.log(`🔍 Starting error check for page: ${PAGE}`);
console.log('📋 Process:');
console.log('  1. Start development server');
console.log('  2. Take screenshot with Playwright');
console.log('  3. Analyze for errors');
console.log('  4. Fix detected issues');
console.log('  5. Verify fixes');
console.log();

// The actual implementation will be handled by Claude Code
// This script just sets up the environment and parameters

const checkProcess = `
Your goal is to check for errors on page: ${PAGE}

Please do the following:

1. **Start the Development Server**
   - Run 'npm run dev' in background if not already running
   - Wait for server to be ready on localhost:3000

2. **Screenshot and Error Detection**
   - Use Playwright MCP to navigate to localhost:3000${PAGE}
   - Take a full-page screenshot
   - Look for any error messages, broken UI, console errors
   - Check for 404 errors, JavaScript errors, styling issues

3. **Deep Analysis (ULTRATHINK)**
   - Analyze the root cause of any detected issues
   - Consider:
     * Missing dependencies or imports
     * TypeScript errors
     * Next.js configuration issues
     * Database connection problems
     * API endpoint issues
     * CSS/styling problems
     * i18n/translation issues

4. **Fix Issues**
   - Apply fixes based on the analysis
   - Use appropriate tools (Edit, MultiEdit, Write) to fix code
   - Ensure changes follow the project's patterns and conventions

5. **Verification**
   - Take another screenshot to verify fixes
   - Ensure the page loads correctly without errors
   - Check that functionality works as expected

Please start this process now.
`;

console.log('🚀 Initiating error check process...');
console.log('Claude Code will now handle the detailed analysis and fixes.');