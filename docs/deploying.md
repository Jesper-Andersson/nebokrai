# Deploying

For whoever runs nebokrai.app. Back to the [README](../README.md).

The site runs on Cloudflare Workers, with five D1 databases and a binding
that sends email. `wrangler.jsonc` describes all of it.

| Binding | Database | Holds |
|---|---|---|
| `DB` | `nebokrai-dict-<date>` | the dictionary (`nebokrai.db`) |
| `VESUM` | `nebokrai-vesum-<date>` | VESUM forms (`vesum.db`), apart for its licence |
| `USERS` | `nebokrai-users` | accounts, sessions, saved words |
| `REPORTS` | `nebokrai-reports` | "Report a problem" reports, suggested corrections, ids of accounts deleted lately |
| `STATS` | `nebokrai-stats` | visit, search and error counts |

**Merging into `main` deploys.** Once CI's checks pass on `main`, its
`deploy` job builds the site, publishes it with `wrangler deploy` and checks
that `/` and `/word/voda` answer. Only the newest commit on `main` goes out.
The job needs two secrets on the GitHub environment `production`:
`CLOUDFLARE_API_TOKEN` (made from the "Edit Cloudflare Workers" template) and
`CLOUDFLARE_ACCOUNT_ID`. By hand, from a checkout of `main`:

```sh
npx wrangler login    # once per machine
npm run deploy        # builds, then publishes to nebokrai.app
npx wrangler tail     # live logs
npx wrangler rollback # back to the previous version
```

Before a release, the same job notes what each page for learners says and
compares it with the release before (`scripts/note-pages.ts`). A page whose text
is another gets a new date, and the sitemap gives that date as `<lastmod>`, which
is how Google learns what to read again. A release by hand has no dates in its
sitemap until the next one from `main`.

