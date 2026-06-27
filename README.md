# Hydrogem Capitals - Admin Portal

A comprehensive admin portal for Hydrogem Capitals with client management, case tracking, document handling, and license administration. Built with Node.js, Express, MongoDB, and modern frontend technologies.

## Features

### Admin Dashboard
- **Real-time Statistics**: Live data from MongoDB database
- **Client Management**: Full CRUD operations for client records
- **Case Tracking**: Manage client cases with status updates
- **Document Management**: Upload and track client documents
- **License Administration**: Manage license applications and renewals
- **Activity Logging**: Automatic audit trail of all admin actions

### Authentication & Security
- **Secure Login**: JWT-based authentication
- **Session Management**: Auto-logout after inactivity
- **Password Reset**: Token-based password recovery
- **CSRF Protection**: Cross-site request forgery prevention
- **Rate Limiting**: Protection against brute force attacks

### User Experience
- **Toast Notifications**: Real-time feedback for user actions
- **Loading Spinners**: Visual feedback during async operations
- **Form Validation**: Real-time input validation
- **Responsive Design**: Works on desktop and mobile
- **Dark Navy + Gold Theme**: Consistent Hydrogem Capitals branding

### Data Management
- **CSV Export**: Export data to CSV format
- **Search & Filter**: Advanced data filtering
- **Pagination**: Efficient data loading
- **Audit Logs**: Complete activity history

## Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database (MongoDB Atlas for cloud deployment)
- **Mongoose** - ODM for MongoDB
- **JWT** - Authentication tokens
- **bcryptjs** - Password hashing
- **express-validator** - Input validation
- **helmet** - Security headers
- **csurf** - CSRF protection
- **express-rate-limit** - Rate limiting

### Frontend
- **HTML5/CSS3** - Markup and styling
- **JavaScript (ES6+)** - Client-side logic
- **Chart.js** - Data visualization
- **Font Awesome** - Icons
- **Custom CSS** - Hydrogem Capitals theme

## Prerequisites

- Node.js 14+ 
- MongoDB Atlas account (free tier available)
- Git

## Installation

### 1. Clone the Repository
```bash
git clone https://github.com/YOUR_USERNAME/hydrogem-capitals.git
cd hydrogem-capitals
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Set Up MongoDB Atlas

1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a new cluster (free M0 tier)
3. Create a database user with read/write permissions
4. Whitelist your IP address (or allow from anywhere)
5. Get your connection string

### 4. Configure Environment Variables

Copy the example environment file:
```bash
cp .env.example .env
```

Edit `.env` with your credentials:
```env
DB_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/hydrogem_capitals?retryWrites=true&w=majority&appName=Cluster0
DB_NAME=hydrogem_capitals
JWT_SECRET=your_generated_jwt_secret
SESSION_SECRET=your_generated_session_secret
CSRF_SECRET=your_generated_csrf_secret
PORT=3000
NODE_ENV=development
```

Generate secure secrets:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 5. Seed the Database

Initialize the database with sample data:
```bash
node seed.js
```

This creates:
- Admin account (username: `admin`, password: `Admin@Hydrogem2024`)
- Sample clients, cases, documents, and licenses

### 6. Start the Server

```bash
node server.js
```

The application will be available at `http://localhost:3000`

## Usage

### Admin Login

1. Navigate to `http://localhost:3000/adminLogin.html`
2. Login with credentials:
   - Username: `admin`
   - Password: `Admin@Hydrogem2024`

### Dashboard Features

**Statistics Cards**
- Total Clients
- Active Cases
- Pending Applications
- Upcoming Deadlines

**Navigation**
- Dashboard - Overview and statistics
- Clients - Client management
- Cases - Case tracking
- Documents - Document management
- Licenses - License administration

**CRUD Operations**
- Click "Add New" to create records
- Click edit icon to modify records
- Click delete icon to remove records
- Use search and filter to find specific records

**Data Export**
- Click "Export" button to download CSV files
- Supports clients, cases, documents, and licenses

## Project Structure

