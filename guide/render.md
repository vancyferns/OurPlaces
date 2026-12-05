# Setting up Render (Backend Hosting)

Render is where we will host our **Directus** server. Directus acts as the brain: it takes requests from our Next.js website, saves the text in Neon, and saves the photos in Backblaze B2.

Render has a free tier for Web Services.

## Step 1: Create an Account
1. Go to [Render.com](https://render.com/) and sign up, preferably using GitHub.

## Step 2: Create a Web Service
1. On your Dashboard, click **New** in the top right corner and select **Web Service**.
2. When asked how you want to build, select **Deploy an existing image from a registry**. (Directus is already built as a Docker image!).
3. In the **Image URL** box, type exactly: `directus/directus:11`
4. Click **Next**.

## Step 3: Configure the Service
1. **Name:** `ourplaces-directus`
2. **Region:** Pick a region close to your Neon database (e.g., US East).
3. **Instance Type:** Select **Free ($0/month)**.

## Step 4: Add Environment Variables
Scroll down to the **Environment Variables** section. You need to copy all the variables from your `.env` file here so Render knows how to connect to Neon and Backblaze B2.

Click **Add Environment Variable** for each of these:

* `DB_CLIENT` = `pg`
* `DB_CONNECTION_STRING` = `[Paste your Neon URL]`
* `KEY` = `[Type random gibberish, e.g., 8f8d9... ]`
* `SECRET` = `[Type different random gibberish]`
* `WEBSOCKETS_ENABLED` = `true`
* `STORAGE_LOCATIONS` = `s3`
* `STORAGE_S3_DRIVER` = `s3`
* `STORAGE_S3_KEY` = `[Your Backblaze keyID]`
* `STORAGE_S3_SECRET` = `[Your Backblaze applicationKey]`
* `STORAGE_S3_BUCKET` = `[Your Backblaze Bucket Name]`
* `STORAGE_S3_ENDPOINT` = `[Your Backblaze Endpoint URL, e.g., https://s3.us-east-005.backblazeb2.com]`
* `STORAGE_S3_REGION` = `[Your Backblaze Region, e.g., us-east-005]`
* `CORS_ENABLED` = `true`
* `CORS_ORIGIN` = `*` (or your specific Vercel frontend URL later)

## Step 5: Deploy
1. Click **Create Web Service** at the bottom.
2. Render will take a few minutes to pull the Directus code and start the server.
3. Look at the top left of the page, right under your project name. You will see a URL like `https://ourplaces-directus.onrender.com`. Copy this URL!

## Important Note on Render's Free Tier
Render's free tier spins down after 15 minutes of inactivity. This means if nobody opens your app for a while, the server goes to sleep. When you open the app again, it will take about **30–50 seconds** to wake up. This is perfectly normal! Just refresh the page if it hangs initially.
