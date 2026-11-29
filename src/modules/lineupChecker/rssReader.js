const RSSParser = require('rss-parser');
const { CHANNEL_ID, RSS_URL } = require('./constants');
const { formatLineupMessage } = require('./formatter');

const parser = new RSSParser();

function getMatchKey(content) {
  const matchTag = content.match(/\|\s*(#\w+)/i);
  if (matchTag) return matchTag[1].toUpperCase();

  const teams = [...content.matchAll(/\b([A-Z]{2,3}):/g)].map((m) => m[1]);
  if (teams.length >= 2) return teams.slice(0, 2).sort().join('-');

  return null;
}

async function checkRSSAndSend(client, postedMatches = new Set()) {
  try {
    const feed = await parser.parseURL(RSS_URL);
    const channel = client.channels.cache.get(CHANNEL_ID);
    if (!channel || !channel.isTextBased()) {
      return console.warn('<Lineup Checker> [WARN] Discord channel not found or not text-based.');
    }

    const now = Date.now();
    let newPosts = 0;

    for (const item of feed.items) {
      const content = item.content || '';
      const pubDate = new Date(item.isoDate).getTime();

      if (content.trim().includes('LINE-UPS') && pubDate <= now && now - pubDate <= 65000) {
        const matchKey = getMatchKey(content);

        if (matchKey && postedMatches.has(matchKey)) {
          console.log(`<Lineup Checker> [SKIP] Duplicate LINE-UPS post for ${matchKey}`);
          continue;
        }

        const message = formatLineupMessage(content);
        await channel.send(message);
        if (matchKey) postedMatches.add(matchKey);

        console.log(`<Lineup Checker> [SEND] Sent LINE-UPS post published at ${item.pubDate}`);
        newPosts++;
      }
    }

    if (newPosts === 0) {
      console.log('<Lineup Checker> [INFO] No new LINE-UPS posts in the last minute.');
    }
  } catch (err) {
    console.error('<Lineup Checker> [ERROR] Failed RSS check:', err.message);
  }
}

module.exports = { checkRSSAndSend };