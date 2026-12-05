# Setting up Vercel (Frontend Hosting)

Vercel is the creator of Next.js, making it the absolute best platform for hosting our beautiful frontend. Their "Hobby" plan is 100% free and perfect for our needs.

## Step 1: Put your Code on GitHub
Before deploying to Vercel, your code needs to be stored on GitHub.
1. Go to [GitHub.com](https://github.com/) and sign up if you haven't already.
2. Create a new repository called `ourplaces` and keep it **Private**.
3. Follow the instructions on GitHub to push your local folder to GitHub using Git.

## Step 2: Log into Vercel
1. Go to [Vercel.com](https://vercel.com/) and click **Sign Up**.
2. **Crucial:** Sign up using your GitHub account! This connects the two services immediately.

## Step 3: Import Your Project
1. On your Vercel Dashboard, click the **Add New...** button and select **Project**.
2. You should see a list of your GitHub repositories. Look for your `ourplaces` repository and click **Import**.

## Step 4: Configure the Deployment
1. **Project Name:** Leave it as `ourplaces`.
2. **Framework Preset:** Vercel automatically detects Next.js. Leave it as is.
3. Open the **Environment Variables** dropdown. You need to add one variable here so the frontend knows how to talk to the backend:
   
   * **Name:** `NEXT_PUBLIC_DIRECTUS_URL`
   * **Value:** `[Your Render URL]` (e.g., `https://ourplaces-directus.onrender.com`)
   * *Click Add*

## Step 5: Deploy
1. Click the big **Deploy** button.
2. Vercel will begin building your project. You will see a terminal showing the progress (it usually takes about 1-2 minutes).
3. Once finished, you will see confetti and a preview of your live website!

Click the link to visit your app. It is now live on the internet! Every time you update the code on your computer and push it to GitHub, Vercel will automatically rebuild and update the live website.
