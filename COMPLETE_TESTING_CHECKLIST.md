# COMPLETE TESTING CHECKLIST - BEFORE PUBLISHING TO PRODUCTION

## OBJECTIVE
Comprehensive testing guide to verify all authentication, free-to-pro upgrade, and core functionality works correctly before publishing Kinetic to production. This ensures a smooth launch without critical bugs.

---

## PHASE 1: LOCAL TESTING (Before Deploying to Vercel)

### SECTION 1: Authentication Testing

#### Test 1.1: Signup Flow
**Steps:**
1. Navigate to http://localhost:3000/signup
2. Enter email: test-user-1@example.com
3. Enter password: TestPassword123
4. Enter confirm password: TestPassword123
5. Check "I agree to terms"
6. Click "Sign Up"

**Expected Results:**
✅ Form validates before submit
✅ Password strength meter shows (green = strong)
✅ No errors for valid input
✅ Success message appears: "Account created! Redirecting..."
✅ Redirect to /dashboard happens
✅ User stays logged in
✅ JWT token stored in localStorage

**Verify in Browser DevTools:**
```javascript
// Open Console and run:
localStorage.getItem('token')
// Should return: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

#### Test 1.2: Signup Validation
**Steps:**
1. Navigate to /signup
2. Try to submit with invalid data:
   - Empty email
   - Password "short"
   - Mismatched passwords
   - Unchecked terms

**Expected Results:**
✅ Form shows validation errors inline
✅ Error messages appear next to each field
✅ Submit button disabled if validation fails
✅ Password strength meter shows red (weak)
✅ Cannot submit form with invalid data

**Test Cases:**

| Email | Password | ConfirmPassword | Terms | Expected |
|-------|----------|-----------------|-------|----------|
| Invalid | ValidPass123 | ValidPass123 | ✓ | Email format error |
| test@test.com | short | short | ✓ | Password too short error |
| test@test.com | ValidPass123 | DifferentPass123 | ✓ | Passwords don't match error |
| test@test.com | ValidPass123 | ValidPass123 | ✗ | Must accept terms error |
| test@test.com | ValidPass123 | ValidPass123 | ✓ | Success |

---

#### Test 1.3: Email Already Exists Error
**Steps:**
1. Signup with: test-user-1@example.com
2. Wait for success
3. Try to signup again with same email

**Expected Results:**
✅ First signup succeeds
✅ Second signup shows error: "Email already exists"
✅ Error displays on screen
✅ User not created
✅ User redirected to login page with message

---

#### Test 1.4: Login Flow
**Steps:**
1. Logout if logged in
2. Navigate to /login
3. Enter email: test-user-1@example.com
4. Enter password: TestPassword123
5. Click "Login"

**Expected Results:**
✅ Login form appears
✅ No validation errors for valid input
✅ Loading spinner shows during submission
✅ Success message appears
✅ Redirect to /dashboard
✅ JWT token stored in localStorage
✅ User info displayed on dashboard

---

#### Test 1.5: Login with Wrong Password
**Steps:**
1. Go to /login
2. Enter email: test-user-1@example.com
3. Enter password: WrongPassword123
4. Click "Login"

**Expected Results:**
✅ Error message appears: "Invalid email or password"
✅ Generic error (don't reveal if user exists)
✅ User not logged in
✅ Page stays on /login
✅ Password field cleared
✅ User can retry

---

#### Test 1.6: Login with Non-Existent Email
**Steps:**
1. Go to /login
2. Enter email: doesnotexist@example.com
3. Enter password: SomePassword123
4. Click "Login"

**Expected Results:**
✅ Same error as wrong password: "Invalid email or password"
✅ Generic error (security: don't reveal user doesn't exist)
✅ User not logged in
✅ Page stays on /login

---

#### Test 1.7: Rate Limiting (Login Attempts)
**Steps:**
1. Go to /login
2. Enter email: test-user-1@example.com
3. Enter wrong password
4. Click "Login" 5 times rapidly
5. Try 6th time

**Expected Results:**
✅ First 5 attempts show: "Invalid email or password"
✅ After 5 attempts: "Account locked. Try again in 15 minutes"
✅ Login button disabled
✅ User cannot login for 15 minutes
✅ Error message shows countdown timer (optional)

---

#### Test 1.8: Logout Flow
**Steps:**
1. Login successfully
2. Click user menu (top right)
3. Click "Logout"

**Expected Results:**
✅ Logout button exists
✅ Loading spinner during logout
✅ JWT token cleared from localStorage
✅ Redirect to /login
✅ User cannot access /dashboard
✅ Visiting /dashboard redirects to /login

---

#### Test 1.9: Session Persistence
**Steps:**
1. Login successfully
2. Refresh page (F5)
3. Check if still logged in

**Expected Results:**
✅ User stays logged in after refresh
✅ Dashboard loads
✅ No redirect to login
✅ Token still valid
✅ User info still displayed

---

#### Test 1.10: Token Expiration
**Steps:**
1. Login successfully
2. Wait for token to expire (7 days) - OR manually modify token
3. Attempt to use app
4. Try to add agent or access protected route

**Expected Results:**
✅ API call returns 401 Unauthorized
✅ App detects token expired
✅ Auto-refresh attempts
✅ If refresh fails: redirect to /login
✅ User sees message: "Session expired. Please login again"
✅ Token cleared from localStorage

---

### SECTION 2: Free Tier Testing

#### Test 2.1: New User Gets Free Tier
**Steps:**
1. Signup with new email: test-user-2@example.com
2. Check user subscription status
3. Go to /dashboard

**Expected Results:**
✅ User automatically assigned "free" tier
✅ Dashboard shows: "Free tier - 5 agents"
✅ Can see quota progress bar
✅ Progress bar shows 0/5 agents
✅ GET /api/user/subscription returns:
```json
{
  "tier": "free",
  "agent_count": 0,
  "agent_limit": 5,
  "agents_remaining": 5,
  "percentage_used": 0
}
```

---

#### Test 2.2: Add Agents (Free Tier)
**Steps:**
1. Login as free user (test-user-2@example.com)
2. Go to /agents
3. Click "+ Add Agent"
4. Enter name: "Agent 1"
5. Click "Create"

**Expected Results:**
✅ Agent created successfully
✅ Success message: "Agent created (4 agents remaining)"
✅ Agent appears in list
✅ Dashboard quota updates: 1/5
✅ Progress bar updates (20%)

**Repeat Steps 3-5 for agents 2-5:**
- Agent 2: Success, 3/5 remaining
- Agent 3: Success, 2/5 remaining
- Agent 4: Success, 1/5 remaining
- Agent 5: Success, 0/5 remaining

**Expected Results for Each:**
✅ Agent creates successfully
✅ Remaining count decreases
✅ Progress bar fills
✅ All agents visible in list

---

#### Test 2.3: Hit Agent Limit (Free Tier)
**Steps:**
1. Already have 5 agents created
2. Click "+ Add Agent"
3. Enter name: "Agent 6"
4. Click "Create"

**Expected Results:**
✅ API returns 402 Payment Required
✅ Error message shows: "Agent limit reached"
✅ UpgradeDialog appears
✅ Dialog shows:
   - "You've reached 5 agents on Free tier"
   - "Free: 5 agents, $0/month"
   - "Pro: Unlimited agents, $299/month"
   - "Upgrade to Pro" button
   - "Maybe later" button
✅ Agent NOT created
✅ Quota still shows 5/5

---

#### Test 2.4: Dashboard Displays Quota Correctly
**Steps:**
1. Login as user with 3 agents
2. Go to /dashboard
3. Check quota card

**Expected Results:**
✅ Quota card shows: "3 / 5"
✅ Progress bar filled 60%
✅ Text shows: "60% of quota used"
✅ Shows: "2 agents remaining"
✅ If close to limit (≤2 remaining): warning banner appears
✅ Progress bar color changes:
   - Green: 0-50%
   - Yellow: 50-80%
   - Red: 80-100%

---

### SECTION 3: Upgrade Flow Testing

#### Test 3.1: Click Upgrade Button
**Steps:**
1. Login as free user with 5 agents
2. Try to add 6th agent
3. Click "Upgrade to Pro" in dialog

**Expected Results:**
✅ UpgradeDialog appears
✅ "Upgrade to Pro" button visible
✅ Click button
✅ Loading spinner shows
✅ API call made: POST /api/upgrade
✅ Receive checkout_url from backend

---

#### Test 3.2: Checkout Redirect
**Steps:**
1. From previous test: clicked "Upgrade to Pro"
2. Observe redirect

**Expected Results:**
✅ Redirected to Sellar checkout page
✅ URL: https://checkout.sellar.io/YOUR_PRO_PRODUCT_ID
✅ Checkout page loads
✅ Can see Kinetic Pro ($299/month) in cart
✅ Can enter payment info

---

#### Test 3.3: Simulate Payment Success (Local)
**Steps:**
1. Use Sellar test mode
2. Enter test card: 4111 1111 1111 1111
3. Expiry: 12/25
4. CVC: 123
5. Click "Pay"

**Expected Results:**
✅ Payment processes
✅ Sellar shows success page
✅ Webhook sent to backend: POST /api/webhook/sellar
✅ Backend receives payment.success event
✅ User upgraded to Pro tier in database
✅ subscription_tier changed from "free" to "pro"

---

#### Test 3.4: After Upgrade - Can Add Unlimited Agents
**Steps:**
1. After payment succeeds (from previous test)
2. Return to app
3. Try to add agents beyond 5

**Expected Results:**
✅ Quota shows: "6 / ∞" (or similar)
✅ No limit on agent creation
✅ Can create agents 6, 7, 8, 9, 10...
✅ No "limit reached" error
✅ Dashboard shows: "Unlimited agents on Pro tier"
✅ GET /api/user/subscription returns:
```json
{
  "tier": "pro",
  "agent_count": 10,
  "agent_limit": null,
  "agents_remaining": null,
  "percentage_used": null
}
```

---

#### Test 3.5: Upgrade Status Persists
**Steps:**
1. Logout
2. Login again as upgraded user
3. Go to dashboard

**Expected Results:**
✅ User still Pro tier
✅ Quota shows unlimited
✅ Can still add agents freely
✅ Database shows: subscription_tier = "pro"
✅ Verify in DB:
```sql
SELECT subscription_tier, upgraded_at FROM users 
WHERE email = 'user@example.com';
-- Result: pro | 2026-03-06 12:00:00
```

---

### SECTION 4: Protected Routes Testing

#### Test 4.1: Unauthenticated Access to Dashboard
**Steps:**
1. Logout
2. Clear all cookies and localStorage
3. Try to access http://localhost:3000/dashboard

**Expected Results:**
✅ Dashboard does not load
✅ Redirect to /login
✅ Message: "You must login first"

---

#### Test 4.2: Unauthenticated Access to Agents
**Steps:**
1. Logout
2. Try to access http://localhost:3000/agents

**Expected Results:**
✅ Agents page does not load
✅ Redirect to /login

---

#### Test 4.3: Protected API Endpoints
**Steps:**
1. Logout
2. In browser console, try to call API:
```javascript
fetch('http://localhost:3000/api/agents', {
  headers: { 'Authorization': 'Bearer invalid_token' }
})
.then(r => r.json())
.then(console.log)
```

**Expected Results:**
✅ Returns 401 Unauthorized
✅ Response: `{"error": "unauthorized", "message": "Token is invalid"}`

---

#### Test 4.4: Authenticated Access Works
**Steps:**
1. Login
2. In console:
```javascript
const token = localStorage.getItem('token');
fetch('http://localhost:3000/api/agents', {
  headers: { 'Authorization': `Bearer ${token}` }
})
.then(r => r.json())
.then(console.log)
```

**Expected Results:**
✅ Returns 200 OK
✅ Response includes agents array
✅ Response includes subscription info

---

### SECTION 5: API Error Handling Testing

#### Test 5.1: Invalid Token
**Steps:**
1. Login and get token
2. Modify token in localStorage (change 1 character)
3. Try to use app (add agent, view dashboard)

**Expected Results:**
✅ API call returns 401
✅ App detects invalid token
✅ Redirect to /login
✅ Error message: "Session invalid. Please login again"
✅ Token cleared from localStorage

---

#### Test 5.2: Network Error Handling
**Steps:**
1. Open DevTools Network tab
2. Check "Offline" to simulate network failure
3. Try to login or add agent

**Expected Results:**
✅ Error message appears: "Network error. Please check your connection"
✅ Retry button appears
✅ Form doesn't hang
✅ User can retry

---

#### Test 5.3: Server Error (500)
**Steps:**
1. Manually cause server error (or use mock API)
2. Try to call API endpoint
3. Server returns 500 error

**Expected Results:**
✅ Error message: "Server error. Please try again"
✅ Retry button available
✅ App doesn't crash
✅ User can retry

---

### SECTION 6: Data Validation Testing

#### Test 6.1: Email Format Validation
**Steps:**
1. Go to /signup
2. Try various email formats:
   - Invalid: "notanemail"
   - Invalid: "test@"
   - Invalid: "@example.com"
   - Valid: "test@example.com"
   - Valid: "user+tag@example.com"

**Expected Results:**
✅ Invalid formats show error immediately
✅ Valid formats accepted
✅ Error message: "Invalid email format"

---

#### Test 6.2: Password Strength Validation
**Steps:**
1. Go to /signup
2. Try various passwords:
   - "short" (too short)
   - "onlysmall" (no uppercase)
   - "ONLYUPPPER" (no lowercase)
   - "NoNumbers" (no numbers)
   - "ValidPass123" (valid)

**Expected Results:**
✅ Strength meter updates in real-time
✅ Shows which requirements met
✅ Red (weak) for invalid passwords
✅ Green (strong) for valid passwords
✅ Requirements list shows:
   - ✓ Min 8 characters
   - ✓ Uppercase letter
   - ✓ Lowercase letter
   - ✓ Number

---

#### Test 6.3: Agent Name Validation
**Steps:**
1. Login
2. Try to add agent with invalid names:
   - Empty name
   - Name with >255 characters
   - Valid name: "My Agent"

**Expected Results:**
✅ Empty name: error "Agent name required"
✅ Too long: error "Agent name too long (max 255)"
✅ Valid name: agent created

---

### SECTION 7: Database Verification

#### Test 7.1: Verify Users Table
**Steps:**
1. Query database:
```sql
SELECT id, email, subscription_tier, created_at FROM users;
```

**Expected Results:**
✅ Users created from signup appear
✅ subscription_tier = 'free' for new users
✅ subscription_tier = 'pro' for upgraded users
✅ created_at = recent timestamp
✅ No NULL values in required fields

---

#### Test 7.2: Verify Agents Table
**Steps:**
1. Query database:
```sql
SELECT id, user_id, name, status FROM agents 
WHERE user_id = 'USER_ID';
```

**Expected Results:**
✅ All created agents appear
✅ user_id matches user
✅ name = what user entered
✅ status = 'active'
✅ created_at = recent timestamp

---

#### Test 7.3: Verify Subscription Changes Table
**Steps:**
1. Query database:
```sql
SELECT user_id, old_tier, new_tier, changed_by FROM subscription_changes;
```

**Expected Results:**
✅ Upgrade events logged
✅ old_tier = 'free', new_tier = 'pro'
✅ changed_by = 'system' (webhook triggered)
✅ Timestamp recent

---

#### Test 7.4: Verify Password Hashing
**Steps:**
1. Query database:
```sql
SELECT email, password_hash FROM users;
```

**Expected Results:**
✅ password_hash NOT the plain password
✅ password_hash looks like bcrypt hash: $2b$10$...
✅ Each hash unique (even same password different hash)
✅ Never store plain text passwords

---

### SECTION 8: Security Testing

#### Test 8.1: XSS Prevention
**Steps:**
1. Go to signup
2. Try to enter script in email:
```
<script>alert('XSS')</script>@example.com
```

**Expected Results:**
✅ Script not executed
✅ Email validation catches this
✅ Error message appears
✅ No alert popup
✅ No console errors

---

#### Test 8.2: SQL Injection Prevention
**Steps:**
1. Go to login
2. Try SQL injection in email:
```
' OR '1'='1
```

**Expected Results:**
✅ Treated as literal email (not valid format)
✅ Error: "Invalid email format"
✅ No database error exposed
✅ No unauthorized access

---

#### Test 8.3: CSRF Protection
**Steps:**
1. Login
2. Check form for CSRF token
3. Try POST request without CSRF token

**Expected Results:**
✅ Forms include CSRF token
✅ POST requests validate token
✅ Request without token: 403 Forbidden
✅ Error: "Invalid CSRF token"

---

#### Test 8.4: Secure Cookie Settings
**Steps:**
1. Open DevTools Application tab
2. Check cookies
3. Click on jwt token cookie

**Expected Results:**
✅ HttpOnly flag: checked (prevents JavaScript access)
✅ Secure flag: checked (HTTPS only)
✅ SameSite: Strict (CSRF protection)
✅ Expiration: 7 days

---

#### Test 8.5: Sensitive Data Exposure
**Steps:**
1. Login
2. Open DevTools Network tab
3. Check all API responses

**Expected Results:**
✅ Passwords never in response
✅ No full payment info in response
✅ No API keys or secrets in responses
✅ No sensitive data in localStorage
✅ Only JWT token in localStorage

---

## PHASE 2: STAGING TESTING (Deploy to Vercel/Railway First)

### Before Publishing to Production

#### Test 9.1: Sign Up Flow on Staging
**Steps:**
1. Deploy to staging environment
2. Visit staging URL
3. Complete signup flow

**Expected Results:**
✅ All signup tests pass (from Phase 1)
✅ Page loads fast
✅ No console errors
✅ All links work
✅ Images load
✅ Styling correct

---

#### Test 9.2: Login Flow on Staging
**Steps:**
1. Login on staging environment
2. Complete login flow

**Expected Results:**
✅ All login tests pass
✅ Redirect works correctly
✅ Dashboard loads
✅ All data visible

---

#### Test 9.3: Database Connection
**Steps:**
1. Create new user on staging
2. Verify user appears in staging database

**Expected Results:**
✅ User created in database
✅ No connection errors
✅ Data persists after page refresh
✅ Correct timezone (UTC)

---

#### Test 9.4: Environment Variables
**Steps:**
1. Check .env.staging has:
   - JWT_SECRET
   - DATABASE_URL
   - SELLAR_PRO_PRODUCT_ID
   - NODE_ENV=staging

**Expected Results:**
✅ All required variables present
✅ Values point to staging services
✅ Not production values
✅ Secrets not exposed in code

---

#### Test 9.5: Performance Testing
**Steps:**
1. Open staging site
2. Use DevTools Performance tab
3. Measure load times
4. Check for slow queries

**Expected Results:**
✅ Page load < 3 seconds
✅ Dashboard loads < 2 seconds
✅ API calls < 500ms
✅ No N+1 database queries
✅ Images optimized
✅ No unused JavaScript

---

#### Test 9.6: Mobile Testing
**Steps:**
1. Open staging on mobile phone
2. Test signup/login flow
3. Test agent creation
4. Test upgrade flow

**Expected Results:**
✅ All forms work on mobile
✅ Text readable (no tiny fonts)
✅ Buttons clickable
✅ No horizontal scrolling
✅ Responsive layout
✅ Touch-friendly inputs

---

#### Test 9.7: Browser Compatibility
**Steps:**
1. Test on multiple browsers:
   - Chrome
   - Firefox
   - Safari
   - Edge

**Expected Results:**
✅ All functionality works
✅ Styling correct
✅ No console errors
✅ Forms submit
✅ Redirects work

---

#### Test 9.8: Email Integration
**Steps:**
1. Test forgot password flow
2. Check email received

**Expected Results:**
✅ Email sent successfully
✅ Email contains reset link
✅ Reset link works
✅ Password reset succeeds
✅ Can login with new password

---

## PHASE 3: PRODUCTION TESTING (After Publishing)

#### Test 10.1: Production Sign Up
**Steps:**
1. Visit production URL
2. Complete signup with real email

**Expected Results:**
✅ Signup works
✅ Email verification works (if enabled)
✅ Account created
✅ Can login immediately
✅ Free tier assigned

---

#### Test 10.2: Production Upgrade Flow (Test Payment)
**Steps:**
1. Login as free user
2. Hit agent limit
3. Click "Upgrade to Pro"
4. Use Sellar test card

**Expected Results:**
✅ Redirected to Sellar checkout
✅ Payment processes
✅ Webhook received by backend
✅ User upgraded immediately
✅ Can add unlimited agents
✅ Invoice sent to email

---

#### Test 10.3: Monitor Logs
**Steps:**
1. Check application logs
2. Check error tracking (Sentry/similar)

**Expected Results:**
✅ No critical errors
✅ All authentication events logged
✅ No sensitive data in logs
✅ Response times normal
✅ Database queries efficient

---

#### Test 10.4: Health Check
**Steps:**
1. Create endpoint: GET /api/health
2. Monitor endpoint

**Expected Results:**
✅ Returns 200 OK
✅ Includes status: "healthy"
✅ Includes version number
✅ Includes database status
✅ Includes response time

---

## FINAL CHECKLIST BEFORE LAUNCH

### Backend
- [ ] All 8 auth endpoints implemented
- [ ] All 7 agent endpoints implemented
- [ ] All 2 upgrade endpoints implemented
- [ ] Database migrations run
- [ ] JWT tokens working
- [ ] Rate limiting working
- [ ] Error handling working
- [ ] Logging working
- [ ] Email service working
- [ ] Sellar webhook working
- [ ] All tests passing
- [ ] No console errors
- [ ] No database errors

### Frontend
- [ ] All 7 auth components rendered
- [ ] All forms validate
- [ ] All redirects work
- [ ] Protected routes protect
- [ ] Token stored/cleared correctly
- [ ] Loading states working
- [ ] Error messages clear
- [ ] Mobile responsive
- [ ] All browsers work
- [ ] No console errors
- [ ] No TypeScript errors

### Database
- [ ] Users table created
- [ ] Agents table created
- [ ] Subscription changes table created
- [ ] All indexes created
- [ ] All constraints created
- [ ] Migrations documented
- [ ] Backups configured
- [ ] Connection pooling working

### Security
- [ ] HTTPS enabled
- [ ] Security headers set
- [ ] Rate limiting configured
- [ ] CORS configured
- [ ] Passwords hashed
- [ ] JWT secrets secure
- [ ] No sensitive data exposed
- [ ] SQL injection prevented
- [ ] XSS prevented
- [ ] CSRF protected

### Operations
- [ ] Error tracking enabled
- [ ] Logging configured
- [ ] Monitoring enabled
- [ ] Alerts configured
- [ ] Backups scheduled
- [ ] SSL certificates valid
- [ ] DNS configured
- [ ] Email service working
- [ ] Payment provider working
- [ ] Documentation complete

---

## SUCCESS CRITERIA

All tests must pass before publishing:

✅ 100% of Phase 1 tests pass (local)
✅ 100% of Phase 2 tests pass (staging)
✅ 100% of Phase 3 tests pass (production)
✅ No critical bugs found
✅ All security tests pass
✅ Performance acceptable
✅ Database stable
✅ Email working
✅ Payments working
✅ Team sign-off received

---

## ROLLBACK PLAN (If Issues Found)

If critical issue found after launch:

1. **Immediate**: Disable signup (set maintenance mode)
2. **5 minutes**: Identify root cause
3. **15 minutes**: Develop fix
4. **30 minutes**: Test fix on staging
5. **45 minutes**: Deploy fix to production
6. **1 hour**: Verify fix works
7. **1.5 hours**: Re-enable signup
8. **2 hours**: Post-mortem and documentation

**Recovery Time Objective (RTO)**: 2 hours
**Recovery Point Objective (RPO)**: No data loss

