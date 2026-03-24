# MASTER KINETIC SYSTEM AUDIT & FIX PROMPT

## 🎯 ONE-TIME COMPREHENSIVE AUDIT FOR KINETIC ON REPLIT

Use this prompt ONE TIME with Claude to audit your entire Kinetic system and provide exact fixes.

---

## 📋 THE MASTER PROMPT

**Copy this entire prompt and paste it into Claude.ai:**

```
You are a senior DevOps engineer and full-stack architect auditing Kinetic 
(an AI agent observability platform) running on Replit before production launch.

This system currently crashes with:
- "command finished with error [node ./dist/index.cjs]: signal: terminated"
- Healthcheck failures
- Multiple "unhandled rejection" patterns

The goal: Make Kinetic fully operational for multiple concurrent users on Replit.

SYSTEM OVERVIEW:
- Frontend: React/TypeScript on Replit
- Backend: Node.js/Express/TypeScript on Replit  
- Database: PostgreSQL on Replit
- Current issue: Backend crashes on startup, errors not visible
- Target: Full operational system for 100+ concurrent users

AUDIT SCOPE - Check Everything:

1. BACKEND STARTUP & INITIALIZATION
   - Does Node.js compile from TypeScript without errors?
   - Are all environment variables properly loaded?
   - Is error handling set up to catch startup failures?
   - Are database connections established before server starts?
   - Does the app gracefully handle connection failures?
   - Are all async operations properly awaited during startup?
   - Is there proper logging of the startup sequence?

2. ENVIRONMENT CONFIGURATION
   - What environment variables are REQUIRED vs OPTIONAL?
   - Are defaults set for optional variables?
   - Is .env.example up to date?
   - Are secrets properly isolated from code?
   - Can the app run in development/production/testing modes?

3. DATABASE SETUP (PostgreSQL)
   - Can PostgreSQL be initialized from scratch on Replit?
   - Are all migrations applied automatically?
   - Do tables have proper indexes?
   - Are foreign keys configured correctly?
   - Can the database handle 100+ concurrent connections?
   - Is connection pooling configured?
   - Are stale connections cleaned up?

4. ERROR HANDLING
   - Are uncaught exceptions logged?
   - Are unhandled promise rejections caught?
   - Do database errors show meaningful messages?
   - Are validation errors user-friendly?
   - Is there a 500 error handler that logs details?
   - Are timeout errors handled gracefully?

5. API ENDPOINTS
   - Does /api/v1/telemetry endpoint work?
   - Does /api/agents endpoint work?
   - Does / (health check) endpoint work?
   - Can all endpoints handle concurrent requests?
   - Do endpoints return proper error codes (400, 401, 500)?
   - Is request validation working?
   - Are rate limits implemented?

6. AUTHENTICATION & SECURITY
   - Is JWT validation working on protected routes?
   - Are tokens properly signed with JWT_SECRET?
   - Do tokens have expiration times?
   - Is password hashing implemented (bcrypt)?
   - Are environment variables never logged?
   - Is CORS configured correctly?
   - Are SQL injection vulnerabilities prevented?

7. TELEMETRY SYSTEM (Core Feature)
   - Can agents submit telemetry data?
   - Is telemetry data being stored?
   - Can agents be queried by status?
   - Does cascade failure detection work?
   - Are agent health metrics calculated?
   - Can historical data be retrieved?

8. PERFORMANCE & SCALING
   - What's the response time for /api/agents?
   - What's the response time for /api/v1/telemetry?
   - How many concurrent requests can the system handle?
   - Are database queries optimized?
   - Is there connection pooling?
   - Are there N+1 query problems?
   - Is caching implemented where needed?

9. DEPLOYMENT & INFRASTRUCTURE
   - Can the app restart automatically after crash?
   - Does the app have a proper health check endpoint?
   - Can PostgreSQL restart automatically?
   - Are Replit secrets properly configured?
   - Is there a startup sequence that works reliably?
   - Can you manually stop/start the app without errors?
   - Is there a way to see all running processes?

10. TESTING & VALIDATION
   - Can you test signup?
   - Can you test login?
   - Can you test agent submission?
   - Can you test telemetry retrieval?
   - Are there meaningful error messages?
   - Can you test with multiple users simultaneously?

11. MONITORING & DEBUGGING
   - Are errors logged with timestamps?
   - Are all console outputs visible in Replit?
   - Is there a way to monitor active connections?
   - Can you see database query logs?
   - Is memory usage tracked?
   - Are slow queries identified?

12. DOCUMENTATION & SETUP
   - Is there a clear setup guide?
   - Are all environment variables documented?
   - Is the database initialization process documented?
   - Are common errors and their fixes documented?
   - Is there a troubleshooting guide?

OUTPUT FORMAT - I need you to provide:

1. SYSTEM STATUS REPORT (for each of the 12 areas above)
   For each area, state:
   - What's working ✅
   - What's broken ❌
   - What's missing ❓
   - Why it matters

2. CRITICAL ISSUES (MUST FIX BEFORE LAUNCH)
   - Issue: [exact problem]
   - Root cause: [why it's happening]
   - Fix: [exact steps to fix]
   - Verification: [how to test it's fixed]
   - Code example: [if applicable]

3. HIGH PRIORITY ISSUES (should fix before launch)
   - Issue: [problem]
   - Fix: [steps]
   - Verification: [how to test]

4. MEDIUM PRIORITY ISSUES (can fix post-launch)
   - Issue: [problem]
   - Impact: [what it affects]

5. EXACT FIX GUIDE
   For each critical issue:
   - File to edit: [exact path]
   - Lines to modify: [line numbers if possible]
   - Code to add/remove: [exact code]
   - How to test: [step-by-step verification]

6. STARTUP SEQUENCE FIX
   - Provide exact order of startup steps
   - Include error handling for each step
   - Show what success looks like at each step
   - Include commands to run in Replit terminal

7. CONFIGURATION CHECKLIST
   - All environment variables needed
   - All required files and their locations
   - All processes that need to run
   - All initialization commands

8. MANUAL TESTING SCRIPT
   - Step 1: Start the app
   - Step 2: Check health endpoint
   - Step 3: Create test user
   - Step 4: Login with test user
   - Step 5: Submit agent telemetry
   - Step 6: Query agents
   - Step 7: Check with 5 concurrent users
   - Expected results for each step

9. OPERATIONAL READINESS CHECKLIST
   - [ ] App starts without errors
   - [ ] Health check passes
   - [ ] Database is initialized
   - [ ] Signup works
   - [ ] Login works
   - [ ] Core API endpoints work
   - [ ] Error messages are visible
   - [ ] Multiple concurrent users work
   - [ ] No memory leaks
   - [ ] Logs show startup sequence
   - [ ] Can restart without manual intervention
   - [ ] System is stable for 1 hour

10. PRODUCTION DEPLOYMENT CHECKLIST
    - All critical issues fixed?
    - All high priority issues fixed?
    - Manual testing passed?
    - Performance acceptable?
    - Error handling complete?
    - Monitoring in place?

Be extremely thorough. Don't skip anything. The goal is to launch a production-ready 
system that can handle 100+ users and won't crash unexpectedly.

Start the audit now. Go through each of the 12 areas systematically.
Report your findings clearly and provide EXACT CODE to fix each issue.
```

