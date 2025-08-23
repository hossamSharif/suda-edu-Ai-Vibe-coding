# Check Command

## Description
Comprehensive error detection and fixing command that uses Playwright to analyze the application for errors and automatically fixes them.

## Usage
```bash
/check [PAGE]
```

## Parameters
- `PAGE` (optional): Specific page to check. Defaults to the homepage if not provided.

## What it does
1. Starts the application development server ( kill  processes in port 3000 and start fresh:)
2. Uses Playwright MCP to take screenshots and analyze the page
3. Detects any error messages or issues
4. Performs deep analysis to identify root causes
5. Automatically fixes detected issues
6. Verifies the fix by checking the app again

## Examples
```bash
/check                    # Check homepage
/check /dashboard        # Check dashboard page
/check /courses         # Check courses page
```