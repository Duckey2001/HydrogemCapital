# Deployment Guide - Hydrogem Capitals

This guide covers deploying the Hydrogem Capitals application to GitHub Pages or other hosting platforms with MongoDB Atlas database connectivity.

## Prerequisites

- MongoDB Atlas account (Free tier available)
- GitHub account
- Node.js installed locally
- Git installed locally

## Step 1: Set Up MongoDB Atlas

1. **Create MongoDB Atlas Account**
   - Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
   - Sign up for a free account

2. **Create a Cluster**
   - Click "Build a Database"
   - Select "Free" tier (M0)
   - Choose a region closest to your users
   - Name your cluster (e.g., "hydrogem-capitals")
   - Click "Create"

3. **Create Database User**
   - Go to "Database Access" in the left sidebar
   - Click "Add New Database User"
   - Choose "Password Authentication"
   - Create username and password (save these!)
   - Select "Read and write to any database"
   - Click "Add User"

4. **Whitelist IP Addresses**
   - Go to "Network Access" in the left sidebar
   - Click "Add IP Address"
   - For development: Add your current IP
   - For production: Select "Allow Access from Anywhere" (0.0.0.0/0)
   - Click "Confirm"

5. **Get Connection String**
   - Go to "Database" in the left sidebar
   - Click "Connect" on your cluster
   - Select "Connect your application"
   - Choose "Node.js" and version 4.1 or later
   - Copy the connection string

## Step 2: Configure Environment Variables

1. **Create `.env` file** in your project root:
   ```bash
   cp .env.example .env
   ```

2. **Edit `.env` file** with your MongoDB Atlas credentials:
   ```env
   DB_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/hydrogem_capitals?retryWrites=true&w=majority&appName=Cluster0
   DB_NAME=hydrogem_capitals
   JWT_SECRET=your_generated_jwt_secret
   SESSION_SECRET=your_generated_session_secret
   CSRF_SECRET=your_generated_csrf_secret
   PORT=3000
   NODE_ENV=production
   ```

3. **Generate secure secrets**:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Run this 3 times to generate JWT_SECRET, SESSION_SECRET, and CSRF_SECRET

## Step 3: Deploy to GitHub Pages (Static Frontend)

Since GitHub Pages only hosts static files, you'll need to separate the backend:

### Option A: Use GitHub Pages for Frontend + Render/Heroku for Backend

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/hydrogem-capitals.git
   git push -u origin main
   ```

2. **Deploy Backend to Render** (Free tier available)
   - Go to [Render.com](https://render.com)
   - Sign up and connect GitHub
   - Click "New" → "Web Service"
   - Select your repository
   - Configure:
     - Build Command: `npm install`
     - Start Command: `node server.js`
     - Environment Variables: Add all from your `.env` file
   - Click "Deploy Web Service"

3. **Deploy Frontend to GitHub Pages**
   - Go to your GitHub repository
   - Settings → Pages
   - Source: Deploy from a branch
   - Branch: main / (root)
   - Click Save

4. **Update Frontend API URLs**
   - In your HTML files, update API calls to use your Render backend URL:
   ```javascript
   const API_BASE_URL = 'https://your-backend.onrender.com/api';
   ```

### Option B: Use GitHub Pages with Static Backend API

For a simpler approach, you can use a serverless function service:

1. **Use Vercel Serverless Functions**
   - Install Vercel CLI: `npm i -g vercel`
   - Run: `vercel`
   - Follow the prompts to deploy

2. **Or use Netlify Functions**
   - Install Netlify CLI: `npm i -g netlify-cli`
   - Run: `netlify deploy --prod`

## Step 4: Seed the Database

After deployment, seed your database with initial data:

1. **SSH into your server** or use Render's shell
2. **Run the seed script**:
   ```bash
   node seed.js
   ```

## Step 5: Test the Deployment

1. **Test Database Connection**
   - Check your backend logs for "Connected to MongoDB"
   - Verify data appears in MongoDB Atlas dashboard

2. **Test Admin Login**
   - Navigate to your admin login page
   - Use credentials: admin / Admin@Hydrogem2024
   - Verify dashboard loads with real data

3. **Test CRUD Operations**
   - Try creating a new client
   - Verify it appears in MongoDB Atlas

## Troubleshooting

### MongoDB Atlas Connection Issues

**Error: "Authentication failed"**
- Verify username/password in connection string
- Check database user has correct permissions

**Error: "IP whitelist"**
- Add your IP to Network Access in MongoDB Atlas
- Or allow access from anywhere (0.0.0.0/0)

**Error: "Connection timeout"**
- Check your cluster is running (not paused)
- Verify connection string format
- Check firewall settings

### Environment Variables Not Loading

**Error: "DB_URI is not defined"**
- Ensure `.env` file is in project root
- Verify dotenv is installed: `npm install dotenv`
- Check `.env` file has no syntax errors

### CORS Issues

**Error: "CORS policy blocked"**
- Update CORS configuration in server.js
- Add your frontend domain to allowed origins

## Security Best Practices

1. **Never commit `.env` file** to GitHub
2. **Use strong, randomly generated secrets**
3. **Enable IP whitelisting** in MongoDB Atlas
4. **Use HTTPS** in production
5. **Regularly update dependencies**
6. **Monitor MongoDB Atlas usage** to stay within free tier limits

## MongoDB Atlas Free Tier Limits

- 512 MB storage
- Shared RAM
- 1 cluster per project
- No backup (manual only)
- Good for development and small projects

## Alternative Hosting OptionsIf MongoDB Atlas doesn't work for you:

1. **MongoDB Realm (now App Services)** - Serverless MongoDB
2. **Firebase** - NoSQL database with free tier
3. **Supabase** - PostgreSQL with free tier
4. **Railway** - Managed databases with free tier

## Support

For issues with:
- **MongoDB Atlas**: https://support.mongodb.com
- **GitHub Pages**: https://docs.github.com/pages
- **Render**: https://render.com/docs
- **Vercel**: https://vercel.com/docs
