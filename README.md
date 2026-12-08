# Station Test PWA

Offline-first static PWA for Tomorrowland Thailand field collection.

## Scope implemented

- 21 independent Station Test points: Pass / No Pass / N/A for VoL, VoNR, VoLTE and CSFB across 5G, 4G and 3G.
- Mandatory real-location photo collection at each Station (GPS deliberately not requested).
- Three Ookla screenshots per RAT at each Station.
- Separate 26-tower `Site.kml` photo register, not mixed with the 21 Station Test points.
- R1 / R2 / R3 creation and comparison; English PPTX export.
- Offline media storage in IndexedDB; test data in browser local storage.
- Google Sheets metadata + private Google Drive photo upload via the included Apps Script backend.

## Publish to GitHub Pages

1. Create a private repository, then upload this `Station_Test_PWA` folder.
2. In **Settings → Pages**, deploy from the `main` branch and `/ (root)`.
3. Open the published URL once while online and choose **Install app** from the browser menu for offline use.

## Connect private Google Drive and Google Sheets

1. Create a Google Sheet in the account that owns the shared Drive folder.
2. Open [script.google.com](https://script.google.com), create a project, and paste `apps_script/Code.gs`.
3. Deploy it as a Web App, executing as your account. Keep access limited to your account/domain.
4. Copy the deployment URL and spreadsheet ID into **Integration settings** in the app.
5. The configured Drive folder ID is already set to `1DtzDd3UBNFGFmbhv7f-EjJqkzTA9Yjhl`.

The backend creates these Google Sheet tabs on first sync:

- `Station Results`
- `Tower Photos`
- `Photo Register`

Photos remain private: the script does not create public links or modify sharing permissions.

## Important deployment limitation

GitHub Pages can host the PWA but cannot itself securely store data or photos. The Apps Script deployment is the required private bridge to Google Sheets and Google Drive. The app queues entries locally if that bridge is not configured.