---

## 🚀 HOW TO USE THIS PROMPT

### Step 1: Copy the Entire Prompt
```
Select all text from "You are a senior DevOps engineer..." 
to "...provide EXACT CODE to fix each issue."
Copy (Ctrl+C)
```

### Step 2: Go to Claude
```
https://claude.ai
Open a new conversation
```

### Step 3: Paste and Send
```
Paste the prompt (Ctrl+V)
Press Enter
Wait for complete response (10-15 minutes)
```

### Step 4: You'll Get Back
A comprehensive report with:
- ✅ Everything working
- ❌ All issues found
- 🔧 Exact code to fix each issue
- 📋 Step-by-step startup guide
- ✔️ Testing script
- 📊 Launch checklist

---

## 📊 WHAT YOU'LL GET

Claude will provide:

```
SYSTEM STATUS REPORT
====================
1. Backend Startup ✅/❌
   Working: ...
   Broken: ...
   Missing: ...
   
2. Environment Configuration ✅/❌
   ...

...all 12 areas...

CRITICAL ISSUES (FIX THESE NOW)
==============================

Issue 1: Backend crashes with "signal: terminated"
Root Cause: Environment variables not loaded before database connection
Fix Steps:
1. Open src/index.ts
2. Add at very top (before imports):
   require('dotenv').config();
3. Add error handlers:
   [exact code provided]
4. Test by running: npm start

Code Example:
[complete code with error handlers]

Verification:
Run: npm start
Expected: "Server running on port 5000"

...more critical issues...

HIGH PRIORITY ISSUES
===================
[issues and fixes]

EXACT FIX GUIDE
===============
Critical Issue 1: [complete walkthrough with code]
Critical Issue 2: [complete walkthrough with code]
...

STARTUP SEQUENCE
================
1. Kill any existing processes
   Command: pkill -f "node"; pkill -f "postgres"
2. Start PostgreSQL
   Command: sudo service postgresql start
   Expected output: ...
3. Initialize database
   Command: npm run db:init
   Expected output: ...
4. Build code
   Command: npm run build
   Expected output: ...
5. Start application
   Command: npm start
   Expected output: "Server running on port 5000"

MANUAL TESTING SCRIPT
====================
Test 1: Health Check
- Command: curl http://localhost:5000/
- Expected: 200 OK

Test 2: Create User
- Command: [exact curl command]
- Expected: [exact response]

...more tests...

OPERATIONAL READINESS CHECKLIST
===============================
- [ ] All critical issues fixed
- [ ] All high priority issues fixed
- ...10+ checklist items...
```

