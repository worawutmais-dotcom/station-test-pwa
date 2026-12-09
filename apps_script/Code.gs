/* Station Test PWA Google Apps Script backend.
 * Deploy as a Web app: Execute as Me; access restricted to your organization/account.
 * Set neither files nor folders to public. The supplied folder ID stays private.
 */
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const p = body.payload || {};
    if (!p.sheetId || !p.driveFolderId) throw new Error('Missing Sheet or Drive folder ID');
    if (body.action === 'upsertStation') upsertStation_(p);
    else if (body.action === 'upsertTower') upsertTower_(p);
    else if (body.action === 'uploadPhoto') uploadPhoto_(p);
    else throw new Error('Unsupported action');
    return ContentService.createTextOutput(JSON.stringify({ok:true})).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ok:false,error:String(err)})).setMimeType(ContentService.MimeType.JSON);
  }
}

// Read-only round status for the mobile map. It intentionally excludes photos and
// full test payloads so field devices download only the 21-point summary.
function doGet(e) {
  try {
    const sheetId = e.parameter.sheetId;
    const round = e.parameter.round;
    if (!sheetId || !round) throw new Error('Missing sheetId or round');
    const sh = SpreadsheetApp.openById(sheetId).getSheetByName('Station Results');
    const rows = sh && sh.getLastRow() > 1 ? sh.getRange(2,1,sh.getLastRow()-1,sh.getLastColumn()).getValues() : [];
    const stations = rows.filter(r => String(r[1]) === round).map(r => ({stationNo:r[3],stationName:r[4],locationPhotos:r[6],ooklaScreenshots:r[7],updatedAt:r[8]}));
    return ContentService.createTextOutput(JSON.stringify({ok:true,round,stations})).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ok:false,error:String(err)})).setMimeType(ContentService.MimeType.JSON);
  }
}

function getSheet_(id, name, headers) {
  const ss = SpreadsheetApp.openById(id);
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(headers); sh.setFrozenRows(1); sh.getRange(1,1,1,headers.length).setFontWeight('bold').setBackground('#102A43').setFontColor('#FFFFFF'); }
  return sh;
}
function upsertByKey_(sheet, key, values) {
  const last = sheet.getLastRow();
  if (last > 1) {
    const found = sheet.getRange(2,1,last-1,1).createTextFinder(key).matchEntireCell(true).findNext();
    if (found) { sheet.getRange(found.getRow(),1,1,values.length).setValues([values]); return; }
  }
  sheet.appendRow(values);
}
function upsertStation_(p) {
  const h = ['Record Key','Round','Round Date','Station No.','Station Name','Results JSON','Location Photos','Ookla Screenshots','Last Sync'];
  const sh = getSheet_(p.sheetId,'Station Results',h);
  const k = `${p.round.name}|STATION|${p.stationNo}`;
  upsertByKey_(sh,k,[k,p.round.name,p.round.date,p.stationNo,p.stationName,JSON.stringify(p.results||{}),p.photoCount||0,p.ooklaCount||0,new Date()]);
}
function upsertTower_(p) {
  const h = ['Record Key','Round','Round Date','Site ID','Site Name','Latitude','Longitude','Tower Photos','Last Sync'];
  const sh = getSheet_(p.sheetId,'Tower Photos',h);
  const k = `${p.round.name}|TOWER|${p.siteName}`;
  upsertByKey_(sh,k,[k,p.round.name,p.round.date,p.siteName,p.siteNameEng||'',p.latitude,p.longitude,p.photoCount||0,new Date()]);
}
function getFolder_(root, path) {
  let cur = root;
  path.forEach(name => { const it = cur.getFoldersByName(name); cur = it.hasNext() ? it.next() : cur.createFolder(name); });
  return cur;
}
function uploadPhoto_(p) {
  const h = ['Media ID','Round','Entity Type','Entity Name','Category','File Name','Drive URL','Uploaded At'];
  const sh = getSheet_(p.sheetId,'Photo Register',h);
  // Idempotency: if this mediaId was already uploaded, do not create a duplicate Drive file.
  const mediaId = p.mediaId || '';
  if (mediaId) {
    const last = sh.getLastRow();
    if (last > 1 && sh.getRange(2,1,last-1,1).createTextFinder(mediaId).matchEntireCell(true).findNext()) return;
  }
  const root = DriveApp.getFolderById(p.driveFolderId);
  const folder = getFolder_(root,['Station_Test',p.round,p.entityType,p.entityName]);
  const bytes = Utilities.base64Decode(p.base64);
  const blob = Utilities.newBlob(bytes,p.mimeType || 'image/jpeg',p.name || 'photo.jpg');
  const file = folder.createFile(blob);
  // No anyone-with-link permission is created: the file inherits the private folder policy.
  sh.appendRow([mediaId,p.round,p.entityType,p.entityName,p.category,file.getName(),file.getUrl(),new Date()]);
}
