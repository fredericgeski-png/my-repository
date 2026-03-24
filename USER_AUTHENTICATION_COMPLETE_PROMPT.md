# USER AUTHENTICATION SYSTEM - COMPLETE ONE-TIME CONFIGURATION PROMPT

## OBJECTIVE
Generate production-ready authentication system that requires all users to sign up/login before accessing the Kinetic application. Implement complete user authentication flow with JWT tokens, protected routes, session management, and security best practices.

---

## SYSTEM REQUIREMENTS SPECIFICATION

### AUTHENTICATION FLOW
```
User visits application
    ↓
Redirect to login page (if not authenticated)
    ↓
User can either:
  Option A: Sign up (create new account)
  Option B: Login (existing account)
    ↓
User enters email + password
    ↓
Backend validates credentials
    ↓
Backend returns JWT token (valid 7 days)
    ↓
Frontend stores JWT in localStorage/sessionStorage
    ↓
User redirected to dashboard
    ↓
All API calls include JWT token in Authorization header
    ↓
Backend validates token on every request
    ↓
If token invalid/expired: redirect to login
```

### TIER ASSIGNMENT
- New users signing up: Automatically assigned Free tier
- Free tier: 5 agents, $0/month
- Users stay logged in for 7 days (JWT expiration)
- After logout: Must login again to access app

### SECURITY REQUIREMENTS
- Password hashing with bcrypt (10 rounds minimum)
- JWT tokens with secure signature
- HTTPS only (secure cookies)
- CSRF protection on form submissions
- Rate limiting on login attempts (max 5 per 15 minutes)
- Password validation (8+ characters, mixed case, numbers)
- Secure session management
- No sensitive data in JWT payload (use secure claims only)

---

## PART 1: AUTHENTICATION BACKEND

Generate Node.js/Express authentication endpoints:

### ENDPOINT 1: POST /api/auth/signup
**Purpose**: Register new user account

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123",
  "confirmPassword": "SecurePassword123"
}
```

**Response on Success (201)**:
```json
{
  "success": true,
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "tier": "free",
    "createdAt": "2026-03-06T12:00:00Z"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 604800,
  "message": "Account created! Welcome to Kinetic. You have 5 free agents."
}
```

**Response on Error (400)**:
```json
{
  "error": "validation_error",
  "message": "Invalid email format",
  "fields": {
    "email": "Email is invalid",
    "password": "Password must be at least 8 characters"
  }
}
```

**Requirements**:
- Validate email format (RFC 5322)
- Validate password strength:
  - Minimum 8 characters
  - Must contain uppercase letter
  - Must contain lowercase letter
  - Must contain number
  - Must not contain email in password
- Check if email already exists (return 409 Conflict)
- Hash password with bcrypt (10 rounds)
- Create user in database with subscription_tier = 'free'
- Generate JWT token valid for 7 days (604800 seconds)
- Token payload includes: user_id, email, tier (no password or sensitive data)
- Log signup event (email, timestamp, IP address)

### ENDPOINT 2: POST /api/auth/login
**Purpose**: Authenticate existing user

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123"
}
```

**Response on Success (200)**:
```json
{
  "success": true,
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "tier": "free"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 604800,
  "message": "Login successful!"
}
```

**Response on Error (401)**:
```json
{
  "error": "invalid_credentials",
  "message": "Invalid email or password"
}
```

**Requirements**:
- Find user by email in database
- Return 401 if user not found (do not reveal user existence)
- Compare provided password with stored hash using bcrypt
- Return 401 if password doesn't match
- Implement rate limiting: max 5 failed attempts per 15 minutes
- After 5 failed attempts: lock account for 15 minutes
- Generate JWT token (same as signup)
- Log login event (email, timestamp, IP address, success/failure)
- Return token with 7-day expiration

### ENDPOINT 3: POST /api/auth/refresh
**Purpose**: Refresh expired JWT token

