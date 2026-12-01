# Deploying QueFore

Architecture: **GitHub → Render (API) + Vercel (frontend) → MongoDB Atlas (database)**.
All three have free tiers suitable for a pilot.

## 1. Push the code to GitHub

Create a new repository, then from the project folder:

```
git init
git add .
git commit -m "Initial QueFore release"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/quefore.git
git push -u origin main
```

Check that no `.env` file appears in GitHub. `.gitignore` should prevent this.

## 2. Deploy the API on Render

1. In Render, choose **New → Blueprint** and select your repository. Render reads
   `server/render.yaml`.
2. In the Render dashboard, set:
   - `MONGODB_URI`: your Atlas connection string.
   - `CLIENT_ORIGIN`: your Vercel URL once you have it (e.g. `https://quefore.vercel.app`).
   - `JWT_SECRET`: generated automatically by the blueprint. Do not share it.
3. Deploy, then open `https://YOUR-API.onrender.com/api/health`.
4. Run the seed once for demonstration data. In the Render **Shell** tab:
   `npm run seed`.

Note: Render's free tier sleeps after inactivity, so the first request may be slow.

## 3. Deploy the frontend on Vercel

1. In Vercel, choose **Add New → Project** and import the repository.
2. Set **Root Directory** to `client`.
3. Framework preset: **Vite**. Build command: `npm run build`. Output: `dist`.
4. Add the environment variable `VITE_API_URL` = `https://YOUR-API.onrender.com/api`.
5. Deploy. `client/vercel.json` makes page refreshes work.
6. Go back to Render and set `CLIENT_ORIGIN` to your Vercel URL, then redeploy the API.

## 4. Check the deployment

- The landing page loads.
- The dashboard lists demonstration locations with the DEMO label.
- Submitting a report shows a confirmation.
- The API health endpoint responds.

## Moving from demonstration data to real data

Demonstration rows have `isDemo: true`. `npm run seed` only removes demonstration rows,
so genuine locations and reports added later are never deleted by it. To remove
demonstration data permanently, delete the rows where `isDemo` is true in Atlas.
