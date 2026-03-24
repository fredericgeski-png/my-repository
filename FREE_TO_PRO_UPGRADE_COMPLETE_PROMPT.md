# FREE TO PRO UPGRADE SYSTEM - COMPLETE ONE-TIME CONFIGURATION PROMPT

## OBJECTIVE
Generate production-ready code for a complete free-to-pro SaaS upgrade system. Users start with Free tier (5 agents, $0/month), hit the limit on the 6th agent, and are forced to upgrade to Pro tier ($299/month for unlimited agents).

---

## SYSTEM REQUIREMENTS SPECIFICATION

### USER JOURNEY
```
User signs up → Auto-assigned Free tier (5 agents max)
User adds agents 1-5 → Works normally
User tries to add 6th agent → "Limit reached" error
Error response shows upgrade dialog → "Upgrade to Pro"
User clicks upgrade → Redirected to Sellar checkout
User pays $299/month → Sellar webhook fires
Webhook upgrades account to Pro → User can add unlimited agents
```

### TIER DEFINITIONS
- **Free Tier**: $0/month, 5 agents maximum, basic dashboard, email support
- **Pro Tier**: $299/month, unlimited agents, advanced analytics, priority support, webhooks

### INTEGRATION POINTS
- Database: PostgreSQL
- Payment: Sellar (https://sellar.io)
- Backend: Node.js/Express
- Frontend: React with TypeScript
- Authentication: JWT tokens

---

## PART 1: DATABASE SCHEMA

Generate complete PostgreSQL schema with the following requirements:

### 1. Users Table
Must track subscription information for each user:
- User ID (UUID primary key)
- Email (unique)
- Password hash (bcrypt)
- Subscription tier ('free' or 'pro', default 'free')
- Subscription status ('active', 'cancelled', 'past_due')
- Sellar customer ID (for payment linkage)
- Sellar subscription ID (for recurring billing)
- Timestamps (created_at, upgraded_at, updated_at)

### 2. Agents Table
Must track all agents owned by users:
- Agent ID (UUID primary key)
- User ID (foreign key to users)
- Agent name
- Framework (langchain, crewai, custom, etc.)
- Status (active, paused, terminated)
- Entropy score (decimal 0-1)
- Tokens consumed (integer)
- Timestamps (created_at, updated_at)

### 3. Subscription Changes Table
Must maintain audit trail of all tier changes:
- Change ID (UUID primary key)
- User ID (foreign key)
- Old tier (free or pro)
- New tier (free or pro)
- Changed by (system, user, admin)
- Reason (text explanation)
- Changed at (timestamp)

### 4. Database Constraints
- Cascade delete agents when user is deleted
- Index on user_id for agent queries
- Index on created_at for sorting
- Unique constraint on email in users table
- Write-once semantics for subscription_changes (no updates allowed)

### Output
Generate complete CREATE TABLE statements with indexes, constraints, and comments. Include migration instructions for existing databases.

---

## PART 2: BACKEND API ENDPOINTS

Generate production-ready Node.js/Express API endpoints with the following specifications:

### ENDPOINT 1: POST /api/auth/signup
**Purpose**: Register new user and automatically assign Free tier

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "securepassword"
}
```

**Response on Success (201)**:
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "subscription_tier": "free",
    "subscription_status": "active"
  },
  "message": "Welcome! You have 5 free agents to get started.",
  "token": "jwt_token_here"
}
```

**Requirements**:
- Hash password with bcrypt (10 rounds)
- Default tier must be 'free'
- Default status must be 'active'
- Generate JWT token valid for 7 days
- Return error if email already exists (409 Conflict)

### ENDPOINT 2: GET /api/agents
**Purpose**: List all agents for authenticated user with tier information

**Headers**: Authorization: Bearer JWT_TOKEN

**Response (200)**:
```json
{
  "agents": [
    {
      "id": "uuid",
      "name": "Agent 1",
      "framework": "langchain",
      "status": "active",
      "entropy_score": 0.45,
      "created_at": "2026-03-06T12:00:00Z"
    }
  ],
  "subscription": {
    "tier": "free",
    "agent_count": 3,
    "agent_limit": 5,
    "agents_remaining": 2,
    "percentage_used": 60
  }
}
```

