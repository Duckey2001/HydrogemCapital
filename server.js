require('dotenv').config();
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const csrf = require('csurf');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();

// Database connection with MongoDB Atlas support
mongoose.connect(process.env.DB_URI, {
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
})
.then(() => console.log('Connected to MongoDB'))
.catch(err => {
  console.error('Database connection error:', err);
  if (process.env.NODE_ENV === 'production') {
    console.error('Please check your MongoDB Atlas connection string in .env file');
  }
});

// Handle connection events
mongoose.connection.on('connected', () => {
  console.log('Mongoose connected to MongoDB Atlas');
});

mongoose.connection.on('error', (err) => {
  console.error('Mongoose connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('Mongoose disconnected from MongoDB');
});

// Graceful shutdown
process.on('SIGINT', async () => {
  await mongoose.connection.close();
  console.log('Mongoose connection closed through app termination');
  process.exit(0);
});

// Import models
const Admin = require('./models/Admin');
const User = require('./models/User');
const Client = require('./models/Client');
const Case = require('./models/Case');
const Document = require('./models/Document');
const License = require('./models/License');
const PasswordReset = require('./models/PasswordReset');

// Middleware
app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

// Serve static files (HTML/CSS/JS/images) from the project root
app.use(express.static(__dirname));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'strict',
    maxAge: 1000 * 60 * 60 // 1 hour
  }
}));

// Session timeout middleware
app.use((req, res, next) => {
  if (req.session && req.session.lastActivity) {
    const sessionTimeout = 60 * 60 * 1000; // 1 hour
    const now = Date.now();
    if (now - req.session.lastActivity > sessionTimeout) {
      req.session.destroy((err) => {
        if (err) console.error('Session destroy error:', err);
        return res.status(401).json({ error: 'Session expired', code: 'SESSION_EXPIRED' });
      });
      return;
    }
    req.session.lastActivity = now;
  } else if (req.session) {
    req.session.lastActivity = Date.now();
  }
  next();
});

// CSRF protection
const csrfProtection = csrf({ cookie: true });

// Rate limiting for login attempts
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 login attempts per windowMs
  message: 'Too many login attempts, please try again later'
});

// HTTPS redirection in production
if (process.env.NODE_ENV === 'production') {
  app.use((req, res, next) => {
    if (req.header('x-forwarded-proto') !== 'https') {
      res.redirect(`https://${req.header('host')}${req.url}`);
    } else {
      next();
    }
  });
}

// Routes
app.get('/login', csrfProtection, (req, res) => {
  res.json({ csrfToken: req.csrfToken() });
});

app.post('/api/admin/login', 
  loginLimiter,
  csrfProtection,
  [
    body('username').trim().escape(),
    body('password').isLength({ min: 12 })
  ],
  async (req, res) => {
    try {
      // Validate input
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { username, password } = req.body;
      
      // Find admin
      const admin = await Admin.findOne({ username });
      
      if (!admin || !admin.isActive) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      
      // Verify password
      const isMatch = await bcrypt.compare(password, admin.passwordHash);
      
      if (!isMatch) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      
      // Update last login
      admin.lastLogin = new Date();
      await admin.save();
      
      // Create JWT token
      const token = jwt.sign(
        { adminId: admin._id },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );
      
      // Set secure cookie
      res.cookie('adminToken', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 3600000 // 1 hour
      });
      
      res.json({ success: true });
      
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Protected admin route example
app.get('/api/admin/dashboard', authenticateAdmin, (req, res) => {
  res.json({ message: 'Welcome to the admin dashboard' });
});

// Admin authentication middleware
function authenticateAdmin(req, res, next) {
  const token = req.cookies.adminToken;
  
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.adminId = decoded.adminId;
    next();
  } catch (error) {
    console.error('JWT verification error:', error);
    res.status(401).json({ error: 'Unauthorized' });
  }
}

// User authentication middleware
function authenticateUser(req, res, next) {
  const token = req.cookies.userToken;

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    console.error('JWT verification error:', error);
    res.status(401).json({ error: 'Unauthorized' });
  }
}

