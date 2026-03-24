# REPLIT FREE TIER - COMPLETE SETUP & TESTING PROMPT

## OBJECTIVE
Deploy Kinetic (authentication + free-to-pro upgrade system) to Replit free tier, run all Phase 1 & 2 tests locally, identify and fix all bugs before publishing to production on Vercel.

---

## WHY REPLIT FOR TESTING?

✅ **Free**: Completely free tier available
✅ **Fast Deploy**: 1-click deploy from Replit
✅ **Staging Ready**: Perfect testing environment
✅ **Full Stack**: Supports Node.js, React, PostgreSQL
✅ **Database Included**: PostgreSQL included in free tier
✅ **Team Collaboration**: Share link with team
✅ **Version Control**: Built-in Git
✅ **Easy Debugging**: Built-in debugger and console
✅ **No Credit Card**: Free forever (with limits)

---

## REPLIT FREE TIER LIMITATIONS (Important!)

| Feature | Free Tier | Notes |
|---------|-----------|-------|
| CPU | 0.25 vCPU | Shared, may be slow |
| RAM | 512 MB | Limited, may hit limits |
| Database | 1 PostgreSQL DB | Plenty for testing |
| Storage | 5 GB | Enough for app |
| Bandwidth | Unlimited | Good for testing |
| Deployments | Unlimited | Can redeploy anytime |
| Network | Outbound only | Can reach Sellar, email services |
| Build Time | Limited | May timeout on large builds |
| Uptime | 24/7 | Reliable for testing |
| Custom Domain | No | Use Replit subdomain |
| Always-On | No | Sleeps after 1 hour inactivity |

**Bottom Line**: Perfect for testing. Not suitable for production (will sleep). Use Vercel for production.

---

## PART 1: REPLIT PROJECT SETUP

### Step 1: Create Replit Project

1. Go to https://replit.com
2. Click "Create" → "+ New Replit"
3. Select "Import from GitHub"
4. Paste GitHub repo URL (if you have one) OR select "Node.js" template
5. Name project: "kinetic-testing"
6. Click "Create Replit"

**After creation:**
✅ Replit opens with code editor
✅ Terminal at bottom
✅ File browser on left

### Step 2: Project Structure

Create this folder structure:
```
kinetic-testing/
├── backend/
│   ├── src/
│   │   ├── server.js
│   │   ├── db.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   └── errorHandler.js
│   │   └── routes/
│   │       ├── auth.js
│   │       ├── agents.js
│   │       └── upgrade.js
│   ├── package.json
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── index.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── SignupPage.jsx
│   │   │   └── Dashboard.jsx
│   │   └── components/
│   │       ├── ProtectedRoute.jsx
│   │       └── UpgradeDialog.jsx
│   ├── package.json
│   └── .env
├── package.json
└── .gitignore
```

### Step 3: Root package.json

Create `package.json` in root directory:

```json
{
  "name": "kinetic-testing",
  "version": "1.0.0",
  "description": "Kinetic - AI Agent Loop Detection & Kill Switch",
  "main": "backend/src/server.js",
  "scripts": {
    "start": "concurrently \"npm run server\" \"npm run client\"",
    "server": "cd backend && node src/server.js",
    "client": "cd frontend && npm start",
    "test:phase1": "npm run test:auth && npm run test:free-tier && npm run test:upgrade",
    "test:phase2": "npm run test:staging",
    "dev": "concurrently \"npm run server\" \"npm run client\""
  },
  "devDependencies": {
    "concurrently": "^8.2.0"
  }
}
```

### Step 4: Install Dependencies

In Replit terminal:
```bash
# Install root dependencies
npm install concurrently

# Backend dependencies
cd backend
npm install express cors bcryptjs jsonwebtoken dotenv pg uuid

# Frontend dependencies
cd ../frontend
npm install react react-dom tailwindcss axios zustand

# Return to root
cd ..
```

---

## PART 2: BACKEND SETUP ON REPLIT

### Step 1: Backend Environment (.env)

Create `backend/.env`:
```
# Database (Replit PostgreSQL)
DATABASE_URL=postgresql://username:password@localhost:5432/kinetic_test

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_min_32_chars_12345678
JWT_EXPIRATION=604800

# Server
PORT=5000
NODE_ENV=development

# Sellar (Staging)
SELLAR_PRO_PRODUCT_ID=your_staging_product_id
SELLAR_WEBHOOK_SECRET=your_staging_webhook_secret

# Email (Staging - use SendGrid or similar)
SENDGRID_API_KEY=your_sendgrid_key

# CORS
CORS_ORIGIN=http://localhost:3000

# Redis (Optional, skip for free tier testing)
REDIS_URL=
```