**Requirements**:
- Require JWT authentication
- Return only agents owned by authenticated user
- Include subscription tier and limits in response
- Calculate percentage_used as (agent_count / agent_limit) * 100
- Sort by created_at DESC (newest first)

### ENDPOINT 3: POST /api/agents
**Purpose**: Create new agent with tier-based limit enforcement

**Headers**: Authorization: Bearer JWT_TOKEN

**Request Body**:
```json
{
  "name": "Research Agent",
  "framework": "langchain"
}
```

**Response on Success (201)**:
```json
{
  "agent": {
    "id": "uuid",
    "user_id": "uuid",
    "name": "Research Agent",
    "framework": "langchain",
    "status": "active",
    "created_at": "2026-03-06T12:30:00Z"
  },
  "agents_remaining": 1
}
```

**Response on Limit Exceeded (402)**:
```json
{
  "error": "agent_limit_reached",
  "message": "Free tier limited to 5 agents. Upgrade to Pro for unlimited agents.",
  "current_count": 5,
  "limit": 5,
  "tier": "free",
  "upgrade_url": "https://checkout.sellar.io/YOUR_PRO_PRODUCT_ID"
}
```

**Requirements**:
- Require JWT authentication
- Check user's current tier from database
- Count existing agents for user
- If count >= limit (5 for free, unlimited for pro), return 402 error
- If below limit, create agent and return 201
- For pro tier, always allow creation (no limit check)
- Return specific error with upgrade_url to guide user to payment

### ENDPOINT 4: GET /api/user/subscription
**Purpose**: Get detailed subscription status for frontend display

**Headers**: Authorization: Bearer JWT_TOKEN

**Response (200)**:
```json
{
  "tier": "free",
  "status": "active",
  "agent_count": 3,
  "agent_limit": 5,
  "agents_remaining": 2,
  "percentage_used": "60.0",
  "upgraded_at": null,
  "can_upgrade": true
}
```

**Requirements**:
- Require JWT authentication
- Query users table for subscription info
- Count agents for user
- Calculate agents_remaining and percentage_used
- Return null for upgraded_at if user is still on free tier
- Include can_upgrade flag (true if tier is 'free')

### ENDPOINT 5: POST /api/upgrade
**Purpose**: Initiate upgrade process and return Sellar checkout link

**Headers**: Authorization: Bearer JWT_TOKEN

**Response (200)**:
```json
{
  "checkout_url": "https://checkout.sellar.io/YOUR_PRO_PRODUCT_ID",
  "message": "Redirect to checkout to complete upgrade",
  "subscription_id": "sellar_subscription_123"
}
```

**Requirements**:
- Require JWT authentication
- Generate Sellar checkout URL using environment variable SELLAR_PRO_PRODUCT_ID
- Log upgrade intent to subscription_changes table
- Set changed_by = 'user', reason = 'Initiated upgrade from free tier'
- Return checkout URL that includes user email as prefill (if Sellar supports it)
- Do not modify user tier yet (wait for webhook confirmation)

### ENDPOINT 6: POST /api/webhook/sellar
**Purpose**: Handle Sellar payment success webhook and upgrade user account

**Headers**: 
- Content-Type: application/json
- X-Sellar-Signature: signature_hash (if Sellar provides)

**Request Body** (example Sellar webhook):
```json
{
  "type": "payment.success",
  "data": {
    "customer_id": "sellar_customer_123",
    "customer_email": "user@example.com",
    "subscription_id": "sellar_subscription_456",
    "amount": 29900,
    "currency": "USD"
  }
}
```

**Response (200)**:
```json
{
  "success": true,
  "message": "User upgraded to Pro tier"
}
```

**Requirements**:
- Do NOT require authentication (webhook from external service)
- Verify webhook signature if Sellar provides signature header
- Accept only 'payment.success' or 'subscription.created' event types
- Find user by customer_email or sellar_customer_id
- Update user table: subscription_tier = 'pro', subscription_status = 'active'
- Update user table: sellar_customer_id, sellar_subscription_id with payment info
- Set upgraded_at = NOW()
- Log change to subscription_changes table with changed_by = 'system', reason = 'Payment successful'
- Send confirmation email (implement email service integration)
- Return 200 even if user not found (to acknowledge receipt to Sellar)
- Log all webhook events for audit trail

