# Graftmotion

The homepage adapts [Polo](https://portfolo.framer.website/) for motion graphics. The original showreel, project videos, covers, contact links and client logos reference the public assets from [Graftmotion](https://graftmotion.com). The local snapshot in `data/original.json` initializes the portfolio. Editing this project does not change the old site.

## Open the local build

Use Node 24 and npm. This workspace has already been installed, built and configured. To restart it from this folder, run `npm start -- -H 127.0.0.1 -p 3124`. Open [the portfolio](http://127.0.0.1:3124) or [the admin](http://127.0.0.1:3124/admin).

On a fresh checkout, run `npm ci`, then `npm run setup` once and `npm run build` before starting. The setup command creates a private `.env.local` and refuses to overwrite an existing file. For development use `npm run dev` on port 3000.

The admin password is the value after `ADMIN_PASSWORD=` in `.env.local`. Keep the entire file private. Changing the password and restarting invalidates existing sessions. The editor is separate from public navigation.

## Publishing workflow

1. Sign in and open **Intro & showreel**. Drop a file from your computer or use **Choose from computer**. A broadly compatible choice is an H.264 MP4 with AAC audio. Changing the reel clears its old poster.
2. Use **Projects** to add videos and covers. Move entries up or down, or hide unfinished work with the eye icon. New projects start at the top. The first six visible projects appear below the reel in a three-column desktop grid. Visitors can expand the gallery in place to see older work. Edit both button labels in Projects. The first two also appear in Recent Work. All visible projects appear on `/projects`.
3. Use **Page layout** to reorder or hide homepage sections below the reel. The separate Projects and Contact pages remain available. Use **Navigation** to edit links and buttons. **Appearance** controls the backdrop, colors, heading font, blur and monochrome covers. **Motion effects** is the main switch for following cursors, magnetic buttons and highlights, and muted hover previews. Each has its own toggle. Enabled effects start automatically on the portfolio. Mouse interactions require a fine pointer. The looping showreel only has a sound toggle. Use the arrow keys or Previous and Next to browse open projects, and Escape to close.
4. **Save draft** keeps a private copy. **Preview** saves and opens that copy. Use **Back to editor** to return. **Publish** updates the public view on the server you are editing. Refresh any other tabs to see the new version.

The public showreel requests muted autoplay and looping playback. Its only on-page control is sound. Device-level playback policies can still override playback. The private editor and individual projects have normal video controls.

### Choosing a cover

In **Projects → Cover** or **Intro & showreel → Poster**, use **Choose from video** once a video is attached. Drag the slider, play or pause the preview, or use the arrow buttons to move by 0.05 seconds. **Use frame** uploads a JPEG from the displayed frame, up to 1920 pixels on its longest side. **Save draft** or **Publish** to keep your selection. **Upload image** and **Replace image** remain available if you prefer a custom cover or the video host blocks frame capture.

### Studio tools

- **Profile** controls the availability light and text. The initial setting is Available. Choose Booked or Hidden when appropriate. Clear the custom text to use the status label automatically.
- **Contact** controls the brief form. It replaces the contact banner while enabled. The project types come from visible Services. In **Navigation**, choose whether the main action goes directly to the form or to the saved link. Draft previews disable submission.
- **Inquiries** displays submitted briefs. Refresh to check for new messages. Mark messages read, delete them, or open an email reply in your mail app. There is no automatic email forwarding. Inbox actions take effect immediately.
- **Analytics** shows the last 7 or 30 UTC days. Page views include repeat visits. Plays count project videos that start in the viewer. Playback time is approximate. Draft previews, hover videos and showreel loops are excluded. Reporting honors Do Not Track and Global Privacy Control. Disabling collection stops new reports after publishing and preserves historical totals.
- **Appearance** controls the navigation highlight, project expansion, transition duration, video glow, starlight intensity and sky tint. Set either intensity to zero to switch it off. A reduced motion preference keeps the sky still and makes pointer feedback immediate. Open `/#motion=on` to enable motion in this browser or `/#motion=system` to return to system preferences. Neither changes the site-wide Motion effects setting.

Hosted activity uses private subcollections under `graftmotion_polo/studio` for inquiries, daily aggregate counters and submission limits. The local version stores test activity in `.storage/studio-activity.json`. Briefs contain personal contact information. Keep this data private and remove old inquiries when they are no longer needed.

## Storage and hosting

Without hosting credentials the app uses `.storage/` in this folder, including local uploads up to 1 GB per file. Back up that directory separately. Published and draft content are separate. Media links are accessible to anyone with the URL, even before you publish a draft. Removing an entry does not erase the media file. Use only portfolio media suitable for public access.

For serverless hosting, set the values listed in `.env.example` in the host's server-side environment and use HTTPS. Use a fresh admin password of at least 12 characters and a random session key of at least 24 characters. Use a Firebase service account JSON string with Firestore access, and the Cloudinary cloud name, API key and secret. Keep those values out of public environment variables and source control. Restrict direct client access to the Firestore collection.

The hosted adapter uses the separate Firestore collection `graftmotion_polo` with documents `draft` and `published` and signs browser uploads into the Cloudinary folder `graftmotion-polo`. It leaves the existing site's `content/main` document intact. Cloud uploads depend on the provider's single-file limits. Deploying the code alone does not migrate content.

### First deployment to the existing Vercel project

1. Check that the local draft and published content match the intended launch selection. Run `npm run migrate` with Node 24 for an offline check of the two content files and the media they reference. Back up both sites before importing.
2. Link the folder to the existing Vercel project for graftmotion.com. Configure the six server-only variables from `.env.example` in Vercel. Use a fresh admin password and session secret. The Firebase value is a single JSON string. Keep service keys out of the repository and deny direct browser writes and reads to the new collection, including any access granted by broader rules.
3. For the local import, save the Firebase service account JSON as `.storage/firebase-service-account.json`. Set `FIREBASE_SERVICE_ACCOUNT_FILE=.storage/firebase-service-account.json`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` in `.env.migration.local`. The importer reads that file only with `--apply`. Process environment values take precedence, and `FIREBASE_SERVICE_ACCOUNT` can supply the JSON directly. Keep these files private. Use a clean source checkout for Vercel builds and keep local build output and backups out of deployments.
4. Run `npm run migrate -- --apply FIREBASE_PROJECT_ID CLOUD_NAME` with both placeholders replaced by the actual IDs. The command checks the target, uploads the referenced local files, and creates both Firestore documents together. It leaves the local copies unchanged and refuses to replace existing documents. A failed import can leave uploaded files in Cloudinary. Retries reuse content-based media IDs.
5. Verify a protected Vercel preview before switching the production domain. Check the showreel, gallery, admin session, draft preview, media and old URLs. Preview and production deployments pointed at the same collection share edits. Keep the previous production deployment available for rollback. If the Vercel project is connected to GitHub, synchronize its production branch with this source so a subsequent push cannot restore the old design.

The temporary labels Motion Study 01 and Motion Study 02 identify two videos with blank titles on the previous site. Profile, service, process, benefit and FAQ copy is editable starter text. Upload a portrait to replace the profile mark and add real testimonials to enable the reviews section.
