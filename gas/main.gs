const SPREADSHEET_ID = '1xCVTuAC4T1NsmoXZfcmaUnrH5vX4gCQ1TomiEYFppO8';
const SHEET_NAME = 'meal_logs';
const TIMEZONE = 'Asia/Tokyo';

function doPost(e) {
  const lock = LockService.getScriptLock();

  try {
    // 連続保存・同時実行対策
    lock.waitLock(10000);

    const raw = e && e.postData && e.postData.contents
      ? e.postData.contents
      : '{}';

    const body = JSON.parse(raw);

    const timestamp = body.timestamp || new Date().toISOString();
    const mealType = body.meal_type || '';
    const inputText = body.input_text || '';
    const estimatedCalories = Number(body.estimated_calories || 0);
    const confidence = body.confidence || '';
    const itemsJson = JSON.stringify(body.items || []);
    const note = body.note || '';

    const dateObj = new Date(timestamp);

    if (isNaN(dateObj.getTime())) {
      throw new Error('Invalid timestamp: ' + timestamp);
    }

    const date = Utilities.formatDate(dateObj, TIMEZONE, 'yyyy/MM/dd');
    const month = Utilities.formatDate(dateObj, TIMEZONE, 'yyyy-MM');

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName(SHEET_NAME);

    if (!sheet) {
      throw new Error('Sheet not found: ' + SHEET_NAME);
    }

    const rowValues = [
      timestamp,
      mealType,
      inputText,
      estimatedCalories,
      confidence,
      itemsJson,
      note,
      date,
      month
    ];

    // appendRowで末尾に安全に追記
    sheet.appendRow(rowValues);

    const savedRow = sheet.getLastRow();

    return ContentService
      .createTextOutput(JSON.stringify({
        ok: true,
        message: 'saved',
        saved_at: timestamp,
        row: savedRow
      }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({
        ok: false,
        error: String(err),
        stack: err && err.stack ? String(err.stack) : ''
      }))
      .setMimeType(ContentService.MimeType.JSON);

  } finally {
    try {
      lock.releaseLock();
    } catch (e) {
      // lock未取得・すでに解放済みの場合のエラー回避
    }
  }
}