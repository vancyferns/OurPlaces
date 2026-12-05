# Setting up Neon DB (PostgreSQL)

Neon is a "serverless" PostgreSQL database. It is incredibly fast, easy to use, and completely free to start without requiring a credit card.

## Step 1: Create an Account
1. Go to [Neon.tech](https://neon.tech/) and click **Sign Up**.
2. You can sign up easily using your GitHub, Google, or an email address.

## Step 2: Create a Project
1. Once logged in, click **Create a Project** (or it may prompt you immediately on your first login).
2. **Name:** Give your project a name like `ourplaces-db`.
3. **Database Version:** Postgres 16 (or whatever the latest default is).
4. **Region:** Pick a region that is closest to where you are deploying your backend (e.g., if you are deploying to Render in Ohio, pick US East).
5. Click **Create Project**.

## Step 3: Get your Connection String
1. You will be taken to your project dashboard.
2. Under the **Connection Details** section, you will see a box with a long URL that starts with `postgresql://`.
3. Make sure the toggle says **"Pooled connection"** (this helps if your app gets a lot of traffic) or just copy the default string.
4. Click the "Eye" icon to reveal the hidden password, then copy the entire string.
   
   *It will look something like this:*
   `postgresql://neondb_owner:aBcD1234EfGh@ep-cool-butterfly-a5xy1234.us-east-2.aws.neon.tech/neondb?sslmode=require`

## Step 4: Add it to your App
1. Open the `.env` file in your project folder.
2. Paste that exact string into the `NEON_DATABASE_URL` variable:
   ```env
   NEON_DATABASE_URL="postgresql://neondb_owner:aBcD...aws.neon.tech/neondb?sslmode=require"
   ```

That's it! Your Directus backend will now save all text, users, and memories securely in this Neon database.