### Step 2: Get Replit PostgreSQL Connection

In Replit:
1. Click "Tools" → "Database"
2. Click "PostgreSQL" → "Create Database"
3. Replit generates DATABASE_URL automatically
4. Copy to `.env` file

**Note**: Replit provides free PostgreSQL with 256 MB storage. Perfect for testing.

### Step 3: Backend Server (server.js)

Create `backend/src/server.js`:

```javascript
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const db = require('./db');
const authRoutes = require('./routes/auth');
const agentRoutes = require('./routes/agents');
const upgradeRoutes = require('./routes/upgrade');
const authenticate = require('./middleware/auth');

const app = express();

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN,
  credentials: true
}));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/agents', authenticate, agentRoutes);
app.use('/api/upgrade', authenticate, upgradeRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'healthy',
    timestamp: new Date(),
    environment: process.env.NODE_ENV
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.error || 'server_error',
    message: err.message || 'Internal server error'
  });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`📊 Database: ${process.env.NODE_ENV}`);
  console.log(`🔐 JWT expiration: ${process.env.JWT_EXPIRATION}s`);
});
```

### Step 4: Database Connection (db.js)

Create `backend/src/db.js`:

```javascript
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

// Initialize database
async function initializeDatabase() {
  try {
    const result = await pool.query('SELECT 1');
    console.log('✅ Database connected');
    
    // Create tables
    await createTables();
  } catch (err) {
    console.error('❌ Database connection failed:', err);
    process.exit(1);
  }
}

async function createTables() {
  const queries = [
    // Users table
    `CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      subscription_tier VARCHAR(50) DEFAULT 'free',
      subscription_status VARCHAR(50) DEFAULT 'active',
      sellar_customer_id VARCHAR(255),
      sellar_subscription_id VARCHAR(255),
      created_at TIMESTAMP DEFAULT NOW(),
      upgraded_at TIMESTAMP,
      updated_at TIMESTAMP DEFAULT NOW(),
      CONSTRAINT valid_tier CHECK (subscription_tier IN ('free', 'pro'))
    )`,
    
    // Agents table
    `CREATE TABLE IF NOT EXISTS agents (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name VARCHAR(255) NOT NULL,
      framework VARCHAR(100) DEFAULT 'custom',
      status VARCHAR(50) DEFAULT 'active',
      entropy_score DECIMAL(3, 2) DEFAULT 0.0,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )`,
    
    // Subscription changes table
    `CREATE TABLE IF NOT EXISTS subscription_changes (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      old_tier VARCHAR(50),
      new_tier VARCHAR(50),
      changed_by VARCHAR(255),
      reason TEXT,
      changed_at TIMESTAMP DEFAULT NOW()
    )`,
    
    // Auth logs table
    `CREATE TABLE IF NOT EXISTS auth_logs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID REFERENCES users(id) ON DELETE SET NULL,
      email VARCHAR(255),
      event_type VARCHAR(50) NOT NULL,
      success BOOLEAN DEFAULT false,
      error_message TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    )`
  ];
  
  for (const query of queries) {
    try {
      await pool.query(query);
    } catch (err) {
      // Table might already exist, that's ok
      if (!err.message.includes('already exists')) {
        throw err;
      }
    }
  }
  
  // Create indexes
  const indexQueries = [
    `CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)`,
    `CREATE INDEX IF NOT EXISTS idx_agents_user_id ON agents(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_auth_logs_email ON auth_logs(email)`
  ];
  
  for (const query of indexQueries) {
    try {
      await pool.query(query);
    } catch (err) {
      console.error('Index creation error (may already exist):', err.message);
    }
  }
  
  console.log('✅ Database tables initialized');
}

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
  initializeDatabase
};

// Initialize on load
initializeDatabase();
```

### Step 5: Authentication Middleware (middleware/auth.js)

Create `backend/src/middleware/auth.js`:

```javascript
const jwt = require('jsonwebtoken');

const authenticate = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({
        error: 'unauthorized',
        message: 'No token provided'
      });
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'token_expired',
        message: 'Token expired'
      });
    }
    
    res.status(401).json({
      error: 'invalid_token',
      message: 'Invalid token'
    });
  }
};

module.exports = authenticate;
```

### Step 6: Authentication Routes (routes/auth.js)

Create `backend/src/routes/auth.js`:

```javascript
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');

const router = express.Router();

// POST /api/auth/signup
router.post('/signup', async (req, res) => {
  try {
    const { email, password, confirmPassword } = req.body;
    
    // Validation
    if (!email || !password) {
      return res.status(400).json({
        error: 'validation_error',
        message: 'Email and password required'
      });
    }
    
    if (password !== confirmPassword) {
      return res.status(400).json({
        error: 'validation_error',
        message: 'Passwords do not match'
      });
    }
    
    if (password.length < 8) {
      return res.status(400).json({
        error: 'validation_error',
        message: 'Password must be at least 8 characters'
      });
    }
    
    // Check if email exists
    const existingUser = await db.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );
    
    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        error: 'email_exists',
        message: 'Email already exists'
      });
    }
    
    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);
    
    // Create user
    const userId = uuidv4();
    const user = await db.query(
      `INSERT INTO users (id, email, password_hash, subscription_tier) 
       VALUES ($1, $2, $3, $4) 
       RETURNING id, email, subscription_tier, created_at`,
      [userId, email, passwordHash, 'free']
    );
    
    // Generate token
    const token = jwt.sign(
      { user_id: user.rows[0].id, email: user.rows[0].email, tier: 'free' },
      process.env.JWT_SECRET,
      { expiresIn: parseInt(process.env.JWT_EXPIRATION) }
    );
    
    // Log signup
    await db.query(
      `INSERT INTO auth_logs (email, event_type, success) 
       VALUES ($1, $2, $3)`,
      [email, 'signup', true]
    );
    
    res.status(201).json({
      success: true,
      user: user.rows[0],
      token,
      expiresIn: parseInt(process.env.JWT_EXPIRATION),
      message: 'Account created! Welcome to Kinetic.'
    });
  } catch (err) {
    console.error('Signup error:', err);
    
    await db.query(
      `INSERT INTO auth_logs (email, event_type, success, error_message) 
       VALUES ($1, $2, $3, $4)`,
      [req.body.email, 'signup', false, err.message]
    );
    
    res.status(500).json({
      error: 'signup_error',
      message: 'Signup failed'
    });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({
        error: 'validation_error',
        message: 'Email and password required'
      });
    }
    
    // Find user
    const userResult = await db.query(
      'SELECT id, email, password_hash, subscription_tier FROM users WHERE email = $1',
      [email]
    );
    
    if (userResult.rows.length === 0) {
      await db.query(
        `INSERT INTO auth_logs (email, event_type, success, error_message) 
         VALUES ($1, $2, $3, $4)`,
        [email, 'login', false, 'User not found']
      );
      
      return res.status(401).json({
        error: 'invalid_credentials',
        message: 'Invalid email or password'
      });
    }
    
    const user = userResult.rows[0];
    
    // Check password
    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    
    if (!passwordMatch) {
      await db.query(
        `INSERT INTO auth_logs (email, event_type, success, error_message) 
         VALUES ($1, $2, $3, $4)`,
        [email, 'login', false, 'Wrong password']
      );
      
      return res.status(401).json({
        error: 'invalid_credentials',
        message: 'Invalid email or password'
      });
    }
    
    // Generate token
    const token = jwt.sign(
      { user_id: user.id, email: user.email, tier: user.subscription_tier },
      process.env.JWT_SECRET,
      { expiresIn: parseInt(process.env.JWT_EXPIRATION) }
    );
    
    // Log successful login
    await db.query(
      `INSERT INTO auth_logs (email, event_type, success) 
       VALUES ($1, $2, $3)`,
      [email, 'login', true]
    );
    
    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        tier: user.subscription_tier
      },
      token,
      expiresIn: parseInt(process.env.JWT_EXPIRATION),
      message: 'Login successful'
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({
      error: 'login_error',
      message: 'Login failed'
    });
  }
});

// GET /api/auth/me
router.get('/me', require('../middleware/auth'), async (req, res) => {
  try {
    const userResult = await db.query(
      'SELECT id, email, subscription_tier, created_at, upgraded_at FROM users WHERE id = $1',
      [req.user.user_id]
    );
    
    if (userResult.rows.length === 0) {
      return res.status(404).json({
        error: 'user_not_found',
        message: 'User not found'
      });
    }
    
    res.json({
      user: userResult.rows[0]
    });
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({
      error: 'get_user_error',
      message: 'Failed to get user'
    });
  }
});

module.exports = router;
```

### Step 7: Agents Routes (routes/agents.js)

Create `backend/src/routes/agents.js`:

```javascript
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');

const router = express.Router();

// GET /api/agents
router.get('/', async (req, res) => {
  try {
    const agents = await db.query(
      'SELECT id, name, framework, status, entropy_score, created_at FROM agents WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.user_id]
    );
    
    const userResult = await db.query(
      'SELECT subscription_tier FROM users WHERE id = $1',
      [req.user.user_id]
    );
    
    const tier = userResult.rows[0].subscription_tier;
    const agentCount = agents.rows.length;
    const agentLimit = tier === 'pro' ? null : 5;
    
    res.json({
      agents: agents.rows,
      subscription: {
        tier,
        agent_count: agentCount,
        agent_limit: agentLimit,
        agents_remaining: agentLimit ? agentLimit - agentCount : null,
        percentage_used: agentLimit ? ((agentCount / agentLimit) * 100).toFixed(1) : null
      }
    });
  } catch (err) {
    console.error('Get agents error:', err);
    res.status(500).json({
      error: 'get_agents_error',
      message: 'Failed to get agents'
    });
  }
});

// POST /api/agents
router.post('/', async (req, res) => {
  try {
    const { name, framework } = req.body;
    
    if (!name) {
      return res.status(400).json({
        error: 'validation_error',
        message: 'Agent name required'
      });
    }
    
    // Check user tier and agent count
    const userResult = await db.query(
      'SELECT subscription_tier FROM users WHERE id = $1',
      [req.user.user_id]
    );
    
    const tier = userResult.rows[0].subscription_tier;
    
    const countResult = await db.query(
      'SELECT COUNT(*) FROM agents WHERE user_id = $1',
      [req.user.user_id]
    );
    
    const agentCount = parseInt(countResult.rows[0].count);
    
    // Check limit
    if (tier === 'free' && agentCount >= 5) {
      return res.status(402).json({
        error: 'agent_limit_reached',
        message: 'Free tier limited to 5 agents. Upgrade to Pro for unlimited.',
        current_count: agentCount,
        limit: 5,
        tier: 'free',
        upgrade_url: process.env.SELLAR_CHECKOUT_URL
      });
    }
    
    // Create agent
    const agentId = uuidv4();
    const agent = await db.query(
      `INSERT INTO agents (id, user_id, name, framework, status) 
       VALUES ($1, $2, $3, $4, $5) 
       RETURNING id, name, framework, status, entropy_score, created_at`,
      [agentId, req.user.user_id, name, framework || 'custom', 'active']
    );
    
    res.status(201).json({
      agent: agent.rows[0],
      agents_remaining: tier === 'free' ? 5 - (agentCount + 1) : null
    });
  } catch (err) {
    console.error('Create agent error:', err);
    res.status(500).json({
      error: 'create_agent_error',
      message: 'Failed to create agent'
    });
  }
});

// DELETE /api/agents/:id
router.delete('/:id', async (req, res) => {
  try {
    const agentId = req.params.id;
    
    // Verify ownership
    const agentResult = await db.query(
      'SELECT user_id FROM agents WHERE id = $1',
      [agentId]
    );
    
    if (agentResult.rows.length === 0 || agentResult.rows[0].user_id !== req.user.user_id) {
      return res.status(404).json({
        error: 'agent_not_found',
        message: 'Agent not found or you do not have permission'
      });
    }
    
    await db.query('DELETE FROM agents WHERE id = $1', [agentId]);
    
    res.status(204).send();
  } catch (err) {
    console.error('Delete agent error:', err);
    res.status(500).json({
      error: 'delete_agent_error',
      message: 'Failed to delete agent'
    });
  }
});

// GET /api/agents/subscription
router.get('/subscription', async (req, res) => {
  try {
    const userResult = await db.query(
      'SELECT subscription_tier FROM users WHERE id = $1',
      [req.user.user_id]
    );
    
    const countResult = await db.query(
      'SELECT COUNT(*) FROM agents WHERE user_id = $1',
      [req.user.user_id]
    );
    
    const tier = userResult.rows[0].subscription_tier;
    const agentCount = parseInt(countResult.rows[0].count);
    const agentLimit = tier === 'pro' ? null : 5;
    
    res.json({
      tier,
      agent_count: agentCount,
      agent_limit: agentLimit,
      agents_remaining: agentLimit ? agentLimit - agentCount : null,
      percentage_used: agentLimit ? ((agentCount / agentLimit) * 100).toFixed(1) : null
    });
  } catch (err) {
    console.error('Get subscription error:', err);
    res.status(500).json({
      error: 'get_subscription_error',
      message: 'Failed to get subscription'
    });
  }
});

module.exports = router;
```

### Step 8: Upgrade Routes (routes/upgrade.js)

Create `backend/src/routes/upgrade.js`:

```javascript
const express = require('express');
const db = require('../db');

const router = express.Router();

// POST /api/upgrade
router.post('/', async (req, res) => {
  try {
    const userId = req.user.user_id;
    
    // Log upgrade intent
    await db.query(
      `INSERT INTO subscription_changes (user_id, old_tier, new_tier, changed_by, reason) 
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, 'free', 'pro', 'user', 'Initiated upgrade from free tier']
    );
    
    // Return Sellar checkout URL
    const checkoutUrl = `https://checkout.sellar.io/${process.env.SELLAR_PRO_PRODUCT_ID}`;
    
    res.json({
      checkout_url: checkoutUrl,
      message: 'Redirect to checkout to complete upgrade'
    });
  } catch (err) {
    console.error('Upgrade error:', err);
    res.status(500).json({
      error: 'upgrade_error',
      message: 'Failed to initiate upgrade'
    });
  }
});

