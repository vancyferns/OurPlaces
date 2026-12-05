# Setting up Backblaze B2 (S3 File Storage)

Backblaze B2 is a secure, cloud object storage provider that gives you a generous **10 GB of free storage** with absolutely no credit card required. We are using it as an S3-compatible backend to store the digital scrapbook media files—photos, videos, and voice notes.

---

## Step 1: Create a Backblaze Account
1. Go to [Backblaze B2 Cloud Storage](https://www.backblaze.com/b2/cloud-storage.html).
2. Click **Sign Up** (or "Get Started").
3. Register using an email and password. No credit card is required!
4. Check your email inbox for a verification link to confirm your account.

---

## Step 2: Create a Private Bucket
1. Once logged in, go to your Backblaze Dashboard.
2. In the left-hand sidebar under **B2 Cloud Storage**, click on **Buckets**.
3. Click the **Create a Bucket** button.
4. Fill in the options:
   * **Bucket Name:** Choose a unique, lowercase name (e.g., `ourplaces- scrapbook-media-2026`).
   * **Files in Bucket are:** Select **Private**. Directus will handle accessing the files securely and serving them to the Next.js frontend, so your bucket does not need to be public.
   * **Default Encryption:** Leave as **Disable** (or Enable if you want server-side encryption, standard default is fine).
   * **Object Lock:** Leave as **Disable**.
5. Click **Create a Bucket**.

---

## Step 3: Find Your Endpoint and Region
Once your bucket is created, you will see its card in the Buckets list. 

1. Locate the line that says **Endpoint**. It will look like:
   `s3.us-east-005.backblazeb2.com`
2. Save these values:
   * **Endpoint URL:** Add `https://` to the front of your endpoint:
     `https://s3.us-east-005.backblazeb2.com`
   * **Region:** The region is the subdomain part right after `s`, in this case:
     `us-east-005` (or `us-west-004`, etc., depending on where your account was created).

---

## Step 4: Create Application Keys (S3 Credentials)
To connect Directus to Backblaze, you need to generate API keys. Backblaze's Master Key cannot be used for S3 compatibility, so you must create a custom application key.

1. In the left-hand sidebar under **B2 Cloud Storage**, click on **Application Keys**.
2. Scroll down to the bottom of the page and click **Add a New Application Key**.
3. Fill in the wizard:
   * **Key Name:** `directus-storage-key`
   * **Allow Access to Bucket(s):** Select the bucket you created in Step 2.
   * **Access Type:** Select **Read and Write**.
   * **File Name Prefix:** Leave blank.
   * **Duration (Seconds):** Leave blank.
4. Click **Create New Key**.
5. **IMPORTANT:** Copy your keys immediately:
   * **keyID** (This is your `S3_ACCESS_KEY_ID`).
   * **applicationKey** (This is your `S3_SECRET_ACCESS_KEY` — *it will disappear forever once you leave this page!*).

---

## Step 5: Add the Keys to Your Environment
Open your `.env` (or `.env.local` if developing locally) file and paste the values exactly:

```env
# Your Backblaze B2 (S3-Compatible) Storage Credentials
S3_ACCESS_KEY_ID="your_keyID_here"
S3_SECRET_ACCESS_KEY="your_applicationKey_here"
S3_BUCKET_NAME="your_bucket_name_here"
S3_REGION="your_region_here" (e.g. us-east-005)
S3_ENDPOINT="https://s3.your_region_here.backblazeb2.com"
```

You are done! Now, whenever your friend uploads a photo, covers a polaroid, or records a voice note, Directus will upload it directly and securely to your free Backblaze B2 bucket.
