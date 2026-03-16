const SPREADSHEET_ID = 'YOUR_SPREDSHEET_ID';
const SHEET_NAME = 'meal_logs';
const TIMEZONE = 'Asia/Tokyo';

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const body = JSON.parse(raw);

    const timestamp = body.timestamp || new Date().toISOString();
    const mealType = body.meal_type || '';
    const inputText = body.input_text || '';
    const estimatedCalories = Number(body.estimated_calories || 0);
    const confidence = body.confidence || '';
    const itemsJson = JSON.stringify(body.items || []);
    const note = body.note || '';

    const dateObj = new Date(timestamp);
    const date = Utilities.formatDate(dateObj, TIMEZONE, 'yyyy/MM/dd');
    const month = Utilities.formatDate(dateObj, TIMEZONE, 'yyyy-MM');

    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_NAME);

    const colAValues = sheet.getRange('A:A').getValues().flat();
    let lastDataRow = 1;

    for (let i = colAValues.length - 1; i >= 1; i--) {
      if (colAValues[i] !== '') {
        lastDataRow = i + 1;
        break;
      }
    }

    const targetRow = lastDataRow + 1;

    sheet.getRange(targetRow, 1, 1, 9).setValues([[
      timestamp,
      mealType,
      inputText,
      estimatedCalories,
      confidence,
      itemsJson,
      note,
      date,
      month
    ]]);

    return ContentService
      .createTextOutput(JSON.stringify({
        ok: true,
        message: 'saved',
        saved_at: timestamp,
        row: targetRow
      }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({
        ok: false,
        error: String(err)
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}