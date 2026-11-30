# Deploying SkillPass BD

This guide puts the whole app online for a demo using [Render](https://render.com) (free plan) and GitHub Actions. You need a Render account linked to the GitHub repository.

## What gets created

`render.yaml` in the repository root is a Render **Blueprint**. It creates three things:

| Name | What it is |
|---|---|
| `skillpass-db` | PostgreSQL database |
| `skillpass-api` | Django API (Gunicorn), runs migrations on every start |
| `skillpass-web` | React app as a static site with SPA rewrites |

The booking timeouts (24 h to answer a request, 72 h to confirm a finished job) and the job reminders (the evening before, from 6 pm, and about an hour before the time slot) run every 15 minutes from `.github/workflows/timeouts.yml`, which calls a token-protected endpoint. This works on free plans.

## Steps

1. **Create the Blueprint.** In Render: *New* → *Blueprint* → pick the `SkillPass-BD` repository. Render reads `render.yaml`. Click *Apply*.
2. **Check the URLs.** If Render gave your services different names than `skillpass-api` / `skillpass-web`, update these environment variables and redeploy:
   - `skillpass-api`: `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`
   - `skillpass-web`: `VITE_API_BASE_URL`
3. **Fill the private values** in the Render dashboard (they are marked `sync: false`):
   - `SUPPORT_PHONE`, `SUPPORT_WHATSAPP` on `skillpass-api` — shown on the worker Help screen.
   - `VITE_TUTORIAL_VIDEO_URL` on `skillpass-web` — optional YouTube or `.mp4` link.
4. **Connect file storage** (keeps worker photos and NID documents across deploys). See [Supabase file storage](#supabase-file-storage) below.
5. **Create an admin.** Open the `skillpass-api` *Shell* tab and run:
   ```bash
   python manage.py createsuperuser
   ```
   Give the account the admin role in Django admin (`/admin/`) or run
   `python manage.py shell -c "from apps.accounts.models import User; User.objects.filter(is_superuser=True).update(role='ADMIN')"`.
6. **Optional demo data** (only for a demo database):
   ```bash
   python manage.py seed_demo --yes
   ```
   It prints the demo phone numbers, passwords and PINs. Change or remove these accounts before real users join.
7. **Turn on the timeouts job.** In GitHub: *Settings* → *Secrets and variables* → *Actions* → add:
   - `API_URL` = `https://skillpass-api-e339.onrender.com/api/v1`
   - `CRON_TOKEN` = the value Render generated for `CRON_TOKEN` on `skillpass-api`

   Run it once by hand from the *Actions* tab (*Booking timeouts* → *Run workflow*) and check it returns `{"expired": …, "auto_closed": …, "reminders": …}`.
8. **Smoke test.** Open the web URL, register a customer and a worker, book, accept, complete, confirm, review. Check `/api/docs/` loads.

## Things to know about the free plan

- **Sleeping.** The free API sleeps after ~15 minutes without traffic; the first request then takes up to a minute. The timeouts job also wakes it.
- **Uploads need Supabase.** Without the `S3_*` variables, worker photos and verification documents go to the service's disk, which is wiped on every deploy or restart.
- **Database expiry.** Free Render databases expire after a limited time. Export data you want to keep (`pg_dump`).
- `SERVE_MEDIA=true` lets Django serve photos from its own disk. It only matters while Supabase storage is not set up.

## Supabase file storage

Photos and documents are stored in [Supabase Storage](https://supabase.com) through its S3-compatible API. The free plan gives 1 GB and needs no card.

| Bucket | Public | Holds | How it is read |
|---|---|---|---|
| `public-media` | Yes | Worker profile photos | Direct public URL |
| `private-media` | No | NID and skill documents | Only through the API, by the owner or an admin |

1. **Create a project.** In Supabase: *New project*. Pick the region *Southeast Asia (Singapore)*, closest to Bangladesh.
2. **Create the buckets.** *Storage* → *New bucket*:
   - `public-media` with *Public bucket* **on**.
   - `private-media` with *Public bucket* **off**.
3. **Create an access key.** *Project Settings* → *Storage* → *S3 Connection*. Copy the *Endpoint* and *Region*. Under *S3 Access Keys* click *New access key* and copy both values. The secret is shown only once.
4. **Set the variables** on `skillpass-api` in Render (*Environment*), then save and redeploy:

   | Variable | Value |
   |---|---|
   | `S3_ENDPOINT_URL` | The endpoint, e.g. `https://<project-ref>.storage.supabase.co/storage/v1/s3` |
   | `S3_REGION` | The region, e.g. `ap-southeast-1` |
   | `S3_ACCESS_KEY_ID` | Access key ID |
   | `S3_SECRET_ACCESS_KEY` | Secret access key |
   | `S3_PUBLIC_DOMAIN` | `<project-ref>.supabase.co/storage/v1/object/public` (no `https://`, no trailing slash) |
   | `S3_PUBLIC_BUCKET` | Optional, default `public-media` |
   | `S3_PRIVATE_BUCKET` | Optional, default `private-media` |

   `<project-ref>` is the ID in your Supabase project URL.
5. **Check it.** Upload a worker photo, then open the photo. Its URL should start with `https://<project-ref>.supabase.co/storage/v1/object/public/public-media/`. Submit a verification document and open it from the admin queue.

Storage is switched on only when `S3_ENDPOINT_URL` is set. Without it, files go to the local disk, as in development.

The S3 access key can read and write every bucket and bypasses Supabase row-level security. Keep it only in Render. Never commit it, and never put it in a `VITE_*` variable, because those are visible in the browser. If it leaks, delete the key in Supabase and create a new one.

Files uploaded before storage was connected are not moved. Their database rows still point to files that no longer exist, so those workers need to upload their photo again.

Free Supabase projects pause after a week without activity. Restore the project from the Supabase dashboard if uploads stop working.

## Web push notifications

Job alerts, booking updates and reminders are also sent as phone notifications through the browser's own push service (free, no SMS). Push is switched on only when the two VAPID keys are set.

1. **Generate the keys** once, on your computer:
   ```bash
   cd backend
   .venv/Scripts/python manage.py generate_vapid_keys
   ```
   It prints `VAPID_PUBLIC_KEY=…` and `VAPID_PRIVATE_KEY=…`.
2. **Set them on `skillpass-api`** in Render (*Environment*), then save and redeploy:

   | Variable | Value |
   |---|---|
   | `VAPID_PUBLIC_KEY` | The public key |
   | `VAPID_PRIVATE_KEY` | The private key |
   | `VAPID_SUBJECT` | Optional. Defaults to the web app URL. A `mailto:` address also works. |

3. **Check it.** Open the web app on an Android phone in Chrome, log in, and tap **Turn on alerts**. Then trigger a notification (for example, book that user as a worker) and lock the phone. The alert should appear.

Keep the private key only in Render. Anyone who has it can send notifications that look like SkillPass. If it leaks, generate a new pair and replace both keys; every user then has to tap **Turn on alerts** again. Do not change the keys otherwise, for the same reason.

On iPhone, alerts work only after the user adds SkillPass to the Home Screen (Share → Add to Home Screen) and opens it from there. The app shows this hint.

The API only sends to known push services (Google, Mozilla, Apple, Microsoft) and removes a phone's subscription when the push service says it has expired. Logging out removes the subscription for that phone.

## AI assistant

The chat assistant ("Ask SkillPass") has two modes:

- **Demo mode (free, on by default).** Simple rule-based answers: it spots the service and area in Bangla or English, searches real workers, lists the user's own bookings and explains trust scores. No AI and no cost. Set `ASSISTANT_DEMO=false` to hide the assistant completely.
- **AI mode (paid).** Claude through Anthropic's Managed Agents API. It switches on automatically, replacing demo mode, once every setting below is in place.

What it can do: find services and workers, explain trust scores, and read the signed-in user's own bookings. It cannot book, cancel or change anything, and its tools never return phone numbers, addresses or PINs.

### 1. Anthropic account and key

1. Sign up at https://console.anthropic.com, add billing, and set a **monthly spend limit** (*Settings → Limits*), for example $10.
2. Create an API key (*Settings → API keys*).

**Keep the key only in Render and on your own computer.** Never commit it or paste it in chat. Anyone with it can spend your credit. If it leaks, delete it in the Console and create a new one.

### 2. Create the assistant once (on your computer)

```bash
cd backend
set ANTHROPIC_API_KEY=<your key>
.venv/Scripts/python manage.py setup_assistant
```

It prints `ASSISTANT_ENVIRONMENT_ID=…` and `ASSISTANT_AGENT_ID=…`. Run it only once. To change the assistant's instructions or tools later, set those two IDs as well and run the same command again: it updates the existing assistant instead of creating a new one.

### 3. Set the variables on `skillpass-api` in Render

| Variable | Value |
|---|---|
| `ANTHROPIC_API_KEY` | Your API key |
| `ASSISTANT_AGENT_ID` | From step 2 |
| `ASSISTANT_ENVIRONMENT_ID` | From step 2 |
| `ASSISTANT_ENABLED` | `true` |
| `ASSISTANT_DAILY_LIMIT` | Optional. Messages per user per day, default `30` |
| `ASSISTANT_SESSION_BUDGET_CENTS` | Optional. Spend cap per chat in US cents, default `100` ($1) |

Also change the **Start Command** (*Settings → Build & Deploy*) so one long answer does not block other users:

```bash
python manage.py migrate --noinput && gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --worker-class gthread --threads 4 --timeout 120
```

Save and deploy. Log in as a customer: an **Ask SkillPass** button appears at the bottom right.

### Cost and limits

- Each answer costs about 2 US cents (model tokens), plus a small charge for the time the chat is running.
- Limits that keep it cheap: the Console spend limit, `ASSISTANT_DAILY_LIMIT` per user, `ASSISTANT_SESSION_BUDGET_CENTS` per chat (a new chat starts after 24 hours), and one message at a time per user.
- Usage per user and day is in Django admin under *AI assistant → Assistant usages*.
- To switch it off instantly, set `ASSISTANT_ENABLED=false` and redeploy.

## Running the production settings locally

```bash
cd backend
set DJANGO_SETTINGS_MODULE=config.settings.prod
set DJANGO_SECRET_KEY=<a long random value>
set DJANGO_ALLOWED_HOSTS=localhost
python manage.py check --deploy
```

`check --deploy` should report no issues.

## Release tag

After the final pull requests are merged:

```bash
git checkout main
git pull
git tag -a v1.0 -m "SkillPass BD v1.0"
git push origin v1.0
```
