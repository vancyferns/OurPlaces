# Setting up Resend (Email API)

Resend is an API for sending emails. Directus uses this to send password reset links and user invitation emails.

It gives you 3,000 free emails per month (100 per day).

## Step 1: Create an Account
1. Go to [Resend.com](https://resend.com/) and click **Get Started**.
2. Sign up with GitHub or an email address.

## Step 2: Get your API Key
1. On your Dashboard, look at the sidebar on the left and click **API Keys**.
2. Click **Create API Key**.
3. Name it `directus` and give it `Full access`.
4. Click **Add**.
5. Copy the generated key. It usually starts with `re_`. **Save this, as you will only see it once!**

## Step 3: Add it to Directus (Backend)
1. If you are using the `.env` file for Docker, add the key there:
   ```env
   RESEND_API_KEY="re_..."
   ```
2. If you are deploying Directus on Render, go to your Render Environment Variables and set:
   * `EMAIL_SMTP_PASSWORD` = `[Paste your Resend API Key]`

*(Note: If you don't care about sending password resets or user invites right now, you can completely skip setting up Resend. Directus will still work fine without email functionality!)*