// POST /api/webhook/sellar (simulate payment)
router.post('/webhook/sellar', async (req, res) => {
  try {
    const { type, data } = req.body;
    
    if (type !== 'payment.success') {
      return res.json({ success: false });
    }
    
    const userEmail = data.customer_email;
    
    // Find user by email
    const userResult = await db.query(
      'SELECT id FROM users WHERE email = $1',
      [userEmail]
    );
    
    if (userResult.rows.length === 0) {
      console.log('User not found for upgrade:', userEmail);
      return res.status(200).json({ success: true });
    }
    
    const userId = userResult.rows[0].id;
    
    // Upgrade user
    await db.query(
      `UPDATE users SET subscription_tier = $1, subscription_status = $2, upgraded_at = NOW() 
       WHERE id = $3`,
      ['pro', 'active', userId]
    );
    
    // Log upgrade
    await db.query(
      `INSERT INTO subscription_changes (user_id, old_tier, new_tier, changed_by, reason) 
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, 'free', 'pro', 'system', 'Payment successful on Sellar']
    );
    
    console.log('✅ User upgraded:', userEmail);
    
    res.json({ success: true, message: 'User upgraded to Pro tier' });
  } catch (err) {
    console.error('Webhook error:', err);
    res.status(200).json({ success: true });
  }
});

module.exports = router;
```

---

## PART 3: FRONTEND SETUP ON REPLIT

### Step 1: Frontend Environment (.env)

Create `frontend/.env`:
```
VITE_API_URL=http://localhost:5000
VITE_APP_NAME=Kinetic Testing
```

### Step 2: Frontend Main App (src/App.jsx)

Create `frontend/src/App.jsx`:

```jsx
import { useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import Dashboard from './pages/Dashboard';

function App() {
  const [currentPage, setCurrentPage] = useState('login');
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/me`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (res.ok) {
            const data = await res.json();
            setUser(data.user);
            setCurrentPage('dashboard');
          } else {
            localStorage.removeItem('token');
            setCurrentPage('login');
          }
        } catch (err) {
          console.error('Auth check failed:', err);
          setCurrentPage('login');
        }
      }
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  if (isLoading) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800">
      {currentPage === 'login' && (
        <LoginPage 
          onSuccess={(u) => {
            setUser(u);
            setCurrentPage('dashboard');
          }}
          onSignup={() => setCurrentPage('signup')}
        />
      )}
      {currentPage === 'signup' && (
        <SignupPage 
          onSuccess={(u) => {
            setUser(u);
            setCurrentPage('dashboard');
          }}
          onLogin={() => setCurrentPage('login')}
        />
      )}
      {currentPage === 'dashboard' && user && (
        <Dashboard 
          user={user}
          onLogout={() => {
            setUser(null);
            setCurrentPage('login');
            localStorage.removeItem('token');
          }}
        />
      )}
    </div>
  );
}

