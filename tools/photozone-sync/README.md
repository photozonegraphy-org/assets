# PhotoZone Sync

Back up a folder to PhotoZone Cloud, restore it, or keep both the same. Runs on your own computer at the time you choose.

Install (needs Node 18 or newer):
- Windows (PowerShell): `iex (New-Object Net.WebClient).DownloadString('https://cdn.photozonegraphy.com/tools/photozone-sync/install.ps1')`
- macOS and Linux: `curl -fsSL https://cdn.photozonegraphy.com/tools/photozone-sync/install.sh | sh`
- Or with npm: `npm i -g photozone-sync`

Then:
1. Make an API token in Settings, PhotoZone Cloud. Allow: see folders and files, create folders, upload files.
2. `photozone-sync login`
3. `photozone-sync add photos --local "D:\Photos" --cloud "Backups/Photos" --mode backup --at 02:00`
4. `photozone-sync run photos --dry-run` to see what would happen, then `photozone-sync run photos`.

Modes: backup (computer to Cloud), restore (Cloud to computer), sync (both). Nothing is ever deleted. `--prune` only moves files to the Cloud trash or to a `.photozone-trash` folder.
Replaced versions of a file stay in the Cloud trash, so you can bring an older one back.

Options on `add`: `--exclude "*.tmp,Cache/"`, `--include "*.cr3,*.jpg"`, `--max-mb 500`, `--limit-mbps 20`, `--threads 3`, `--prune`. A `.pzignore` file inside the folder (one pattern per line) works too.

Jobs made on the website (Settings, Backup and Sync): `photozone-sync link NAME --local "D:\Photos"` links one to a folder on this computer. The website then controls the Cloud folder, mode, time and filters, and has a Run now button. `photozone-sync watch` stays open and starts those jobs at their time or when you press Run now.

Encryption: add `--encrypt` (with `--keyfile FILE`, or set `PZ_PASSPHRASE`) to a backup or restore job. Files are locked on this computer with AES-256-GCM before upload and stored as `.pze` files; restore unlocks them. Lose the passphrase and nobody can open the backup, not even us. `photozone-sync decrypt FILE.pze OUT` opens one file. Encrypted jobs cannot be two-way sync.

Repeat times: a website job can run once a day, or every 30 minutes, hour, 6 hours or 12 hours. Frequent jobs first check your folder for changes and only contact the server when something is new, so most runs cost nothing. Keep `photozone-sync watch` running.

Keep it running by itself: `photozone-sync service install` makes it start when you sign in (no window), restart if it stops, and make up any run that was missed while the computer was off or asleep. `service status` shows if it is watching, `service remove` turns it off. It runs while you are signed in to the computer.

Getting files back (Cloud to computer): make a job in Restore mode (Cloud folder to a folder on the computer), or Sync for both ways. Restore never overwrites a newer file on the computer: it saves the Cloud copy next to it.

Other commands: `list`, `schedule NAME --at 02:00`, `remove NAME`, `logs -n 100`, `status`.
Logs are kept on your computer (60 days) and a summary of every run shows in Settings, PhotoZone Cloud, Backups and sync.


## New in 1.6

- `photozone-sync setup` opens a folder window for each website job that is not linked yet, so nobody has to type a path. `photozone-sync link NAME` does the same for one job.
- `photozone-sync doctor` checks Node, the token, the jobs, the folders, the free disk space and whether the watcher is running, and says what to fix.
- Job options set on the website: skip hidden files, wait until a file has not changed for N minutes, files at the same time, max files per run, quiet hours, chosen weekdays, a safety stop for removals and failure alerts.
- Safety stop: files are never moved to the trash when any file failed in the run, when the folder looks empty or disconnected, or when more than the chosen share of files would go.

## New in 1.8

- Live progress: while a job runs, Settings, Backup and Sync shows the step, the current file, files and size done, speed and time left, and has a Stop button. Run now starts within about 15 seconds.
- The shortest repeat is 30 minutes (older 5 and 15 minute jobs became 30).
- Big downloads go straight to disk instead of through memory.
- Mac: the installer adds the command to your PATH; the background service waits 30 s before a restart. Give Terminal / node access to your folders (see the guide).

## New in 1.7

- Space check before anything moves: the Cloud says whether the free space, the biggest file and the file size limit fit, and this computer checks its own free disk space before a restore (and the temporary folder before locking a big file). If something does not fit, nothing is transferred and the reason is logged and reported.
- Big files (video, RAW, archives, up to 200 GB each) go up in parts. If the connection drops, the parts that arrived are kept and the next run (or the retry after a minute) sends only the missing parts, for up to 11 hours.
- The tool refuses to talk to any address that is not https (except localhost for testing).
