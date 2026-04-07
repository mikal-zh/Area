# 🔐 Google OAuth Configuration Guide (Example of OAuth Config)

This guide will walk you through setting up Google OAuth for the AREA project step by step.

---

## 📋 Prerequisites

- A Google account
- Access to [Google Cloud Console](https://console.cloud.google.com/)

---

## 🚀 Step-by-Step Setup

### 1️⃣ Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click on the project dropdown at the top
3. Click **"New Project"**
4. Enter project details:
   - **Project name**: `AREA-Project` (or your preferred name)
   - **Organization**: Leave as default or select your organization
5. Click **"Create"**
6. Wait for the project to be created and select it

---

### 2️⃣ Enable Google APIs

1. In the left sidebar, go to **"APIs & Services"** > **"Library"**
2. Search and enable the following APIs:
   - **Google+ API** (for user profile)
   - **Gmail API** (for email features)
   - **Google Calendar API** (for calendar features)
   - **Google Drive API** (for drive features)

For each API:
- Click on the API name
- Click **"Enable"**
- Wait for confirmation

---

### 3️⃣ Configure OAuth Consent Screen

1. Go to **"APIs & Services"** > **"OAuth consent screen"**
2. Select **"External"** (for testing with any Google account)
3. Click **"Create"**

#### 📝 Fill in App Information:

**App information:**
- **App name**: `AREA Automation Platform`
- **User support email**: Your email address
- **App logo**: (Optional) Upload your app logo

**App domain:**
- **Application home page**: `https://your-ngrok-domain.ngrok-free.app`
- **Application privacy policy link**: `https://your-ngrok-domain.ngrok-free.app/privacy`
- **Application terms of service link**: `https://your-ngrok-domain.ngrok-free.app/terms`

**Developer contact information:**
- **Email addresses**: Your email address

4. Click **"Save and Continue"**

#### 🔓 Add Scopes:

1. Click **"Add or Remove Scopes"**
2. Add the following scopes:

```
https://www.googleapis.com/auth/userinfo.email
https://www.googleapis.com/auth/userinfo.profile
https://www.googleapis.com/auth/calendar.readonly
https://www.googleapis.com/auth/calendar.events.readonly
```

> ⚠️ **Note**: Gmail scopes (like `gmail.send`) require app verification. For development, add yourself as a test user instead.

3. Click **"Update"**
4. Click **"Save and Continue"**

#### 👥 Add Test Users (Important for Development):

1. In the "Test users" section, click **"Add Users"**
2. Add your email address and any other developers' emails
3. Click **"Save and Continue"**
4. Review the summary and click **"Back to Dashboard"**

---

### 4️⃣ Create OAuth 2.0 Credentials

1. Go to **"APIs & Services"** > **"Credentials"**
2. Click **"Create Credentials"** > **"OAuth client ID"**
3. Configure the OAuth client:

**Application type:**
- Select **"Web application"**

**Name:**
- Enter: `AREA Web Client`

**Authorized JavaScript origins:**
Add your frontend URLs:
```
http://localhost:8081
https://your-ngrok-domain.ngrok-free.app
```

**Authorized redirect URIs:**
Add your callback URLs:
```
http://localhost:8080/google/auth/callback
https://your-ngrok-domain.ngrok-free.app/google/auth/callback
```

> 💡 **Tip**: Replace `your-ngrok-domain` with your actual Ngrok domain from the `.env` file

4. Click **"Create"**
5. A popup will show your credentials:
   - **Client ID**: `239124836759-xxxxxxxxxxxxxxxxx.apps.googleusercontent.com`
   - **Client Secret**: `GOCSPX-xxxxxxxxxxxxxxxxxxxxxxxx`
6. Copy these values (you'll need them for the `.env` file)

---

### 5️⃣ Update Environment Variables

Open your `.env` file at the root of the project and add:

```bash
# Google OAuth Configuration
GOOGLE_ID=239124836759-xxxxxxxxxxxxxxxxx.apps.googleusercontent.com
GOOGLE_SECRET=GOCSPX-xxxxxxxxxxxxxxxxxxxxxxxx
```

**Complete example:**

```bash
# Backend Configuration
VITE_BACKEND_ADDRESS=https://your-ngrok-domain.ngrok-free.app
VITE_FRONTEND_URL=https://your-ngrok-domain.ngrok-free.app
SERVER_HOST=0.0.0.0
PORT=8080

# Ngrok Configuration
NGROK_DOMAIN=your-ngrok-domain.ngrok-free.app
NGROK_AUTHTOKEN=your_ngrok_token_here

# Database Configuration
POSTGRES_DB=area_db
POSTGRES_PORT=5432
POSTGRES_USER=postgres
POSTGRES_PASSWORD=password
POSTGRES_HOST=postgres_db
DATABASE_URL=postgresql://postgres:password@postgres_db:5432/area_db?schema=public

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
STATE=random-state-string-for-oauth

# Google OAuth (FROM STEP 4)
GOOGLE_ID=239124836759-uk0lh2u4dokdjgjo35u6ssa7c2qe1lg6.apps.googleusercontent.com
GOOGLE_SECRET=GOCSPX-xxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

### 6️⃣ Test the Configuration

1. **Start your application:**
   ```bash
   docker compose up --build
   ```

2. **Access the web interface:**
   - Open: `http://localhost:8081` or your Ngrok URL

3. **Test Google Login:**
   - Click on "Login with Google"
   - You should be redirected to Google's OAuth consent screen
   - Grant the requested permissions
   - You should be redirected back to the application and logged in

4. **Test Service Connection:**
   - After logging in, go to "My Services"
   - Click "Connect" on the Google service
   - Grant additional permissions if prompted
   - Verify the service shows as "Connected"

---

## 🔧 Troubleshooting

### ❌ Error: "redirect_uri_mismatch"

**Problem**: The redirect URI doesn't match the one configured in Google Console.

**Solution**:
1. Check your `.env` file for the correct `VITE_BACKEND_ADDRESS`
2. Verify the redirect URI in Google Console matches exactly:
   ```
   https://your-actual-domain.ngrok-free.app/google/auth/callback
   ```
3. Make sure there are no trailing slashes

### ❌ Error: "403: access_denied"

**Problem**: The requested scopes require verification or test users.

**Solution**:
1. Go to Google Cloud Console > OAuth consent screen
2. Add yourself as a test user
3. Or remove sensitive scopes (like `gmail.send`) if not needed

### ❌ Error: "invalid_client"

**Problem**: Client ID or Client Secret is incorrect.

**Solution**:
1. Double-check the `GOOGLE_ID` and `GOOGLE_SECRET` in your `.env` file
2. Make sure there are no extra spaces or quotes
3. Regenerate credentials if necessary

### 🔄 Regenerate Credentials

If you need to create new credentials:
1. Go to Google Cloud Console > Credentials
2. Find your OAuth client ID
3. Click the **trash icon** to delete it
4. Create a new OAuth client ID following steps 4️⃣ again

---

## 📊 Available Google Scopes

| Scope | Description | Verification Required |
|-------|-------------|----------------------|
| `userinfo.email` | Read user's email | ❌ No |
| `userinfo.profile` | Read user's profile | ❌ No |
| `calendar.readonly` | Read calendar events | ❌ No |
| `calendar.events.readonly` | Read calendar events | ❌ No |
| `gmail.send` | Send emails via Gmail | ✅ Yes |
| `gmail.compose` | Create draft emails | ✅ Yes |
| `drive.readonly` | Read Google Drive files | ⚠️ Restricted |
| `drive.file` | Manage Drive files | ⚠️ Restricted |

> 💡 **Tip**: Use test users during development to bypass verification for sensitive scopes.

---

## 🎯 Next Steps

After setting up Google OAuth:

1. ✅ Configure other OAuth providers (Discord, GitHub, Spotify, etc.)
2. ✅ See [SET_OAUTH.md](./SET_OAUTH.md) for guides on other services
3. ✅ Test your automation workflows
4. ✅ Deploy to production with proper environment variables

---

## 📚 Additional Resources

- [Google OAuth 2.0 Documentation](https://developers.google.com/identity/protocols/oauth2)
- [Google API Scopes](https://developers.google.com/identity/protocols/oauth2/scopes)
- [OAuth 2.0 Playground](https://developers.google.com/oauthplayground/)

---

<div align="center">

**Need help?** Check the main [README.md](../README.md) or open an issue on GitHub.

Made with ❤️ by the AREA Team

</div>