export default App;
```

### Step 3: Authentication Context (context/AuthContext.jsx)

Create `frontend/src/context/AuthContext.jsx`:

```jsx
import { createContext, useContext, useState } from 'react';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const login = async (email, password) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      localStorage.setItem('token', data.token);
      setUser(data.user);
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (email, password, confirmPassword) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, confirmPassword })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      localStorage.setItem('token', data.token);
      setUser(data.user);
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, error, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
```

### Step 4: Login Page (pages/LoginPage.jsx)

Create `frontend/src/pages/LoginPage.jsx`:

```jsx
import { useState } from 'react';

export default function LoginPage({ onSuccess, onSignup }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      localStorage.setItem('token', data.token);
      onSuccess(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="bg-slate-800 p-8 rounded-lg border-2 border-cyan-500 w-96">
        <h1 className="text-2xl font-bold text-cyan-400 mb-6">Kinetic Login</h1>
        
        {error && <div className="bg-red-500 text-white p-3 rounded mb-4">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-gray-300 mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 bg-slate-700 border border-gray-600 rounded text-white"
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-gray-300 mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 bg-slate-700 border border-gray-600 rounded text-white"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-cyan-500 hover:bg-cyan-600 text-black font-bold py-2 rounded mb-4"
          >
            {isLoading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <button
          onClick={onSignup}
          className="w-full text-cyan-400 hover:text-cyan-300"
        >
          Don't have account? Sign up
        </button>
      </div>
    </div>
  );
}
```

### Step 5: Signup Page (pages/SignupPage.jsx)

Create `frontend/src/pages/SignupPage.jsx`:

```jsx
import { useState } from 'react';

export default function SignupPage({ onSuccess, onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    if (!agreedToTerms) {
      setError('You must agree to terms');
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, confirmPassword })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      localStorage.setItem('token', data.token);
      onSuccess(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="bg-slate-800 p-8 rounded-lg border-2 border-cyan-500 w-96">
        <h1 className="text-2xl font-bold text-cyan-400 mb-6">Kinetic Sign Up</h1>
        
        {error && <div className="bg-red-500 text-white p-3 rounded mb-4">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-gray-300 mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 bg-slate-700 border border-gray-600 rounded text-white"
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-gray-300 mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 bg-slate-700 border border-gray-600 rounded text-white"
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-gray-300 mb-2">Confirm Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-2 bg-slate-700 border border-gray-600 rounded text-white"
              required
            />
          </div>

          <div className="mb-4 flex items-center">
            <input
              type="checkbox"
              checked={agreedToTerms}
              onChange={(e) => setAgreedToTerms(e.target.checked)}
              className="mr-2"
            />
            <label className="text-gray-300">I agree to terms</label>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-cyan-500 hover:bg-cyan-600 text-black font-bold py-2 rounded mb-4"
          >
            {isLoading ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>

        <button
          onClick={onLogin}
          className="w-full text-cyan-400 hover:text-cyan-300"
        >
          Already have account? Login
        </button>
      </div>
    </div>
  );
}
```

### Step 6: Dashboard (pages/Dashboard.jsx)

Create `frontend/src/pages/Dashboard.jsx`:

```jsx
import { useState, useEffect } from 'react';

export default function Dashboard({ user, onLogout }) {
  const [agents, setAgents] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [newAgentName, setNewAgentName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);

  useEffect(() => {
    fetchAgents();
  }, []);

  const fetchAgents = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/agents`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setAgents(data.agents);
      setSubscription(data.subscription);
    } catch (err) {
      console.error('Fetch agents error:', err);
    }
  };

  const handleAddAgent = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/agents`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name: newAgentName, framework: 'custom' })
      });

      const data = await res.json();

      if (res.status === 402) {
        setShowUpgradeDialog(true);
        return;
      }

      if (!res.ok) throw new Error(data.message);

      setNewAgentName('');
      fetchAgents();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAgent = async (agentId) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/agents/${agentId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchAgents();
      }
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  if (!subscription) return <div>Loading...</div>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-white p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-cyan-400">Kinetic Dashboard</h1>
          <div className="flex gap-4">
            <span className="text-gray-300">{user.email}</span>
            <button
              onClick={onLogout}
              className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Quota Card */}
        <div className="bg-slate-800 border-2 border-cyan-500 rounded-lg p-6 mb-8">
          <h2 className="text-xl font-bold text-cyan-400 mb-4">Agent Quota</h2>
          <div className="flex justify-between items-center mb-4">
            <span className="text-4xl font-bold">{subscription.agent_count}/{subscription.agent_limit || '∞'}</span>
            <span className="text-gray-300">{subscription.tier === 'free' ? 'Free Tier' : 'Pro Tier'}</span>
          </div>
          {subscription.tier === 'free' && subscription.agent_limit && (
            <div className="mb-4">
              <div className="bg-slate-700 rounded-full h-4 overflow-hidden">
                <div
                  className="bg-cyan-500 h-4 transition-all"
                  style={{ width: `${subscription.percentage_used}%` }}
                />
              </div>
              <p className="text-gray-300 mt-2">{subscription.percentage_used}% used</p>
            </div>
          )}
        </div>

        {/* Add Agent Form */}
        <form onSubmit={handleAddAgent} className="bg-slate-800 border-2 border-cyan-500 rounded-lg p-6 mb-8">
          <h2 className="text-xl font-bold text-cyan-400 mb-4">Add Agent</h2>
          {error && <div className="bg-red-500 text-white p-3 rounded mb-4">{error}</div>}
          <div className="flex gap-4">
            <input
              type="text"
              value={newAgentName}
              onChange={(e) => setNewAgentName(e.target.value)}
              placeholder="Agent name"
              className="flex-1 px-4 py-2 bg-slate-700 border border-gray-600 rounded text-white"
              required
            />
            <button
              type="submit"
              disabled={isLoading || (subscription.tier === 'free' && subscription.agent_count >= subscription.agent_limit)}
              className="bg-cyan-500 hover:bg-cyan-600 disabled:bg-gray-600 px-6 py-2 rounded font-bold text-black"
            >
              {isLoading ? 'Adding...' : 'Add Agent'}
            </button>
          </div>
        </form>

        {/* Agents List */}
        <div className="bg-slate-800 border-2 border-cyan-500 rounded-lg p-6">
          <h2 className="text-xl font-bold text-cyan-400 mb-4">Agents ({agents.length})</h2>
          {agents.length === 0 ? (
            <p className="text-gray-400">No agents created yet.</p>
          ) : (
            <div className="space-y-4">
              {agents.map((agent) => (
                <div key={agent.id} className="bg-slate-700 p-4 rounded flex justify-between items-center">
                  <div>
                    <p className="font-bold">{agent.name}</p>
                    <p className="text-gray-400 text-sm">{agent.framework}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteAgent(agent.id)}
                    className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upgrade Dialog */}
        {showUpgradeDialog && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
            <div className="bg-slate-800 border-2 border-cyan-500 rounded-lg p-8 max-w-md">
              <h2 className="text-2xl font-bold text-cyan-400 mb-4">Agent Limit Reached</h2>
              <p className="text-gray-300 mb-6">You've reached your free tier limit of 5 agents.</p>
              <div className="bg-slate-700 p-4 rounded mb-6">
                <p className="font-bold text-cyan-400">Upgrade to Pro</p>
                <p className="text-gray-300">Unlimited agents for $299/month</p>
              </div>
              <div className="flex gap-4">
                <button
                  onClick={() => setShowUpgradeDialog(false)}
                  className="flex-1 bg-slate-600 hover:bg-slate-700 px-4 py-2 rounded"
                >
                  Maybe later
                </button>
                <button
                  onClick={() => {
                    // Simulate payment for testing
                    alert('In production: would redirect to Sellar checkout');
                  }}
                  className="flex-1 bg-cyan-500 hover:bg-cyan-600 text-black font-bold px-4 py-2 rounded"
                >
                  Upgrade
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
```

---

## PART 4: RUN & TEST ON REPLIT

### Step 1: Start Both Servers

In Replit terminal:
```bash
npm start
```

This runs both backend (port 5000) and frontend (port 3000) simultaneously.

**Expected output:**
```
✅ Server running on http://localhost:5000
✅ Frontend running on http://localhost:3000
✅ Database connected
✅ Database tables initialized
```

### Step 2: Test URLs

Once running, access:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000/api/health
- **Replit Web Preview**: Click "Web Preview" button (auto-opens)

### Step 3: Run Tests

Follow **COMPLETE_TESTING_CHECKLIST.md** PHASE 1 tests:

**Test 1.1: Signup**
```
1. Navigate to http://localhost:3000
2. Click "Don't have account? Sign up"
3. Enter email: test@example.com
4. Enter password: TestPassword123
5. Confirm: TestPassword123
6. Check "I agree to terms"
7. Click "Sign Up"

Expected: ✅ Redirected to dashboard, JWT in localStorage
```

**Test 1.4: Login**
```
1. Logout
2. Enter email: test@example.com
3. Enter password: TestPassword123
4. Click "Login"

Expected: ✅ Logged in, dashboard displays
```

**Test 2.3: Hit Agent Limit**
```
1. Add 5 agents (Agent 1, Agent 2, Agent 3, Agent 4, Agent 5)
2. Try to add 6th agent

Expected: ✅ UpgradeDialog appears, button shows "Upgrade"
```

### Step 4: Debug in Replit Console

Open Replit console to see:
- Backend logs
- Database queries
- API errors

```
[Backend] ✅ User signed up: test@example.com
[Database] INSERT INTO users VALUES...
[Auth] Generated JWT token
```

---

## PART 5: FIX BUGS AS YOU FIND THEM

### Common Issues on Replit:

**Issue 1: Database Connection Failed**
```
Error: "connect ECONNREFUSED 127.0.0.1:5432"

Fix:
1. Click "Tools" → "Database"
2. Create PostgreSQL database
3. Copy CONNECTION STRING
4. Update backend/.env DATABASE_URL
5. Restart server
```

**Issue 2: CORS Error**
```
Error: "Access to XMLHttpRequest... blocked by CORS"

Fix:
1. Check backend/.env CORS_ORIGIN=http://localhost:3000
2. Restart backend server
3. Clear browser cache
4. Try again
```

**Issue 3: Port Already in Use**
```
Error: "listen EADDRINUSE :::5000"

Fix:
1. Kill previous process: Ctrl+C in Replit terminal
2. Run: npm start again
```

**Issue 4: Module Not Found**
```
Error: "Cannot find module 'express'"

Fix:
cd backend && npm install
cd ../frontend && npm install
npm start
```

---

## PART 6: PHASE 1 COMPLETE CHECKLIST

Once all tests pass locally on Replit:

- [ ] ✅ Signup works
- [ ] ✅ Login works
- [ ] ✅ Logout works
- [ ] ✅ Free tier assigned automatically
- [ ] ✅ Can add 5 agents
- [ ] ✅ 6th agent shows upgrade dialog
- [ ] ✅ Dashboard displays quota correctly
- [ ] ✅ Protected routes redirect if not logged in
- [ ] ✅ JWT stored in localStorage
- [ ] ✅ No console errors
- [ ] ✅ No database errors
- [ ] ✅ All API calls return 200/201/401/402
- [ ] ✅ Forms validate input
- [ ] ✅ Error messages display

**If ALL pass → Go to PHASE 2**

---

## PART 7: PHASE 2 - DEPLOY TO VERCEL

Once PHASE 1 complete:

### Step 1: Push to GitHub

```bash
git init
git add .
git commit -m "Kinetic - Phase 1 complete"
git push origin main
```

### Step 2: Deploy Frontend to Vercel

1. Go to https://vercel.com
2. Import GitHub repo
3. Select `frontend/` folder as root
4. Set env vars:
   - VITE_API_URL=https://your-backend-url.com
5. Deploy

### Step 3: Deploy Backend to Railway

1. Go to https://railway.app
2. Create new project
3. Connect GitHub repo
4. Select `backend/` folder
5. Set env vars (from backend/.env)
6. Deploy

### Step 4: Run PHASE 2 Tests

Follow **COMPLETE_TESTING_CHECKLIST.md** PHASE 2 tests on staging.

---

## SUCCESS CRITERIA - BEFORE PUBLISHING

✅ **PHASE 1**: All 50 local tests pass on Replit
✅ **PHASE 2**: All 8 staging tests pass on Vercel/Railway
✅ **No Critical Bugs**: All issues identified and fixed
✅ **Security Tests**: XSS, SQL injection, CSRF all pass
✅ **Database**: All tables created, indexes working
✅ **API**: All endpoints responding correctly
✅ **Frontend**: All components render, no console errors
✅ **Mobile**: Responsive on phone
✅ **Browser**: Works on Chrome, Firefox, Safari

---

## NEXT STEPS

**After PHASE 1 & 2 Complete:**

1. ✅ Deploy to production Vercel
2. ✅ Run PHASE 3 tests
3. ✅ Monitor logs for 24 hours
4. ✅ Announce launch on Twitter/Product Hunt
5. ✅ Track user signups and upgrades
6. ✅ Celebrate launch! 🎉