```
hydrogem-capitals/
├── models/                 # Database models
│   ├── Admin.js
│   ├── User.js
│   ├── Client.js
│   ├── Case.js
│   ├── Document.js
│   ├── License.js
│   └── PasswordReset.js
├── css/                    # Stylesheets
│   ├── theme-tokens.css
│   ├── dashboard-theme.css
│   └── admin-theme.css
├── js/                     # JavaScript utilities
│   ├── toast-notifications.js
│   ├── loading-spinner.js
│   └── form-validation.js
├── images/                 # Images and assets
├── adminDashboard.html     # Main admin dashboard
├── adminDashboard-sections.html  # CRUD sections
├── adminLogin.html         # Admin login page
├── server.js               # Express server
├── seed.js                 # Database seeding script
├── .env.example            # Environment variables template
├── .gitignore              # Git ignore rules
└── README.md               # This file
```

## API Endpoints

### Authentication
- `POST /api/admin/login` - Admin login
- `POST /api/logout` - Logout
- `POST /api/password-reset/request` - Request password reset
- `GET /api/password-reset/verify/:token` - Verify reset token
- `POST /api/password-reset/confirm` - Confirm password reset

### Dashboard
- `GET /api/admin/stats` - Get dashboard statistics

### Clients
- `GET /api/admin/clients` - List clients (with pagination)
- `POST /api/admin/clients` - Create client
- `PUT /api/admin/clients/:id` - Update client
- `DELETE /api/admin/clients/:id` - Delete client

### Cases
- `GET /api/admin/cases` - List cases
- `POST /api/admin/cases` - Create case
- `PUT /api/admin/cases/:id` - Update case
- `DELETE /api/admin/cases/:id` - Delete case

### Documents
- `GET /api/admin/documents` - List documents
- `POST /api/admin/documents` - Create document
- `PUT /api/admin/documents/:id` - Update document
- `DELETE /api/admin/documents/:id` - Delete document

### Licenses
- `GET /api/admin/licenses` - List licenses
- `POST /api/admin/licenses` - Create license
- `PUT /api/admin/licenses/:id` - Update license
- `DELETE /api/admin/licenses/:id` - Delete license

### Export
- `GET /api/admin/export/:type` - Export data to CSV

### Activity Logs
- `GET /api/admin/activity-logs` - Get activity logs

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed deployment instructions including:
- MongoDB Atlas setup
- GitHub Pages deployment
- Render/Heroku backend deployment
- Environment configuration
- Troubleshooting

## Security Features

- **Password Hashing**: bcrypt with 12 rounds
- **JWT Authentication**: Secure token-based auth
- **CSRF Protection**: Token-based CSRF prevention
- **Rate Limiting**: 5 login attempts per 15 minutes
- **Session Timeout**: Auto-logout after 1 hour
- **Input Validation**: Server-side validation on all inputs
- **Security Headers**: Helmet.js for HTTP security headers
- **Environment Variables**: Sensitive data in .env file

## Default Credentials

**Admin Account**
- Username: `admin`
- Password: `Admin@Hydrogem2024`

⚠️ **Important**: Change the default password after first login!

## Troubleshooting

### Database Connection Issues
- Verify MongoDB Atlas connection string
- Check IP whitelist in MongoDB Atlas
- Ensure cluster is running (not paused)
- Verify database user credentials

### Environment Variables
- Ensure `.env` file exists in project root
- Check for typos in variable names
- Verify dotenv is installed

### Port Already in Use
```bash
# Find process using port 3000
netstat -ano | findstr :3000  # Windows
lsof -i :3000                 # Mac/Linux

# Kill the process or change PORT in .env
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## License

This project is proprietary software for Hydrogem Capitals. All rights reserved.

## Support

For technical support or questions:
- Email: admin@hydrogemcapitals.com
- Check [DEPLOYMENT.md](DEPLOYMENT.md) for deployment issues
- Review MongoDB Atlas documentation for database issues

## Version History

- **v1.0.0** - Initial release with full admin functionality
  - Admin dashboard with real-time statistics
  - CRUD operations for clients, cases, documents, licenses
  - Authentication and security features
  - Activity logging and audit trail
  - CSV export functionality
  - MongoDB Atlas integration for cloud deployment
