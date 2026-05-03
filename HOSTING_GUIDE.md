# 🌍 Estinvents — Global Hosting Guide
## Host your site so EVERYONE can access it (not just localhost)

---

## Overview
- **Backend** → Deploy on [Render.com](https://render.com) (free tier)
- **Frontend** → Deploy on [Vercel.com](https://vercel.com) (free tier)
- **Database** → [MongoDB Atlas](https://cloud.mongodb.com) (free 512MB)

---

## STEP 1 — MongoDB Atlas (Database in the cloud)

1. Go to https://cloud.mongodb.com → Sign up free
2. Create a **Free Cluster** (M0 - 512MB)
3. Under **Database Access** → Add a user with password
4. Under **Network Access** → Add IP: `0.0.0.0/0` (allow all — required for Render)
5. Click **Connect** → **Connect your application** → Copy the URI:
   ```
   mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/estinvents?retryWrites=true&w=majority
   ```
   Save this — you'll need it for the backend.

---

## STEP 2 — Google OAuth (allow your production domain)

1. Go to https://console.cloud.google.com
2. APIs & Services → Credentials → Your OAuth Client
3. Under **Authorized JavaScript Origins**, add:
   - `http://localhost:5173`  (local dev)
   - `https://your-frontend.vercel.app`  (replace with your real Vercel URL after step 4)
4. Under **Authorized redirect URIs**, add the same URLs
5. Save — changes take a few minutes

---

## STEP 3 — Deploy Backend on Render

1. Go to https://render.com → Sign up (use GitHub)
2. Push your project to GitHub if not already done
3. New → **Web Service** → Connect your GitHub repo
4. Configure:
   - **Name**: `estinvents-api`
   - **Root Directory**: `/` (or wherever server.js is)
   - **Environment**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
   - **Instance Type**: Free

5. Add **Environment Variables** (click "Environment"):
   ```
   NODE_ENV=production
   PORT=10000
   MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/estinvents
   GOOGLE_CLIENT_ID=your_google_client_id_here
   VITE_GOOGLE_CLIENT_ID=your_google_client_id_here
   ADMIN_EMAILS=your_email@estin.dz
   ADMIN_SECRET=choose_a_strong_secret_123
   FRONTEND_URL=https://your-frontend.vercel.app
   ```

6. Click **Create Web Service**
7. Wait for deployment → You'll get a URL like:
   `https://estinvents-api.onrender.com`

   ⚠️ **Important**: Free Render services sleep after 15 min of inactivity.
   First request after sleep takes ~30 seconds. Consider upgrading to Starter ($7/month) for production presentations.

---

## STEP 4 — Deploy Frontend on Vercel

1. Go to https://vercel.com → Sign up (use GitHub)
2. New Project → Import your GitHub repo
3. Configure:
   - **Framework Preset**: Vite
   - **Root Directory**: `/` (or your frontend folder)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

4. Add **Environment Variables**:
   ```
   VITE_GOOGLE_CLIENT_ID=your_google_client_id_here
   VITE_API_URL=https://estinvents-api.onrender.com
   ```

5. Click **Deploy**
6. You'll get a URL like: `https://estinvents.vercel.app`

7. **Go back to Google Console** and add this Vercel URL to Authorized Origins!

---

## STEP 5 — Update your .env for local dev

```env
# .env (local development)
PORT=5000
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/estinvents
GOOGLE_CLIENT_ID=your_google_client_id
VITE_GOOGLE_CLIENT_ID=your_google_client_id
ADMIN_EMAILS=your_email@estin.dz
ADMIN_SECRET=your_secret_123
FRONTEND_URL=http://localhost:5173
```

And in your Vite config / frontend:
```env
# .env (frontend, vite reads VITE_ prefix)
VITE_GOOGLE_CLIENT_ID=your_google_client_id
VITE_API_URL=http://localhost:5000
```

---

## STEP 6 — Make yourself Admin

After deploying, run this curl command (replace values):
```bash
curl -X POST https://estinvents-api.onrender.com/api/admin/promote \
  -H "Content-Type: application/json" \
  -d '{"email":"s_boubekeur@estin.dz","secret":"your_ADMIN_SECRET"}'
```

---

## STEP 7 — Custom Domain (Optional)

On Vercel → Settings → Domains → Add your domain
On Render → Settings → Custom Domains → Add your domain

Then add the custom domain to Google OAuth Authorized Origins.

---

## Quick Checklist Before Presentation

- [ ] MongoDB Atlas cluster running, IP whitelist = 0.0.0.0/0
- [ ] Backend deployed on Render, all env vars set
- [ ] Frontend deployed on Vercel, VITE_API_URL points to Render
- [ ] Google OAuth: Vercel URL added to Authorized Origins
- [ ] Admin account promoted via curl
- [ ] Test login from phone/another device to confirm it works globally
- [ ] Test all features: Events, Schedule, Attendance, News, Lost&Found

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| "Réponse serveur invalide" | Set GOOGLE_CLIENT_ID in Render env vars |
| Login works locally but not on Vercel | Add Vercel URL to Google OAuth Origins |
| Database connection fails | Check MongoDB Atlas IP whitelist = 0.0.0.0/0 |
| Render backend sleeping | Make a request to wake it, or upgrade plan |
| Images not loading | Uploads folder resets on Render free tier — use Cloudinary for production |

---

## For Image Persistence (Lost & Found photos)

Render's free tier has an ephemeral filesystem (files reset on redeploy).
For production, add **Cloudinary**:
1. Sign up at https://cloudinary.com (free tier: 25GB)
2. Install: `npm install cloudinary multer-storage-cloudinary`
3. Replace the multer config in server.js with Cloudinary storage

This guide covers everything needed for a successful presentation! 🎉