// User registration
app.post('/api/users/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0].msg, errors: errors.array() });
      }

      const { name, email, password } = req.body;

      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ error: 'User already exists' });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      await User.create({ name, email, passwordHash });

      res.status(201).json({ message: 'User registered' });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// User login
app.post('/api/users/login',
  loginLimiter,
  [
    body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0].msg, errors: errors.array() });
      }

      const { email, password } = req.body;

      const user = await User.findOne({ email });
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = jwt.sign(
        { userId: user._id },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      res.cookie('userToken', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 3600000 // 1 hour
      });

      res.json({ message: 'Login successful' });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Withdrawal request (protected)
app.post('/api/withdraw',
  authenticateUser,
  [
    body('amount')
      .isFloat({ min: 20, max: 50000 })
      .withMessage('Amount must be between $20 and $50,000')
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg, errors: errors.array() });
    }

    const amount = parseFloat(req.body.amount);
    res.json({ message: `Withdrawal request for $${amount.toFixed(2)} submitted for processing` });
  }
);

// Logout
app.post('/api/logout', (req, res) => {
  res.clearCookie('userToken');
  res.clearCookie('adminToken');
  req.session.destroy(() => {});
  res.json({ message: 'Logged out' });
});

// Redirect aliases for broken legacy links
app.get('/dashboard.html', (req, res) => res.redirect('/deshboard.html'));
app.get('/how-it-works.html', (req, res) => res.redirect('/howItworks.html'));
app.get('/admin/dashboard.html', (req, res) => res.redirect('/adminDashboard.html'));
app.get('/investments.html', (req, res) => res.redirect('/investmentPlan.html'));

// User session check
app.get('/api/users/me', authenticateUser, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-passwordHash');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user: { name: user.name, email: user.email } });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Contact form submission
app.post('/api/contact',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
    body('message').trim().isLength({ min: 10 }).withMessage('Message must be at least 10 characters')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }
    res.json({ message: 'Thank you! We will contact you shortly.' });
  }
);

