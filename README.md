# Radiofolio
A mobile-first radio inventory and programming reference application for managing radios, assigned programs, channel information, and programming status across GMRS, amateur radio, and other radio services.

## Radiofolio 0.1 preview

Run `npm ci` and `npm run dev` with Node 24. Use `npm run build` for a self-contained dist/index.html.

Choose a status to filter the inventory. Open a radio to assign a program and record manual confirmation. Import a replacement under the same exact program name to flag previously confirmed units. Each replacement counts as a new revision even if the contents are identical. No previous channel lists are saved.

The first import replaces the fictional demo. Inventory requires Device_ID and Model. Optional columns include Service, Quantity and Program. Quantities above one create numbered units. Channel lists use Location, Name and Frequency or Memory, Display_Name and RX_MHz. Use structured CSV, delimited text or the first worksheet of an XLSX file. A program file should contain one program with unique slots.

This preview uses browser local storage. Keep source files and avoid real sensitive data in testing. Do not commit private files. No cloud sync, hardware verification, channel editing or radio write functionality.

## Publishing to GitHub Pages

Pages serves the repository root on main. Edit the application in src/ and run `npm run pages` before committing changes. Commit the generated root index.html with the source changes. The generated page includes the compiled JavaScript, styles and fonts for hosting under /Radiofolio/. Never copy the development entry point from src/ directly to the site root.

## December 27, 2026 · Inventory and onboarding

- Accept the first-use terms and take the optional tour. More reopens both.
- Add radios or edit their metadata and local photos. Browser IndexedDB stores the collection, migrating existing preview records after a successful write.
- The demo is fictional. Saving a new radio or confirming the first file import replaces the demo. Editing a demo record keeps it in the demo.
- More offers a sample inventory CSV, import guidance and a metadata export. Export does not include photos, channel files or manual confirmations. Programming_Evidence is descriptive only. It cannot mark a radio current.
- Keep private inventory files outside the repository. To roll back the UI, retain the new browser database and export metadata first. The previous preview cannot read IndexedDB.

## December 27, 2026 · Tour and assignment fixes

The guided tour now highlights the corresponding live screens. Program assignments appear even before a channel list is loaded. Open an assignment to import a file under its name. A reference CSV uses Reference_Program, Memory, Display_Name and RX_MHz. It may include several lists with distinct program and memory pairs. Reference imports skip existing lists, never confirm a radio and are for lookup only.

## December 28, 2026 · Program confirmation and imports

Open a radio to edit it directly. Programming status is self-reported. Current means the user confirms the intended program is installed. Needs check indicates no confirmation. Update required indicates a changed program list or a manual flag. The equipment review checkbox is independent. Changing the assignment clears programming confirmation. Cancel discards edits.

Programs can be created without channels. Legacy UV-5R and TYT program labels map to Ham Analog and Ham Digital. Radio model fields are unchanged. Channel pages display 16 entries, with six per program dialog. View only describes app editing capabilities.

Import offers four CSV templates. Inventory combines Radio, Program and Channel rows using Record_Type. Radios match Device_ID without case sensitivity. Programs can assign existing Device_ID values. Channels group by Program or use the selected destination. Imports are reviewed before committing. Replacements apply to the complete included channel lists. Keep source files separately.

## December 28, 2026 · Factory settings and device transfer

Factory settings records the owner's report of stock programming. Unassigned means no assignment has been recorded. Neither changes hardware. CSV radio imports accept Factory settings in Program.

More → Transfer between devices creates an encrypted .radiofolio file using Web Crypto (PBKDF2-SHA256 with 600,000 iterations and a random 16-byte salt, AES-256-GCM with a random 12-byte IV). It includes the complete working collection and theme. Keep the file private and save the password separately. CSV exports are plain text.

On another device, select Restore backup, preview the file and explicitly confirm replacement. This is a snapshot, with no automatic merge or cloud access. An IndexedDB transaction retains one local pre-restore collection for undo. Undo replaces subsequent changes. Browser storage, including recovery data, is outside the encrypted file. Backup size limit is 100 MB.

## December 28, 2026 · PWA and Android 0.2.0 preview

Open the published site online once. Under More, wait for Available offline. Use the browser's install option. The service worker caches the static shell under the project path. Rebuild with npm run pages before publishing and commit index.html and sw.js together with the manifest and icons.

The standalone Android preview packages the same built index.html. It uses a local HTTPS WebView origin and the Android document picker. No Internet permission is requested. Use a current Android System WebView. The preview has its own app data and does not see the browser's collection.

For local Android builds, use npm ci, npm run pages, then bash android/build.sh. Set BT to Android build tools 35, ANDROID_JAR to the platform 35 android.jar, KEYSTORE to a private single-key signing keystore and KS_PASS to its password. Use JDK 17+ or supply ECJ pointing to the Eclipse Java compiler jar. Never commit signing credentials. Output is dist/Radiofolio-0.5.0.apk. Keep the same signing identity for upgrades or export before uninstalling.

### Backup acceptance check

1. Use a small sample collection. Include a photo, one current radio, a factory radio and a channel list.
2. In More, create a password-protected .radiofolio backup. Copy the file to the phone privately.
3. Restore on Android. Confirm wrong passwords leave local records untouched. Check counts before replacing. Check photo, status and channels after relaunch.
4. Change one device name, export from Android and preview the backup in a separate PWA test profile. Restore and test Undo last restore. Always keep an independent backup before replacing real data.

