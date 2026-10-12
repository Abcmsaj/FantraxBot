const fs = require('fs');
const { DateTime } = require('luxon');
const { DAILY_EVENTS_FILE } = require('./constants');

// Format today's date in local UK timezone instead of UTC ISO string
function getTodayDate() {
  return DateTime.now().setZone('Europe/London').toFormat('yyyy-MM-dd');
}

function writeJSONFile(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function saveDailyEvents(events) {
  writeJSONFile(DAILY_EVENTS_FILE, events);
  console.log(`<Lineup Checker> [SAVE] Saved ${events.length} events to ${DAILY_EVENTS_FILE}`);
}

module.exports = { getTodayDate, writeJSONFile, saveDailyEvents };