// Admin Dashboard Stats
app.get('/api/admin/stats', authenticateAdmin, async (req, res) => {
  try {
    const totalClients = await Client.countDocuments();
    const activeCases = await Case.countDocuments({ status: 'in_progress' });
    const pendingApplications = await License.countDocuments({ status: 'pending' });
    const upcomingDeadlines = await Case.countDocuments({ 
      dueDate: { $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
      status: { $in: ['open', 'in_progress'] }
    });

    res.json({
      totalClients,
      activeCases,
      pendingApplications,
      upcomingDeadlines
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Client CRUD Operations
app.get('/api/admin/clients', authenticateAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', status = '' } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    if (status) {
      query.status = status;
    }

    const clients = await Client.find(query)
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await Client.countDocuments(query);

    res.json({ clients, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (error) {
    console.error('Clients fetch error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/admin/clients', authenticateAdmin, async (req, res) => {
  try {
    const client = await Client.create(req.body);
    res.status(201).json(client);
  } catch (error) {
    console.error('Client creation error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/admin/clients/:id', authenticateAdmin, async (req, res) => {
  try {
    const client = await Client.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!client) return res.status(404).json({ error: 'Client not found' });
    res.json(client);
  } catch (error) {
    console.error('Client update error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/admin/clients/:id', authenticateAdmin, async (req, res) => {
  try {
    const client = await Client.findByIdAndDelete(req.params.id);
    if (!client) return res.status(404).json({ error: 'Client not found' });
    res.json({ message: 'Client deleted' });
  } catch (error) {
    console.error('Client deletion error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Case CRUD Operations
app.get('/api/admin/cases', authenticateAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', status = '' } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (search) {
      query.$or = [
        { caseNumber: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } }
      ];
    }
    if (status) {
      query.status = status;
    }

    const cases = await Case.find(query)
      .populate('client', 'name email')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await Case.countDocuments(query);

    res.json({ cases, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (error) {
    console.error('Cases fetch error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/admin/cases', authenticateAdmin, async (req, res) => {
  try {
    const caseData = req.body;
    caseData.caseNumber = `CASE-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
    const newCase = await Case.create(caseData);
    res.status(201).json(newCase);
  } catch (error) {
    console.error('Case creation error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/admin/cases/:id', authenticateAdmin, async (req, res) => {
  try {
    const caseData = await Case.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!caseData) return res.status(404).json({ error: 'Case not found' });
    res.json(caseData);
  } catch (error) {
    console.error('Case update error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/admin/cases/:id', authenticateAdmin, async (req, res) => {
  try {
    const caseData = await Case.findByIdAndDelete(req.params.id);
    if (!caseData) return res.status(404).json({ error: 'Case not found' });
    res.json({ message: 'Case deleted' });
  } catch (error) {
    console.error('Case deletion error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Document CRUD Operations
app.get('/api/admin/documents', authenticateAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', status = '' } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (search) {
      query.$or = [
        { documentNumber: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } }
      ];
    }
    if (status) {
      query.status = status;
    }

    const documents = await Document.find(query)
      .populate('client', 'name email')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await Document.countDocuments(query);

    res.json({ documents, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (error) {
    console.error('Documents fetch error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/admin/documents', authenticateAdmin, async (req, res) => {
  try {
    const docData = req.body;
    docData.documentNumber = `DOC-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
    const document = await Document.create(docData);
    res.status(201).json(document);
  } catch (error) {
    console.error('Document creation error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/admin/documents/:id', authenticateAdmin, async (req, res) => {
  try {
    const document = await Document.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!document) return res.status(404).json({ error: 'Document not found' });
    res.json(document);
  } catch (error) {
    console.error('Document update error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/admin/documents/:id', authenticateAdmin, async (req, res) => {
  try {
    const document = await Document.findByIdAndDelete(req.params.id);
    if (!document) return res.status(404).json({ error: 'Document not found' });
    res.json({ message: 'Document deleted' });
  } catch (error) {
    console.error('Document deletion error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// License CRUD Operations
app.get('/api/admin/licenses', authenticateAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', status = '' } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (search) {
      query.$or = [
        { licenseNumber: { $regex: search, $options: 'i' } },
        { type: { $regex: search, $options: 'i' } }
      ];
    }
    if (status) {
      query.status = status;
    }

    const licenses = await License.find(query)
      .populate('client', 'name email')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await License.countDocuments(query);

    res.json({ licenses, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (error) {
    console.error('Licenses fetch error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/admin/licenses', authenticateAdmin, async (req, res) => {
  try {
    const licenseData = req.body;
    licenseData.licenseNumber = `LIC-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
    const license = await License.create(licenseData);
    res.status(201).json(license);
  } catch (error) {
    console.error('License creation error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/admin/licenses/:id', authenticateAdmin, async (req, res) => {
  try {
    const license = await License.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!license) return res.status(404).json({ error: 'License not found' });
    res.json(license);
  } catch (error) {
    console.error('License update error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/admin/licenses/:id', authenticateAdmin, async (req, res) => {
  try {
    const license = await License.findByIdAndDelete(req.params.id);
    if (!license) return res.status(404).json({ error: 'License not found' });
    res.json({ message: 'License deleted' });
  } catch (error) {
    console.error('License deletion error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Password Reset Request
app.post('/api/password-reset/request',
  [
    body('email').isEmail().withMessage('Valid email required').normalizeEmail()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0].msg });
      }

      const { email } = req.body;

      // Check if user exists (admin or regular user)
      const admin = await Admin.findOne({ username: email });
      const user = await User.findOne({ email });
      
      if (!admin && !user) {
        // Don't reveal if email exists for security
        return res.json({ message: 'If the email exists, a reset link has been sent' });
      }

      // Generate reset token
      const crypto = require('crypto');
      const resetToken = crypto.randomBytes(32).toString('hex');

      // Save to database
      await PasswordReset.create({
        email,
        token: resetToken
      });

      // In production, send email here
      // For now, return the token (for development)
      res.json({ 
        message: 'Password reset link sent',
        resetToken: process.env.NODE_ENV === 'development' ? resetToken : undefined
      });
    } catch (error) {
      console.error('Password reset request error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Password Reset Verify
app.get('/api/password-reset/verify/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const resetRequest = await PasswordReset.findOne({ 
      token, 
      used: false,
      expiresAt: { $gt: new Date() }
    });

    if (!resetRequest) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    res.json({ valid: true, email: resetRequest.email });
  } catch (error) {
    console.error('Password reset verify error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Password Reset Confirm
app.post('/api/password-reset/confirm',
  [
    body('token').notEmpty().withMessage('Token is required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0].msg });
      }

      const { token, password } = req.body;

      const resetRequest = await PasswordReset.findOne({ 
        token, 
        used: false,
        expiresAt: { $gt: new Date() }
      });

      if (!resetRequest) {
        return res.status(400).json({ error: 'Invalid or expired reset token' });
      }

      // Find user and update password
      const admin = await Admin.findOne({ username: resetRequest.email });
      const user = await User.findOne({ email: resetRequest.email });

      if (admin) {
        admin.passwordHash = await bcrypt.hash(password, 12);
        await admin.save();
      } else if (user) {
        user.passwordHash = await bcrypt.hash(password, 12);
        await user.save();
      } else {
        return res.status(404).json({ error: 'User not found' });
      }

      // Mark token as used
      resetRequest.used = true;
      await resetRequest.save();

      res.json({ message: 'Password reset successful' });
    } catch (error) {
      console.error('Password reset confirm error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Export Data to CSV
app.get('/api/admin/export/:type', authenticateAdmin, async (req, res) => {
  try {
    const { type } = req.params;
    const validTypes = ['clients', 'cases', 'documents', 'licenses'];
    
    if (!validTypes.includes(type)) {
      return res.status(400).json({ error: 'Invalid export type' });
    }

    let Model;
    let filename;
    
    switch(type) {
      case 'clients':
        Model = Client;
        filename = 'clients.csv';
        break;
      case 'cases':
        Model = Case;
        filename = 'cases.csv';
        break;
      case 'documents':
        Model = Document;
        filename = 'documents.csv';
        break;
      case 'licenses':
        Model = License;
        filename = 'licenses.csv';
        break;
    }

    const data = await Model.find().lean();
    
    // Convert to CSV
    const fields = Object.keys(data[0] || {}).filter(key => key !== '_id' && key !== '__v');
    const csvHeader = fields.join(',');
    const csvRows = data.map(item => {
      return fields.map(field => {
        let value = item[field];
        if (value === null || value === undefined) return '';
        if (typeof value === 'object') return JSON.stringify(value);
        return String(value).replace(/"/g, '""');
      }).join(',');
    });
    
    const csv = [csvHeader, ...csvRows].join('\n');
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Activity Audit Log
const activityLogSchema = new mongoose.Schema({
  adminId: mongoose.Schema.Types.ObjectId,
  action: String,
  entityType: String,
  entityId: String,
  details: mongoose.Schema.Types.Mixed,
  ipAddress: String,
  userAgent: String,
  timestamp: { type: Date, default: Date.now }
});

const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);

// Log Activity Middleware
function logActivity(req, res, next) {
  const originalSend = res.send;
  
  res.send = function(data) {
    if (req.adminId && req.method !== 'GET') {
      ActivityLog.create({
        adminId: req.adminId,
        action: `${req.method} ${req.path}`,
        entityType: req.path.split('/')[2] || 'unknown',
        entityId: req.params.id || null,
        details: {
          statusCode: res.statusCode,
          body: req.body
        },
        ipAddress: req.ip,
        userAgent: req.get('user-agent')
      }).catch(err => console.error('Activity log error:', err));
    }
    originalSend.call(this, data);
  };
  
  next();
}

// Apply activity logging to admin routes
app.use('/api/admin', logActivity);

// Get Activity Logs
app.get('/api/admin/activity-logs', authenticateAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 50, action = '' } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (action) {
      query.action = { $regex: action, $options: 'i' };
    }

    const logs = await ActivityLog.find(query)
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ timestamp: -1 });

    const total = await ActivityLog.countDocuments(query);

    res.json({ logs, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (error) {
    console.error('Activity logs fetch error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