**Headers**: Authorization: Bearer JWT_TOKEN

**Response on Success (200)**:
```json
{
  "success": true,
  "token": "new_jwt_token_here",
  "expiresIn": 604800,
  "message": "Token refreshed"
}
```

**Response on Error (401)**:
```json
{
  "error": "invalid_token",
  "message": "Token is invalid or expired"
}
```

**Requirements**:
- Verify JWT signature
- Check if token is expired
- If token valid and close to expiration (within 24 hours): issue new token
- If token expired: return 401
- New token valid for 7 days from refresh time
- Log refresh event

### ENDPOINT 4: POST /api/auth/logout
**Purpose**: Logout user and invalidate token

**Headers**: Authorization: Bearer JWT_TOKEN

**Response on Success (200)**:
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

**Requirements**:
- Require JWT authentication
- Add token to blacklist (store in Redis with TTL = token expiration time)
- Clear any session cookies
- Log logout event
- Return 200

### ENDPOINT 5: GET /api/auth/me
**Purpose**: Get current authenticated user info

**Headers**: Authorization: Bearer JWT_TOKEN

**Response on Success (200)**:
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "tier": "free",
    "status": "active",
    "createdAt": "2026-03-06T12:00:00Z",
    "upgradedAt": null
  }
}
```

**Response on Error (401)**:
```json
{
  "error": "unauthorized",
  "message": "Token is invalid or expired"
}
```

**Requirements**:
- Require JWT authentication
- Query users table for full user info
- Return user object with current subscription status
- Return 401 if token invalid or user not found

### ENDPOINT 6: POST /api/auth/change-password
**Purpose**: Allow authenticated user to change password

**Headers**: Authorization: Bearer JWT_TOKEN

**Request Body**:
```json
{
  "currentPassword": "OldPassword123",
  "newPassword": "NewPassword456",
  "confirmPassword": "NewPassword456"
}
```

**Response on Success (200)**:
```json
{
  "success": true,
  "message": "Password changed successfully"
}
```

**Response on Error (401)**:
```json
{
  "error": "invalid_password",
  "message": "Current password is incorrect"
}
```

**Requirements**:
- Require JWT authentication
- Validate current password against stored hash
- Validate new password strength (same as signup)
- Hash new password with bcrypt
- Update password in database
- Invalidate all existing tokens (user must login again)
- Log password change event
- Send email notification of password change

### ENDPOINT 7: POST /api/auth/forgot-password
**Purpose**: Initiate password reset for forgot password

**Request Body**:
```json
{
  "email": "user@example.com"
}
```

**Response on Success (200)**:
```json
{
  "success": true,
  "message": "Password reset link sent to your email"
}
```

**Requirements**:
- Find user by email
- Generate secure reset token (32 random characters)
- Store reset token in database with 1-hour expiration
- Send email with reset link: https://app.kinetic.dev/reset-password?token=RESET_TOKEN
- Return 200 even if email not found (security: don't reveal user existence)
- Log password reset request

### ENDPOINT 8: POST /api/auth/reset-password
**Purpose**: Reset password using token from email

**Request Body**:
```json
{
  "token": "reset_token_from_email",
  "newPassword": "NewPassword456",
  "confirmPassword": "NewPassword456"
}
```

**Response on Success (200)**:
```json
{
  "success": true,
  "message": "Password reset successful. Please login with your new password."
}
```

**Response on Error (400)**:
```json
{
  "error": "invalid_token",
  "message": "Reset token is invalid or expired"
}
```

**Requirements**:
- Find reset token in database
- Check if token is expired
- If expired: return 400, log failed reset attempt
- Validate new password strength
- Hash new password
- Update user password in database
- Delete reset token from database
- Log successful password reset
- Send confirmation email

### GENERAL AUTHENTICATION REQUIREMENTS

**JWT Implementation**:
- Use RS256 (RSA) or HS256 (HMAC) algorithm
- Token payload includes: user_id, email, tier (minimal claims)
- Do NOT include password, subscription_id, or sensitive data
- Token expires in 7 days (604800 seconds)
- Sign with secure key (minimum 256 bits for HMAC)
- Verify signature on every request

**Password Security**:
- Hash with bcrypt, minimum 10 rounds
- Never store plain text passwords
- Compare passwords using constant-time comparison
- Enforce password complexity:
  - Minimum 8 characters
  - At least 1 uppercase letter
  - At least 1 lowercase letter
  - At least 1 number
  - At least 1 special character (optional but recommended)

**Rate Limiting**:
- Login attempts: max 5 per 15 minutes per IP
- Signup: max 3 accounts per hour per IP
- Password reset: max 3 per hour per email
- After limit exceeded: return 429 Too Many Requests

**Token Blacklist**:
- Store invalidated tokens in Redis
- TTL = remaining token lifetime
- Check blacklist on protected endpoints
- Clear expired tokens from blacklist automatically

**Logging**:
- Log all authentication events (signup, login, logout, password change)
- Include: timestamp, email, IP address, user_id, event type, success/failure
- Store logs in database or external service
- Never log passwords or sensitive data

**Error Handling**:
- Return appropriate HTTP status codes
- Do not reveal user existence (return same error for "user not found" and "wrong password")
- Log security events (failed logins, rate limit exceeded)
- Return generic error messages to client
- Include detailed error info in server logs only

---

## PART 2: FRONTEND AUTHENTICATION COMPONENTS

Generate React TypeScript authentication components:

### COMPONENT 1: LoginPage
**Purpose**: Allow users to login to existing account

**Features**:
- Email input field
- Password input field
- "Remember me" checkbox (optional)
- Login button
- "Forgot password?" link
- "Sign up" link
- Loading state during API call
- Error message display
- Form validation before submit
- Redirect to dashboard on success

**Props**: None

**State**:
- email: string
- password: string
- rememberMe: boolean
- isLoading: boolean
- error: string | null
- showPassword: boolean

**Event Handlers**:
- handleInputChange(field, value)
- handleSubmit(): calls POST /api/auth/login
- handleForgotPassword(): navigate to forgot-password page
- handleSignUp(): navigate to signup page
- togglePasswordVisibility()

**Validation**:
- Email format validation
- Password not empty
- Show validation errors inline
- Disable submit button if validation fails

**Error Handling**:
- Show error message for invalid credentials
- Show account locked message after 5 failed attempts
- Show network error messages
- Retry button for failed requests

**Styling**:
- Professional login form layout
- Centered on page
- Card container with shadow
- Cyan border and accents
- Password field with show/hide toggle
- Loading spinner during submit
- Error messages in red
- Success state (if remembered user)

**After Success**:
- Store JWT token in localStorage
- Redirect to /dashboard

### COMPONENT 2: SignupPage
**Purpose**: Allow new users to create account

**Features**:
- Email input field
- Password input field
- Confirm password field
- Password strength indicator
- Terms of service checkbox (required)
- Signup button
- "Already have account?" login link
- Real-time form validation
- Password requirements display

**Props**: None

**State**:
- email: string
- password: string
- confirmPassword: string
- agreedToTerms: boolean
- isLoading: boolean
- error: string | null
- fieldErrors: {email?, password?, confirmPassword?}
- passwordStrength: number (0-100)

**Event Handlers**:
- handleInputChange(field, value)
- handleSubmit(): calls POST /api/auth/signup
- handleLoginRedirect(): navigate to login
- calculatePasswordStrength(password): returns 0-100

**Validation**:
- Email format validation
- Password strength validation (8+ chars, mixed case, numbers)
- Passwords match validation
- Terms checkbox required
- Show validation errors inline
- Real-time password strength indicator
- Display password requirements

**Password Strength Display**:
- Show requirements list:
  - ✓ Minimum 8 characters
  - ✓ Contains uppercase letter
  - ✓ Contains lowercase letter
  - ✓ Contains number
  - ✓ Contains special character (optional)
- Visual strength meter (weak → strong)
- Color-coded: red (weak) → yellow (medium) → green (strong)

**Error Handling**:
- Show email already exists error
- Show validation errors
- Show network errors
- Retry button for failed requests

**Styling**:
- Professional signup form layout
- Centered on page
- Card container with shadow
- Cyan border and accents
- Password requirements checklist
- Password strength meter
- Loading spinner during submit
- Error messages in red
- Success message before redirect

**After Success**:
- Show success message: "Account created! Redirecting..."
- Wait 1-2 seconds
- Store JWT token
- Redirect to /dashboard

### COMPONENT 3: ProtectedRoute
**Purpose**: Wrapper component that protects routes requiring authentication

**Props**:
- children: React.ReactNode (component to render if authenticated)
- requiredTier?: 'free' | 'pro' (optional tier requirement)
- fallback?: React.ReactNode (component to show while checking auth)

**Behavior**:
- Check if JWT token exists in localStorage
- If no token: redirect to /login
- If token exists: verify token is not expired
- If token expired: redirect to /login
- If token valid: render children
- If requiredTier specified: check user tier matches
- If tier doesn't match: redirect to /upgrade

**Implementation**:
```typescript
<ProtectedRoute>
  <Dashboard />