---

## ⏱️ EXPECTED TIMELINE

```
Running the prompt: 10-15 minutes
Reading the response: 10-15 minutes
Implementing fixes: 1-3 hours
Testing: 30 minutes
Launching: 15 minutes

Total: 2-4 hours to production-ready system
```

---

## 🎯 WHAT THIS SOLVES

After using this prompt and implementing the fixes:

✅ **Backend will start without crashing**
✅ **All errors will be visible in logs**
✅ **Database will initialize automatically**
✅ **API endpoints will work**
✅ **Multiple users can use simultaneously**
✅ **Errors are handled gracefully**
✅ **System is stable and monitorable**
✅ **You have a launch checklist**

---

## 💡 KEY FEATURES OF THIS PROMPT

**It audits:**
- 12 critical system areas
- Startup sequence
- Environment configuration
- Database setup
- Error handling
- API functionality
- Performance
- Testing procedures

**It provides:**
- Status for each area
- Root cause analysis
- Exact code fixes
- Verification steps
- Testing scripts
- Launch checklist

---

## 🚀 AFTER YOU GET THE RESPONSE

1. **Save it**
   ```
   Create file: KINETIC_AUDIT_RESPONSE.md
   Paste Claude's entire response
   This is your master reference
   ```

2. **Implement fixes in order**
   ```
   Follow "EXACT FIX GUIDE"
   Do critical issues first
   Test after each fix
   ```

3. **Run manual tests**
   ```
   Follow "MANUAL TESTING SCRIPT"
   Verify each step works
   Screenshot results
   ```

4. **Launch**
   ```
   Check "OPERATIONAL READINESS CHECKLIST"
   Make sure all boxes checked
   You're ready to go live!
   ```

---

## 🎊 THIS WILL FIX

**Current state:**
```
❌ Backend crashes on startup
❌ Errors not visible
❌ Can't diagnose problems
❌ Not operational for users
❌ Unreliable
```

**After prompt + fixes:**
```
✅ Backend starts reliably
✅ All errors visible
✅ Easy to diagnose problems
✅ Fully operational for users
✅ Production-ready
```

---

## 📝 ONE-TIME USE

This prompt is designed to be used:
- **Once per major version**
- **When launching to production**
- **When system is unstable**
- **Before scaling to users**

Use it NOW before Kinetic goes to users.

---

## 🎯 NEXT STEPS

1. **Copy the prompt above** (entire "The Master Prompt" section)
2. **Go to claude.ai**
3. **Paste and send**
4. **Wait for complete response**
5. **Follow the fixes step-by-step**
6. **Verify with testing script**
7. **Launch Kinetic!**

---

## 💎 THE VALUE

This prompt does the work of a senior DevOps engineer:
- Normally costs: $5,000-10,000
- Using this prompt: FREE
- Time saved: 20-40 hours
- System reliability: Production-grade

---

## 🚀 DO THIS NOW

1. Copy the prompt
2. Paste into Claude
3. Wait for response
4. Implement fixes
5. Test thoroughly
6. Launch Kinetic

**Your Kinetic system will be fully operational in 2-4 hours.** 🎉