## December 28, 2026 · Radiofolio 0.2.1

- Compact status filters and a quieter dark theme on phones.
- Program cards show device labels. Review a possible name mismatch and save the desired assignment explicitly. Changing assignments clears the installed version until confirmed.
- Channels groups list management under Manage. More collapses imports and CSV export while keeping encrypted transfer visible.
- [Android preview](./downloads/) uses a separate application ID (com.jeffthomasiii.radiofolio.preview021) and temporary signing key. Keep 0.2.0 or the PWA installed while testing. Transfer an encrypted backup manually and verify records before removing an older copy.

## December 29, 2026 · Radiofolio 0.2.2

PNG and WebP uploads keep transparency as PNG. The editor trims near-invisible outer padding to fit tall equipment on cards. JPEG uploads and previously saved JPEGs continue to work. Replace any flattened photo with its transparent original once. The original file on disk stays unchanged.

Use 0.2.2 or newer on both ends for backups containing PNGs. Earlier versions accept JPEG photos only. The Android 0.2.2 preview installs separately as com.jeffthomasiii.radiofolio.preview022. Keep the previous installation until you verify your transfer.

### Photo regression check

1. Choose a PNG with transparent padding and soft edges. Save it on one radio and a JPEG on another.
2. Reload and switch themes. Check the gradient behind the PNG, full antenna, keypad and base.
3. Create an encrypted backup and preview it in an independent test installation. Confirm the photo count before restoring over test data.
4. Restore, reload and verify both images, assignments and statuses. Cancel a replacement and verify the original remains.

## December 29, 2026 · Radiofolio 0.3.0

Open **More → Radio Image Library** to assign a shared image to several radios. The Grey, Quartz and Amber UV-5G Mini illustrations are bundled for offline use. Add your own JPG, PNG or WebP once. Edit a shared image to replace it for all linked radios. Select a radio and expand **Photo** to switch between its shared image and a personal photo. Only the display changes. Program assignments and confirmation status stay intact.

Custom images and links stay local and are included in encrypted transfers. Use 0.3.0 or newer to restore a library. Older backups remain readable. CSV exports omit images. Back up before restoring because restore replaces the receiving collection. Android 0.3.0 uses the 0.2.2 preview package and signing identity.

### Image library regression checks

1. In a scratch collection assign Grey to two radios, cancel a change to Amber, then save the change. Verify both after reload.
2. Assign a custom image to two more radios. Replace the image and check both cards. Save a personal photo on one and switch back and forth.
3. Reimport matching device IDs. Verify the image links remain. Restore an encrypted backup in another profile and compare links and individual photos.
4. Delete a custom image and check that only its links disappear. Restore an older 0.2.2 backup to check compatibility.

## December 31, 2026 · Radiofolio 0.4.0

- Photos already attached to radios and newly saved photos appear in the local Radio Image Library. Select Photo → Model image on another radio to reuse one. Identical photo data is stored once. Detach keeps the image in the library. Deleting a shared library image removes its references.
- Gear tracks one physical item per record. Filter by category or search by item, notes or radio ID. Link radios from Gear or use Linked gear in the radio editor. Links record inventory associations only. Existing Antenna notes stay intact and are not turned into gear automatically.
- Use encrypted transfer between 0.4.0 or newer installations for gear, photos and links. Older backups are accepted. CSV excludes gear and photos. Back up before upgrading and keep your previous backup for rollback.

### Regression checks

1. Save a radio photo in 0.3.0, open 0.4.0 in the same profile and reuse it on a second radio. Reload and verify both cards.
2. Link two antennas to one radio and share one with another. Filter Gear by Antenna and verify both radios on the shared item.
3. Reimport matching device IDs, restore an encrypted backup in a separate profile and compare photos and links. Delete one shared item and confirm that both radios remain.

## December 31, 2026 · Radiofolio 0.5.0

- Gear → Import gear accepts CSV, first-sheet XLSX or delimited text, including the original seven-column gear register. Preview changes and confirm. Gear template downloads a sample. Export gear CSV includes all records, regardless of the current filters. CSV is unencrypted. Photos remain in encrypted backups only.
- Use a unique Gear_ID and Item_name. Matching is by ID, ignoring case and surrounding spaces. For gear already entered manually, align its ID before importing. Blank optional cells preserve existing values. Clear a value in the editor. Repeated IDs within a file reject the import.
- Quantity accepts positive whole numbers, minimums such as 1+, estimates such as 6 inferred and sets such as 1 set. Linked radios apply to the entire row. Use separate IDs to track individual units.
- Ownership, Condition and Storage_location are separate. Legacy Status is retained as provenance. Radio gear and Condition unknown default to Owned, Shared to Shared, Ordered only to Ordered and Broken history to Unknown ownership with Broken condition. Unspecified condition defaults to Unknown. Source evidence is preserved.
- Linked_radios accepts a JSON array of device IDs or semicolon-separated IDs. Import radios first. The preview flags unmatched IDs. Matching links are added without deleting existing links. Unlink in the editor.
- Verify with repeat imports, duplicate and invalid rows, a fresh CSV round trip, photo retention and encrypted backup/restore. Use 0.5.0 on both devices. Before updating, keep a separate encrypted backup for rollback.
