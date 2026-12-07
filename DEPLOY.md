# Going live (free): Firebase + Vercel

About 15 minutes, all free, no credit card needed.

- **Firebase** (by Google) stores the data and handles login. Free "Spark" plan.
- **Vercel** hosts the website and redeploys automatically every time you push to GitHub. Free "Hobby" plan.

---

## 1. Create the Firebase project

1. Go to <https://console.firebase.google.com> and sign in with your Google account.
2. **Create a project** → name it e.g. `whats-her-mood` → you can turn **off** Google Analytics → Create.
3. Left menu **Build → Authentication → Get started**:
   - **Sign-in method** tab → enable **Google** (pick your support email) → Save.
   - Enable **Email/Password** too → Save. (Useful if the Google popup ever misbehaves on iPhone.)
4. Left menu **Build → Firestore Database → Create database**:
   - Location: **asia-south1 (Mumbai)**, or whatever is closest to you.
   - Start in **production mode**.
   - Open the **Rules** tab, replace everything with the contents of [`firestore.rules`](firestore.rules), and click **Publish**.
     This rule makes sure each account can only ever see its own data.
5. Gear icon → **Project settings** → **General** → scroll to **Your apps** → click the **`</>`** (Web) icon → name it → **Register app** (skip Firebase Hosting).
   You'll see a `firebaseConfig` block. Keep that tab open; you need 4 values from it:

   | firebaseConfig key | Environment variable |
   |---|---|
   | `apiKey` | `VITE_FIREBASE_API_KEY` |
   | `authDomain` | `VITE_FIREBASE_AUTH_DOMAIN` |
   | `projectId` | `VITE_FIREBASE_PROJECT_ID` |
   | `appId` | `VITE_FIREBASE_APP_ID` |

   These values are not secrets (they end up in the website anyway). The Firestore rule is what protects the data.

### Optional: try it locally first
Copy `.env.example` to `.env.local`, paste the 4 values, and run `npm run dev`. You'll get the login screen, and data goes to Firebase.
(`.env.local` is git-ignored.)

## 2. Put it on Vercel

1. Make sure the latest code is pushed to your GitHub repo.
2. Go to <https://vercel.com/signup> → **Continue with GitHub**.
3. **Add New… → Project** → import the `whats-her-mood` repo.
4. Framework preset should say **Vite** automatically. Leave build settings as they are.
5. No environment variables needed: the build reads them from [`.env.production`](.env.production). (Using your own Firebase project? Put your 4 values there first.)
6. Click **Deploy**. In about a minute you get a link like `https://whats-her-mood.vercel.app`.

## 3. Allow your new domain to sign in

Firebase console → **Authentication → Settings → Authorized domains → Add domain** → paste your Vercel domain (e.g. `whats-her-mood.vercel.app`, without `https://`).

Without this, Google sign-in on the live site will fail with `auth/unauthorized-domain`.

## 4. Put it on your iPhone home screen

1. Open the link in **Safari** and sign in.
2. Tap **Share** → **Add to Home Screen** → Add.

It now opens full-screen with its own icon, like an app. Sign in on your laptop with the same account and everything is synced.

> If "Continue with Google" doesn't work inside the home-screen app, use **email + password** instead (create the account once, from any device).

## Moving data from the old version

If you used the old local version in a browser, open the new site **in that same browser**. The home screen offers to **Import** the old periods into a profile.
Otherwise use **Export** on one device and **Import** on another.

## Free plan limits (you won't come close)

- Firestore: 1 GiB storage, 50k reads / 20k writes per day. A profile with years of logs is a few KB.
- Vercel Hobby: personal, non-commercial use, 100 GB bandwidth/month.
- Neither one pauses for inactivity, so the site is always available.