After a release, the job tells Bing which pages for learners were added,
changed or taken away, through [IndexNow](https://www.indexnow.org)
(`scripts/tell-bing.ts`). Bing passes the addresses on to the other search
engines that take part, Yandex and Seznam among them; Google does not. The
job's log lists what was sent. `static/indexnow.txt` holds the key, which is
public: it only shows that the message comes from whoever runs the site. Word
pages are not told of, because they change with the dictionary and not with a
release. A failure here is a warning, and the pages are told of with the next
release. To see what would be sent, after a build:

```sh
npm run note-pages -- before.json after.json
npm run tell-bing -- before.json after.json   # sends nothing without --send
```

Before the first deploy, and after every rebuild of the dictionary, the data
has to be loaded into D1: see "Publishing to D1" in `data/README.md`.

Things to know:

- **`static/words.json` is not in git.** Make it before building
  (`python3 data/export_wordlist.py nebokrai.db static/words.json`), or the
  deployed site has no word list. No page loads it yet, so the deploys from
  CI, which has no `nebokrai.db`, go out without it. Once a page does, CI
  must get the file another way.
- **The four sign-in values are secrets**, set once with
  `npx wrangler secret put GITHUB_CLIENT_ID` and so on. The redirect address
  to register at each provider is `https://nebokrai.app/auth/callback/github`
  (or `/google`).
- **A new report is announced by email.** The `send_email` binding `MAIL`
  sends it to the address in the secret `REPORT_EMAIL`
  (`npx wrangler secret put REPORT_EMAIL`). Cloudflare delivers only to an
  address verified under Email Routing for `nebokrai.app`, so verify it there
  first. The mail never carries the reporter's own address. Without the
  secret, reports are stored and no mail is sent; to read them, see the
  command at the top of `src/lib/server/reports.ts`.
- **The report form has a bot check**, Cloudflare Turnstile. The widget's
  site key is `TURNSTILE_SITE_KEY` in `src/lib/report.ts`; its secret key is
  the secret `TURNSTILE_SECRET` (`npx wrangler secret put TURNSTILE_SECRET`).
  Without the secret the form shows no check and the server asks for none,
  which is how `npm run dev` runs. The site key works on `nebokrai.app`
  only: to try the check locally, see the test keys in `.env.example`.
- **The site has one address.** `workers_dev` and `preview_urls` are off in
  `wrangler.jsonc`, so there is no `workers.dev` copy reaching the same
  databases.
- **`npm run dev` does not use D1.** It reads `nebokrai.db` and `vesum.db` in
  the repo root, and keeps accounts and reports in `users.db` and
  `reports.db`. To run the built site the way Cloudflare does, load the data
  with `--local` instead of `--remote` (see `data/README.md`), then
  `npm run build && npx wrangler dev`. Wrangler finds the built Worker
  through `.wrangler/deploy/config.json`, which the build writes.
- **The two private databases are backed up every night** by the keeper, below.
  To make a copy by hand as well:
  `npx wrangler d1 export nebokrai-users --remote --output=users.sql`, and the
  same for `nebokrai-reports`. The database does not answer while an export
  runs, so pick a quiet hour. /privacy promises that copies are deleted within
  30 days, and that holds for these too.

## The keeper

`keeper/` is a second Worker, `nebokrai-keeper`. It has no address, only a
clock, and does two things. It is published by hand: a merge does not touch it.

**It looks at the site every five minutes** and sends an email to
`REPORT_EMAIL` when something is wrong twice in a row: a page or a database does not answer,
the night's backup is missing, or a backup holds less than half the accounts of an
earlier one. It writes again when that works, and once a day while it does not.
It also writes when the server has met five or more unexpected errors within an
hour, at most once a day. The site counts those in `nebokrai-stats` by kind and
route (`recordServerError` in `src/lib/server/stats.ts`). Never more than six
mails in 24 hours, and none names a visitor, a word or an address. On the 1st of a month
it says that it is still watching: if that mail does not come, the keeper has
stopped. It cannot tell of an outage of Cloudflare itself, since it runs there.

**It backs up `nebokrai-users` and `nebokrai-reports`** after 01:00 UTC into
the private R2 bucket `nebokrai-backups`, as
`backups/<day>/users.sql.gz` and `reports.sql.gz`, without the login sessions.
A backup is deleted after 28 days. Cloudflare's own
[Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)
can also take a database back to any minute of the last 30 days, and is the
quicker way after a mistake. The backups are for when the database itself is
gone or that fails. They are on the same Cloudflare account, so they do not
help if the account is lost.

### Starting it

Once, from a checkout of `main`, after `npx wrangler login`:

```sh
npx wrangler r2 bucket create nebokrai-backups --jurisdiction eu
npx wrangler r2 bucket lifecycle add nebokrai-backups old-backups backups/ --expire-days 28 --jurisdiction eu
npm run deploy:keeper
npx wrangler secret put REPORT_EMAIL --config keeper/wrangler.jsonc
```

The lifecycle rule deletes old backups even if the keeper has stopped. The
address in the secret must be verified under Email Routing, as for the reports;
it can be the same one. Within five minutes a mail says that the keeper has
started, and the first backups are in the bucket.

After a change in `keeper/`, `npm run deploy:keeper` again. To stop it:
`npx wrangler delete --config keeper/wrangler.jsonc`, which leaves the bucket.

### Putting a backup back

If the database is there and only its content is wrong, try Time Travel first:
`npx wrangler d1 time-travel restore nebokrai-users --timestamp=<time>`. It also
brings back accounts deleted since that time: take out the ids listed in
`deleted_accounts` in `nebokrai-reports` afterwards.

From a backup, into a new database, so that nothing is overwritten:

```sh
npx wrangler r2 object get nebokrai-backups/backups/<day>/users.sql.gz --remote --jurisdiction eu --file users.sql.gz
# The newest reports there are, for the list of accounts deleted since: an export, or the newest backup
npx wrangler d1 export nebokrai-reports --remote --output=reports.sql
npm run restore-backup -- users.sql.gz reports.sql users-restored.sql
npx wrangler d1 create nebokrai-users-<date> --location eeur
npx wrangler d1 execute nebokrai-users-<date> --remote --file users-restored.sql
```

`restore-backup` checks the backup, takes out the accounts deleted after it was
made and says how many rows each table has. Then put the new database's name
and id under `USERS` in `wrangler.jsonc` and in `keeper/wrangler.jsonc`, merge,
and run `npm run deploy:keeper`. Everyone has to log in again. Delete the
downloaded files.

The reports are put back by unpacking `reports.sql.gz` and loading it the same
way. Afterwards clear again the email address of every report closed since the
backup, and any comment or correction someone asked to have removed.
