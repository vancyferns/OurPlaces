# Our Places — Database Schema Guide

Because Directus generates highly specific internal IDs for its schema snapshots, it is generally safest to recreate the schema manually in the Directus Admin Panel for your first deployment. 

Here is the exact structure you need to create in Directus under **Settings -> Data Model**.

---

## 1. `memories` (Collection)
This is your core collection for storing places/events.

| Field | Type | Interface | Notes |
|---|---|---|---|
| `id` | UUID | Readonly | Auto-generated |
| `title` | String | Input | Required |
| `description` | Text | Textarea | Optional |
| `date` | Datetime | Datetime | Required |
| `location` | Geometry (Point) | Map | Required for the Memory Map |
| `location_name` | String | Input | E.g., "Paris, France" |
| `cover_image` | File | Image | The polaroid cover |
| `category` | String | Dropdown | Choices: `school`, `travel`, `birthday`, `university`, `everyday` |
| `memory_color` | String | Input | Optional color for the memory card/cover theme (e.g., `sand` or `#RRGGBB`) |
| `created_by` | User Created | User | Tracks who made it |

*(Optional: Add an M2M relationship called `tagged_friends` linking to `directus_users`)*

---

## 2. `thread_entries` (Collection)
This holds all the text, voice, photo, and video messages inside a memory.

| Field | Type | Interface | Notes |
|---|---|---|---|
| `id` | UUID | Readonly | Auto-generated |
| `memory_id` | M2O to `memories` | Dropdown | Links the entry to a specific memory |
| `type` | String | Dropdown | Choices: `text`, `voice`, `photo`, `video`, `reaction` |
| `content` | Text | Textarea | Used for text messages or captions |
| `photos` | Files (O2M/JSON) | Files | Array of image/video IDs |
| `sticky_color` | String | Input | Sticky note theme color (e.g., `sand`, `mint`, or `#RRGGBB`) |
| `voice_note` | File | File | The `.webm`/`.mp3` audio file |
| `is_future_message`| Boolean | Toggle | Default: `false` |
| `unlock_date` | Datetime | Datetime | When the future message unlocks |
| `created_by` | User Created | User | Tracks who posted it |
| `date_created`| Datetime Created| Datetime | Used for sorting the thread |

---

## 3. `memory_capsules` (Collection)
For the time-locked features.

| Field | Type | Interface | Notes |
|---|---|---|---|
| `id` | UUID | Readonly | Auto-generated |
| `title` | String | Input | E.g., "Senior Year" |
| `unlock_date` | Datetime | Datetime | When the capsule can be opened |
| `is_unlocked` | Boolean | Toggle | Default: `false` |
| `memories` | O2M to `memories` | Relational | (Advanced: Create a relational junction) |
| `date_created`| Datetime Created| Datetime | |

---

## Important Settings to Configure

### 1. Public Permissions (Crucial for Images!)
By default, all files in Directus are private. To allow your Next.js app to display images and audio:
1. Go to **Settings -> Roles & Permissions**.
2. Click on the **Public** role.
3. Scroll down to **Directus Files** and grant **Read** access.
4. *(Note: If you want memories to be publicly readable without logging in, grant Read access to `memories` and `thread_entries` here as well).*

### 2. Geometry Field (For Map)
When creating the `location` field on the `memories` collection:
* Select **Geometry** as the database type.
* Select **Point** as the specific geometry type.
* Directus will automatically use PostGIS on Neon DB to power this!
