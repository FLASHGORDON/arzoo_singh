/**
 * Revive Makeovers: save website enquiries to a Google Sheet.
 *
 * Setup (once):
 *   1. Create a Google Sheet. Then go to Extensions → Apps Script.
 *   2. Delete the sample code, paste this whole file in and click Save.
 *   3. Optional: put Arzoo's email in NOTIFY_EMAIL to get an email for every enquiry.
 *   4. Click Deploy → New deployment → type "Web app".
 *        Execute as: Me
 *        Who has access: Anyone
 *      Click Deploy, approve the permissions and copy the Web app URL (ends in /exec).
 *   5. Paste that URL into CONFIG.formEndpoint in script.js.
 *
 * If you edit this script later: Deploy → Manage deployments → edit (pencil) →
 * Version: "New version" → Deploy. The URL stays the same.
 */

const SHEET_NAME = "Enquiries";
const NOTIFY_EMAIL = ""; // e.g. "bookings@example.com"; leave empty for no emails

const HEADERS = [
  "Submitted at", "Name", "Reason", "Wedding date", "Date not fixed",
  "City / venue", "Interested in", "Phone / WhatsApp", "Email", "Message",
];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    }

    const row = [
      new Date(),
      clean(d.name),
      clean(d.reason),
      clean(d.date),
      d.dateUnsure ? "Yes" : "",
      clean(d.city),
      clean((d.interest || []).join(", ")),
      clean(d.phone),
      clean(d.email),
      clean(d.message),
    ];
    sheet.appendRow(row);

    if (NOTIFY_EMAIL) {
      const body = HEADERS.slice(1).map((h, i) => `${h}: ${row[i + 1] || "-"}`).join("\n");
      MailApp.sendEmail({
        to: NOTIFY_EMAIL,
        subject: `New enquiry: ${d.name || "website"} (${d.reason || ""})`,
        body: body + `\n\nAll enquiries: ${ss.getUrl()}`,
        replyTo: d.email || undefined,
      });
    }

    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Visiting the URL in a browser shows this, so you can check it's deployed.
function doGet() {
  return json({ ok: true, message: "Revive Makeovers enquiry endpoint is live." });
}

// Stop text like "=HYPERLINK(...)" being run as a spreadsheet formula, and cap the length.
function clean(v) {
  const s = String(v == null ? "" : v).slice(0, 2000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