</ProtectedRoute>
```

**Styling**:
- Loading skeleton while checking auth
- Smooth transitions during redirect

### COMPONENT 4: AuthContext/Provider
**Purpose**: Global state management for authentication

**Context Values**:
- user: User | null (current authenticated user)
- isAuthenticated: boolean (whether user is logged in)
- isLoading: boolean (whether auth is being checked)
- login(email, password): Promise<void>
- signup(email, password): Promise<void>
- logout(): Promise<void>
- updateUser(user): void (update user state)
- getToken(): string | null

**Implementation**:
- Wrap entire app in AuthProvider
- Initialize auth on app load
- Check if JWT exists in localStorage
- Validate token with backend (GET /api/auth/me)
- Set user and isAuthenticated state
- Provide login/signup/logout functions
- Handle token refresh automatically
- Auto-redirect to login if token expires

**Usage**:
```typescript
const { user, isAuthenticated, login, logout } = useAuth();
```

### COMPONENT 5: LoginForm
**Purpose**: Reusable login form component (extracted from LoginPage)

**Props**:
- onSubmit: (email, password) => Promise<void>
- isLoading: boolean
- error: string | null
- onForgotPassword: () => void
- onSignUp: () => void

**Features**:
- Email and password inputs
- Form validation
- Submit button
- Links to forgot password and signup
- Error display
- Loading state

**Styling**:
- Reusable across multiple pages
- Consistent with design system

### COMPONENT 6: PasswordResetPage
**Purpose**: Allow users to reset password using email token

**Features**:
- Read reset token from URL params (?token=...)
- New password input
- Confirm password input
- Password strength indicator
- Reset button
- Error handling
- Success message

**Props**: None (reads from URL)

**State**:
- token: string (from URL)
- password: string
- confirmPassword: string
- isLoading: boolean
- error: string | null
- success: boolean

**Event Handlers**:
- handleInputChange(field, value)
- handleSubmit(): calls POST /api/auth/reset-password
- Redirect to login on success

**Styling**:
- Professional form layout
- Password strength indicator
- Error and success messages

### COMPONENT 7: ForgotPasswordPage
**Purpose**: Initiate password reset via email

**Features**:
- Email input field
- Send reset link button
- Loading state
- Error handling
- Success message: "Check your email for reset link"
- Login link
- Resend button (max 3 times per hour)

**Props**: None

**State**:
- email: string
- isLoading: boolean
- error: string | null
- success: boolean
- remainingResends: number

**Event Handlers**:
- handleInputChange(field, value)
- handleSubmit(): calls POST /api/auth/forgot-password
- handleResend(): send reset link again (max 3 times)
- handleBackToLogin(): navigate to login

**Styling**:
- Professional form layout
- Centered on page
- Clear instructions
- Success message display

### GENERAL REQUIREMENTS FOR ALL AUTH COMPONENTS

**TypeScript**:
- All props must be typed
- Use interfaces for all objects
- No 'any' types
- Export all types/interfaces

**Styling**:
- Use Tailwind CSS exclusively
- Dark theme (#0a0e27)
- Cyan accents (#00d4ff)
- Responsive design (mobile-first)
- Consistent with dashboard design

**Accessibility**:
- Semantic HTML
- ARIA labels on inputs
- Keyboard navigation (Tab, Enter)
- Focus indicators visible
- Error messages linked to inputs
- Password visibility toggle button

**Performance**:
- Debounce API calls on form changes
- Memoize components
- Lazy load auth pages
- Cache authentication state

**Security**:
- Never store password in localStorage
- Store only JWT token
- Clear token on logout
- Implement CSRF protection
- Use secure HTTP headers
- Validate on both client and server

**Error Handling**:
- Show user-friendly error messages
- Hide sensitive error details
- Log errors to console (dev) and error tracking (prod)
- Provide retry mechanisms
- Handle network errors gracefully

---

## PART 3: ROUTING & MIDDLEWARE

Generate protected routing configuration:

### Route Protection Middleware
**Purpose**: Verify JWT token on protected routes

**Implementation**:
```
middleware/authenticate.ts:
- Extract token from Authorization header
- Verify JWT signature
- Check token expiration
- Check if token is blacklisted
- Decode token to get user_id
- Query database to get user info
- Attach user object to request
- If invalid: return 401 Unauthorized
- If expired: return 401 + suggest refresh
```

**Protected Routes**:
- GET /api/agents (requires auth)
- POST /api/agents (requires auth)
- DELETE /api/agents/:id (requires auth)
- GET /api/user/subscription (requires auth)
- POST /api/upgrade (requires auth)
- POST /api/auth/logout (requires auth)
- POST /api/auth/change-password (requires auth)
- GET /api/auth/me (requires auth)

**Public Routes**:
- POST /api/auth/signup
- POST /api/auth/login
- POST /api/auth/forgot-password
- POST /api/auth/reset-password
- POST /api/auth/refresh
- GET /login (page)
- GET /signup (page)
- GET /forgot-password (page)
- GET /reset-password (page)

### Frontend Route Configuration
**Purpose**: Prevent unauthenticated access to protected pages

**Implementation**:
```typescript
const routes = [
  // Public routes
  { path: '/login', component: LoginPage, protected: false },
  { path: '/signup', component: SignupPage, protected: false },
  { path: '/forgot-password', component: ForgotPasswordPage, protected: false },
  { path: '/reset-password', component: PasswordResetPage, protected: false },
  
  // Protected routes
  { path: '/dashboard', component: Dashboard, protected: true },
  { path: '/agents', component: AgentList, protected: true },
  { path: '/settings', component: Settings, protected: true },
  { path: '/upgrade', component: UpgradePage, protected: true },
  
  // Default redirect
  { path: '/', redirect: '/dashboard' },
  { path: '*', redirect: '/login' }
];
```

**Route Behavior**:
- Unauthenticated user visits /dashboard → redirect to /login
- Unauthenticated user visits /login → allow access
- Authenticated user visits /login → redirect to /dashboard
- Authenticated user visits /dashboard → allow access
- User token expires → redirect to /login on next action

---

## PART 4: AUTHENTICATION STATE MANAGEMENT

Generate global auth state management:

### AuthContext Implementation
**Purpose**: Manage authentication state across entire application

**State**:
```typescript
{
  user: User | null,
  isAuthenticated: boolean,
  isLoading: boolean,
  error: string | null,
  tokenExpiration: number | null
}
```

**Functions**:
```typescript
login(email: string, password: string): Promise<{user, token}>
signup(email: string, password: string): Promise<{user, token}>
logout(): Promise<void>
refreshToken(): Promise<string>
updateUser(user: Partial<User>): void
getToken(): string | null
isTokenExpired(): boolean
```

**Initialization**:
- On app load: check localStorage for JWT token
- If token exists: call GET /api/auth/me to get user info
- Set user and isAuthenticated state
- If token expired: clear from localStorage
- Set up auto-refresh timer (refresh 1 hour before expiration)

**Token Management**:
- Store JWT in localStorage
- Include in Authorization header for all API calls
- Automatically refresh before expiration
- Clear on logout
- Clear if 401 response received

**Auto-Refresh Implementation**:
- Calculate time until token expires
- If expires in > 1 hour: do nothing
- If expires in < 1 hour: schedule refresh
- Before refresh: call POST /api/auth/refresh
- Get new token and update localStorage
- Reset refresh timer

---

## PART 5: API CLIENT WITH AUTH

Generate HTTP client with automatic token injection:

### API Client Implementation
**Purpose**: Make API calls with automatic JWT token injection

**Features**:
- Automatically inject JWT token in Authorization header
- Automatic token refresh on 401 response
- Retry failed requests after token refresh
- Handle 403 Forbidden (permission denied)
- Handle 402 Payment Required (quota exceeded)
- Log all API calls (dev mode)
- Type-safe API methods

**Example Usage**:
```typescript
const { user, error } = await api.get('/api/agents');
const { agent } = await api.post('/api/agents', { name: 'Agent 1' });
const { message } = await api.delete(`/api/agents/${id}`);
```

**Error Handling**:
- 401 Unauthorized: refresh token, retry request, if still fails redirect to login
- 403 Forbidden: show permission denied error
- 402 Payment Required: show upgrade dialog
- 404 Not Found: show not found error
- 500 Server Error: show server error message
- Network error: show network error, provide retry button

---

## PART 6: DATABASE USER TABLE

Generate PostgreSQL users table schema:

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  subscription_tier VARCHAR(50) DEFAULT 'free',
  subscription_status VARCHAR(50) DEFAULT 'active',
  sellar_customer_id VARCHAR(255),
  sellar_subscription_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  upgraded_at TIMESTAMP,
  last_login_at TIMESTAMP,
  login_attempt_count INTEGER DEFAULT 0,
  login_attempt_reset_at TIMESTAMP,
  account_locked_until TIMESTAMP,
  updated_at TIMESTAMP DEFAULT NOW(),
  
  CONSTRAINT password_length CHECK (LENGTH(password_hash) > 0),
  CONSTRAINT valid_tier CHECK (subscription_tier IN ('free', 'pro', 'enterprise')),
  CONSTRAINT valid_status CHECK (subscription_status IN ('active', 'cancelled', 'past_due'))
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_created_at ON users(created_at);
```

