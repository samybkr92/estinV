# Estinvents — ESTIN Campus Platform

## Quick Start

### 1. Copy env file
```bash
cp .env.example .env
# Then edit .env with your Google OAuth Client ID
```

### 2. Install dependencies
```bash
# Backend
npm install

# Frontend
npm install  # (same package.json for Vite)
```

### 3. Run
```bash
# Backend (terminal 1)
node server.js

# Frontend (terminal 2)
npm run dev
```

### 4. Google OAuth Setup
1. Go to https://console.cloud.google.com
2. Create OAuth 2.0 Client ID (Web application)
3. Add `http://localhost:5173` to Authorized JavaScript Origins
4. Copy the Client ID to both `VITE_GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_ID` in your `.env`

### 5. Set yourself as admin
```bash
curl -X POST http://localhost:5000/api/admin/promote \
  -H "Content-Type: application/json" \
  -d '{"email":"youremail@estin.dz","secret":"your_ADMIN_SECRET"}'
```

## Token Invalid Fix
If you get "Token Google invalide":
- Make sure BOTH `VITE_GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_ID` are set in `.env`
- Make sure `http://localhost:5173` is in your Google Console authorized origins
- Restart `node server.js` after editing `.env`

## Roles
| Role | How | Can |
|------|-----|-----|
| admin | ADMIN_EMAILS env var | Everything |
| administration | ADMINISTRATION_EMAILS env var | Events, schedule, attendance, news |
| professor | Self-selected on first login | Events, schedule, attendance, news |
| club_member | Auto-detected from club email format | Events, news |
| student | Self-selected on first login | View + lost & found |