### ENDPOINT 7: DELETE /api/agents/:agentId
**Purpose**: Delete an agent (verify ownership first)

**Headers**: Authorization: Bearer JWT_TOKEN

**Response on Success (204)**: No content

**Response on Not Found (404)**:
```json
{
  "error": "agent_not_found",
  "message": "Agent not found or you do not have permission"
}
```

**Requirements**:
- Require JWT authentication
- Verify agent belongs to authenticated user before deleting
- Delete from agents table
- Return 404 if agent doesn't exist or belongs to different user
- Return 204 on success (no body)

### GENERAL REQUIREMENTS FOR ALL ENDPOINTS

**Authentication**:
- Use JWT tokens in Authorization header
- Verify token signature and expiration
- Return 401 Unauthorized if token invalid or missing
- Return 403 Forbidden if user doesn't have permission (e.g., accessing other user's agents)

**Error Handling**:
- Return appropriate HTTP status codes (200, 201, 400, 401, 402, 403, 404, 500)
- Include error object with 'error' key and 'message' key
- Log all errors with timestamp and user ID
- Do not expose stack traces in production

**Database**:
- Use parameterized queries to prevent SQL injection
- Connection pooling for performance
- Transaction support for multi-step operations
- Automatic reconnect on connection loss

**Validation**:
- Validate email format in signup
- Validate agent name length (1-255 characters)
- Validate framework is one of: langchain, crewai, custom
- Return 400 Bad Request with field-specific errors

---

## PART 3: FRONTEND COMPONENTS

Generate production-ready React TypeScript components with Tailwind CSS styling:

### COMPONENT 1: AgentList
**Purpose**: Display list of user's agents with limit indicators

**Features**:
- Display agents in card/table format
- Show agent name, framework, status, entropy score
- Include "Add Agent" button
- Display subscription info (current/limit)
- Show progress bar if free tier
- Handle loading and error states
- Call GET /api/agents on mount
- Call POST /api/agents when user clicks "Add Agent"

**Props**: None (uses Context/Redux for auth)

**State**:
- agents: Agent[]
- subscription: Subscription
- loading: boolean
- error: string | null
- addingAgent: boolean

**Event Handlers**:
- handleAddAgent(): calls POST /api/agents
- handleDeleteAgent(agentId): calls DELETE /api/agents/:agentId
- refreshAgents(): calls GET /api/agents

**Error Handling**:
- If response status 402: show UpgradeDialog instead of error
- If other error: show error toast notification
- Retry button for failed requests