**Additional Tables**:

```sql
-- Store password reset tokens
CREATE TABLE password_resets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token VARCHAR(255) UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  
  CONSTRAINT token_not_empty CHECK (LENGTH(token) > 0)
);

CREATE INDEX idx_password_resets_token ON password_resets(token);
CREATE INDEX idx_password_resets_expires_at ON password_resets(expires_at);

-- Store authentication logs
CREATE TABLE auth_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  email VARCHAR(255),
  event_type VARCHAR(50) NOT NULL,
  success BOOLEAN DEFAULT false,
  ip_address VARCHAR(45),
  user_agent TEXT,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  
  CONSTRAINT valid_event CHECK (event_type IN ('signup', 'login', 'logout', 'password_change', 'password_reset', 'refresh_token'))
);

CREATE INDEX idx_auth_logs_user_id ON auth_logs(user_id);
CREATE INDEX idx_auth_logs_email ON auth_logs(email);
CREATE INDEX idx_auth_logs_created_at ON auth_logs(created_at);
```

---

## PART 7: SECURITY HEADERS & CONFIGURATION

Generate security configuration:

### Express Security Headers
**Implement in middleware**:
- Content-Security-Policy: Prevent XSS attacks
- X-Content-Type-Options: nosniff
- X-Frame-Options: DENY
- X-XSS-Protection: 1; mode=block
- Strict-Transport-Security: HTTPS only
- Referrer-Policy: strict-origin-when-cross-origin

### CORS Configuration
**Allow requests from**:
- Frontend origin (https://your-app.vercel.app)
- localhost:3000 (development)
- Allow credentials (for cookies)

### Session Security
- Secure cookies (HTTPS only)
- HttpOnly flag (prevent JavaScript access)
- SameSite=Strict (CSRF protection)
- 7-day expiration

---

## FINAL DELIVERABLES CHECKLIST

The complete authentication system should include:

### Backend
- [ ] 8 authentication endpoints (signup, login, logout, refresh, me, change password, forgot password, reset password)
- [ ] Authentication middleware
- [ ] Password hashing with bcrypt
- [ ] JWT token generation and validation
- [ ] Rate limiting implementation
- [ ] Token blacklist (Redis)
- [ ] Email sending for password reset
- [ ] Authentication logging
- [ ] Security headers
- [ ] Error handling

### Frontend
- [ ] LoginPage component
- [ ] SignupPage component
- [ ] ProtectedRoute component
- [ ] AuthContext/Provider
- [ ] API client with token injection
- [ ] LoginForm component
- [ ] PasswordResetPage component
- [ ] ForgotPasswordPage component
- [ ] Form validation
- [ ] Error handling
- [ ] Loading states

### Database
- [ ] Users table with constraints
- [ ] Password resets table
- [ ] Authentication logs table
- [ ] Indexes for performance
- [ ] Migration scripts

### Configuration
- [ ] Route protection middleware
- [ ] Route configuration
- [ ] Environment variables (.env)
- [ ] Security headers
- [ ] CORS configuration
- [ ] Session configuration

### Documentation
- [ ] Setup instructions
- [ ] API endpoint documentation
- [ ] Component documentation
- [ ] Security best practices
- [ ] Deployment checklist
- [ ] Troubleshooting guide

---

## SUCCESS CRITERIA

The authentication system is complete and production-ready when:

✅ User can sign up with email and password
✅ New user automatically gets Free tier
✅ User can login with email and password
✅ JWT token is generated and stored
✅ Protected routes redirect unauthenticated users to login
✅ Authenticated users can access dashboard
✅ Logout clears token and redirects to login
✅ Token refresh works automatically
✅ Password reset email works
✅ Password change works
✅ Rate limiting prevents brute force attacks
✅ Authentication logs are recorded
✅ Security headers are set correctly
✅ CORS allows frontend requests
✅ No sensitive data exposed in errors
✅ All validation works on client and server
✅ Application is secure against common attacks (XSS, CSRF, SQL injection)

---

## DEPLOYMENT CHECKLIST

Before deploying to production:

- [ ] All environment variables configured (.env.production)
- [ ] Database migrations run on production database
- [ ] JWT secret key is secure (256+ bits)
- [ ] Password hashing rounds set to 10+
- [ ] Email service configured for password reset
- [ ] Redis configured for token blacklist
- [ ] HTTPS enabled
- [ ] Security headers tested
- [ ] Rate limiting configured
- [ ] Authentication logging enabled
- [ ] Error tracking (Sentry or similar) configured
- [ ] All tests passing
- [ ] Load testing completed
- [ ] Security audit passed