**Styling**:
- Use Tailwind CSS utility classes
- Dark theme with cyan (#00d4ff) and green (#00ff88) accents
- Responsive grid for agent cards
- Loading skeleton while fetching agents

### COMPONENT 2: UpgradeDialog
**Purpose**: Show when user hits agent limit, encourage upgrade to Pro

**Props**:
- isOpen: boolean
- onClose: () => void
- currentCount: number
- limit: number
- tier: 'free' | 'pro'

**Content**:
- Title: "Agent Limit Reached"
- Display current tier: "Free: 5 agents"
- Display pro tier: "Pro: Unlimited agents"
- Show benefits list for Pro tier
- Show ROI message: "Average user saves $X/month"
- Two buttons: "Maybe later" and "Upgrade to Pro"

**Functionality**:
- "Maybe later" button closes dialog
- "Upgrade to Pro" button:
  - Calls POST /api/upgrade
  - Receives checkout_url from response
  - Redirects window.location.href to checkout_url
  - Show loading state during API call

**Styling**:
- Modal overlay with semi-transparent dark background
- Centered dialog box with 600px max-width
- Gradient background (dark blue to darker blue)
- Cyan border around dialog
- Close button (X) in top-right corner
- Smooth animations on open/close

### COMPONENT 3: SubscriptionCard
**Purpose**: Display in dashboard showing current subscription status

**Props**:
- subscription: Subscription
- onUpgradeClick: () => void

**Content**:
- Heading: "Subscription"
- Current tier badge (Free or Pro)
- Agent quota: "3/5 agents used"
- Progress bar (only if free tier)
- Percentage text: "60% of quota used"
- Upgrade button (only if free tier)
- For Pro: "Unlimited agents" badge

**Styling**:
- Card with border and shadow
- Cyan highlight for Free tier
- Green highlight for Pro tier
- Clean typography hierarchy

### COMPONENT 4: AgentQuotaBar
**Purpose**: Show remaining agents quota at top of dashboard

**Props**:
- subscription: Subscription

**Content**:
- "Agents: 3/5" (or "Agents: 10/∞" for Pro)
- Progress bar showing usage
- Remaining count: "2 agents remaining"
- Warning text if close to limit (≤2 remaining)
- Link to upgrade if warning shown

**Styling**:
- Inline bar format
- Color-coded (green below 50%, yellow 50-80%, red 80%+)
- Smooth progress animation

### COMPONENT 5: UpgradePrompt
**Purpose**: CTA shown in multiple places to encourage upgrade

**Props**:
- userTier: 'free' | 'pro'
- context: 'dashboard' | 'agents' | 'analytics'

**Content** (varies by context):
- Dashboard: "Unlock unlimited agents with Pro tier"
- Agents: "Add more agents - upgrade to Pro"
- Analytics: "Get advanced analytics with Pro tier"
- Always includes: Current price ($0), Pro price ($299), "Upgrade" button

**Styling**:
- Banner or card format
- Gradient background with accent color
- Call-to-action button

### COMPONENT 6: UpgradeDialog Detailed Version
**Purpose**: Comprehensive upgrade modal shown when limit hit

**Features**:
- Header: "Agent Limit Reached"
- Close button (X) in corner
- Current status section:
  - "You've reached 5 agents on Free tier"
  - Shows exact limit and current count
- Tier comparison:
  - Side-by-side Free vs Pro
  - Features list with checkmarks
  - Pricing ($0 vs $299)
- ROI section:
  - "Average monthly waste: $X,XXX"
  - "With Kinetic: Save $X,XXX/month"
  - "ROI: XXXX%"
- Action buttons:
  - "Maybe later" (closes dialog)
  - "Upgrade to Pro for $299/month" (redirects to Sellar)

**Props**:
- isOpen: boolean
- onClose: () => void
- onUpgrade: () => Promise<void>
- currentCount: number
- limit: number
- estimatedMonthlySavings: number (calculated)

**State**:
- isLoading: boolean (during upgrade redirect)
- error: string | null

**Styling**:
- Full-screen overlay
- Centered 600px modal
- Gradient background
- Cyan border and accents
- Professional, clean design

### GENERAL REQUIREMENTS FOR ALL COMPONENTS

**TypeScript**:
- All props must be typed with interfaces
- Use 'strict': true in tsconfig
- No 'any' types
- Export interfaces for reuse

**Styling**:
- Use Tailwind CSS exclusively (no CSS files)
- Responsive design (mobile-first)
- Color scheme: Dark background (#0a0e27), cyan (#00d4ff), green (#00ff88)
- Consistent spacing and padding
- Smooth transitions (300ms)

**Accessibility**:
- Semantic HTML
- ARIA labels for interactive elements
- Keyboard navigation (Tab, Enter, Escape)
- Focus indicators visible
- Color not sole differentiator

**Performance**:
- Memoize components with React.memo where appropriate
- Use useCallback for event handlers
- Lazy load components if needed
- Optimize re-renders

**Error States**:
- Show error messages to users
- Provide retry buttons
- Log errors to console (dev) and error tracking (prod)
- Graceful fallbacks

**Loading States**:
- Show skeleton loaders while fetching
- Disable buttons during API calls
- Show loading spinners or text
- Prevent duplicate submissions

---

## PART 4: DASHBOARD DISPLAY - AGENTS REMAINING

Generate a comprehensive agents remaining section for the dashboard with the following requirements:

### SECTION 1: Quota Overview Card
**Purpose**: Primary display of agent quota status

**Layout**:
- Card container with border and shadow
- Title: "Agent Quota"
- Large number display showing current/limit (e.g., "3/5")
- Descriptive text: "Active Agents" and "Limit"
- Progress bar showing visual representation
- Percentage text (e.g., "60% of quota used")

**Content for Free Tier**:
```
Agent Quota
────────────
3 / 5
Active Agents    Limit

████░░░░░░ 60% of quota used

2 agents remaining
[Upgrade to Pro]
```

**Content for Pro Tier**:
```
Agent Quota
────────────
10 / ∞
Active Agents    Unlimited

✓ Unlimited agents on Pro tier

[Manage Subscription]
```

**Styling**:
- Card: border-2 border-cyan, bg-gradient
- Current count: large font (32px), cyan color
- Limit: large font (32px), gray color
- Progress bar: cyan background, animated fill
- Percentage: smaller text, gray
- Button: cyan background, hover effects

**Interactive**:
- Clicking card shows AgentList detail view
- Progress bar shows tooltip on hover with exact count
- Button directs to upgrade page

### SECTION 2: Quota Progress Bar (In-line variant)
**Purpose**: Compact progress display for top bar or sidebar

**Layout**:
```
Agents: 3/5 ████░░ (60%)
```

**Features**:
- Single-line format
- Color-coded based on usage:
  - Green: 0-50%
  - Yellow: 50-80%
  - Red: 80-100%
- Shows tooltip on hover with "X agents remaining"
- Clickable to expand AgentList
- For Pro: "Agents: ∞ (Unlimited)"

**Styling**:
- Inline display
- Smooth color transitions
- Hover effect shows full details

### SECTION 3: Quota Warning Banner (Conditional)
**Purpose**: Alert user when approaching limit

**Display Rules**:
- Show only if Free tier
- Show only if agents_remaining ≤ 2
- Dismissible (X button)
- Reappear after page refresh

**Layout**:
```
⚠️ Agent limit approaching
You have 1 agent remaining.
[Upgrade to Pro] [Dismiss]
```

**Styling**:
- Background: rgba(255, 200, 0, 0.2)
- Border-left: 4px solid #ffc800
- Text color: #ffc800
- Button: cyan background

**Behavior**:
- Click "Dismiss": hide banner for this session
- Click "Upgrade": scroll to pricing or redirect to upgrade
- Auto-dismiss after 15 seconds
- Reappear if user refreshes page

### SECTION 4: Quota Details Modal (Optional detailed view)
**Purpose**: Show comprehensive quota information

**Triggered by**: Clicking quota card or progress bar

**Content**:
- Current usage: "3 agents out of 5"
- Breakdown by status:
  - Active: 2 agents
  - Paused: 1 agent
  - Terminated: 0 agents
- Usage timeline: "Last agent added 2 hours ago"
- Pro tier benefits:
  - Unlimited agents
  - Advanced analytics
  - Priority support
  - Price: $299/month
- Action buttons:
  - "Close" (or Escape key)
  - "Upgrade to Pro" (for free tier)
  - "Manage Subscription" (for pro tier)

**Styling**:
- Modal dialog
- Cyan header
- Clean layout with sections
- Responsive (100% width on mobile)

### SECTION 5: Agent Creation Interface with Quota Check
**Purpose**: Show quota status when adding agents

**Workflow**:
1. User clicks "Add Agent" button
2. Check quota:
   - If Free tier and count >= 5:
     - Show error: "Agent limit reached"
     - Show UpgradeDialog
     - Do not create agent
   - If Free tier and count < 5:
     - Create agent normally
     - Show success: "Agent created (2 remaining)"
   - If Pro tier:
     - Create agent normally
     - Show success: "Agent created"

**UI Integration**:
- Button text: "+ Add Agent (X/5)" for free tier
- Button disabled if quota exceeded
- Toast notification on success/failure
- Loading spinner during API call

**Styling**:
- Button style matches design system
- Toast notification aligned to top-right
- Error state: red border/text
- Success state: green text

### GENERAL STYLING REQUIREMENTS

**Color Scheme**:
- Quota used: Cyan (#00d4ff)
- Quota remaining: Green (#00ff88)
- Quota full: Red (#ff4466)
- Background: Dark (#0a0e27)
- Border: Cyan (#00d4ff) with 2px width

**Typography**:
- Large numbers: 32-48px, bold
- Labels: 14-16px, regular, gray
- Descriptions: 12-14px, light gray

**Responsive**:
- Desktop: Full 300px width card
- Tablet: 280px width card
- Mobile: 100% width, stacked layout

**Animations**:
- Progress bar fill: smooth 500ms transition
- Banner slide in: 300ms from top
- Modal open: fade in 200ms
- Hover effects: 200ms transitions

---

## FINAL DELIVERABLES CHECKLIST

The complete generated code should include:

### Database
- [ ] CREATE TABLE statements for users, agents, subscription_changes
- [ ] Indexes for performance
- [ ] Constraints and foreign keys
- [ ] Migration instructions
- [ ] Seed data for testing

### Backend API
- [ ] 7 complete endpoint implementations
- [ ] Error handling middleware
- [ ] Authentication middleware
- [ ] Database connection pooling
- [ ] Input validation
- [ ] Logging setup
- [ ] Environment variable usage

### Frontend Components
- [ ] 6 React TypeScript components
- [ ] Tailwind CSS styling
- [ ] TypeScript interfaces/types
- [ ] Event handlers
- [ ] API integration with fetch
- [ ] Error boundaries
- [ ] Loading states

### Dashboard Integration
- [ ] Quota card component
- [ ] Progress bar variants
- [ ] Warning banner
- [ ] Details modal
- [ ] Agent creation flow
- [ ] Responsive design

### Testing
- [ ] Unit tests for components
- [ ] Integration tests for API endpoints
- [ ] Test data fixtures
- [ ] Manual testing checklist

### Documentation
- [ ] Setup instructions
- [ ] API endpoint documentation
- [ ] Component prop documentation
- [ ] Deployment checklist
- [ ] Troubleshooting guide

---

## DEPLOYMENT REQUIREMENTS

The generated code must be:

1. **Production-Ready**: Error handling, logging, monitoring, security
2. **Scalable**: Database indexes, connection pooling, caching
3. **Secure**: Password hashing, JWT validation, SQL injection prevention
4. **Tested**: Unit tests, integration tests, manual test cases
5. **Documented**: Clear comments, README, API docs
6. **Performant**: Optimized queries, memoized components, lazy loading
7. **Accessible**: ARIA labels, keyboard navigation, semantic HTML

---

## IMPLEMENTATION ORDER

1. **First**: Database schema (foundation for everything)
2. **Second**: Backend authentication endpoints (signup, login)
3. **Third**: Agent CRUD endpoints (create, read, delete)
4. **Fourth**: Subscription endpoints (check tier, upgrade)
5. **Fifth**: Webhook endpoint (Sellar payment integration)
6. **Sixth**: Frontend AgentList component
7. **Seventh**: Frontend UpgradeDialog component
8. **Eighth**: Dashboard display components
9. **Ninth**: Integration testing and debugging
10. **Tenth**: Deployment and monitoring

---

## SUCCESS CRITERIA

The implementation is complete and production-ready when:

✅ New user signs up and auto-receives Free tier with 5 agent limit
✅ User can add agents 1-5 without any friction
✅ User tries to add 6th agent and receives 402 error
✅ Error response includes upgrade_url
✅ Frontend displays UpgradeDialog on 402 error
✅ User clicks "Upgrade to Pro" and redirects to Sellar checkout
✅ User completes payment in Sellar
✅ Sellar sends webhook with payment.success event
✅ Backend receives webhook and upgrades user to Pro tier
✅ User is now able to add unlimited agents
✅ Dashboard displays correct quota (unlimited for Pro)
✅ All components render correctly on mobile and desktop
✅ Error handling works for network failures
✅ Loading states display during API calls
✅ TypeScript compiles with no errors
✅ All tests pass
✅ Application deploys to Vercel without errors

