// modules/lineupChecker/test/rssReader.test.js
const { checkRSSAndSend } = require('../rssReader');
const RSSParser = require('rss-parser');

const sentMessages = [];
const mockClient = {
  channels: {
    cache: {
      get: () => ({
        isTextBased: () => true,
        send: (msg) => {
          sentMessages.push(msg);
          console.log(`[MOCK SEND] ${msg}`);
        },
      }),
    },
  },
};

(async () => {
  const now = new Date();
  const postedMatches = new Set();

  // 1. First poll: duplicate #IPSAVL in the same feed + a non-lineup post
  RSSParser.prototype.parseURL = async () => ({
    items: [
      {
        content: 'LINE-UPS | #IPSAVL IPS: Player A, Player B AVL: Player C, Player D',
        isoDate: now.toISOString(),
        pubDate: now.toUTCString(),
      },
      {
        content: 'LINE-UPS | #IPSAVL IPS: Player A, Player B AVL: Player C, Player D',
        isoDate: now.toISOString(),
        pubDate: now.toUTCString(),
      },
      {
        content: 'NOT-A-LINE-UP POST',
        isoDate: now.toISOString(),
      },
    ],
  });

  console.log('[TEST] Poll 1: duplicate in same feed...');
  await checkRSSAndSend(mockClient, postedMatches);
  console.assert(sentMessages.length === 1, `[FAIL] Expected 1 message after poll 1, got ${sentMessages.length}`);
  console.assert(sentMessages[0].startsWith('LINE-UPS | #IPSAVL'), '[FAIL] Expected #IPSAVL to be sent');

  // 2. Second poll in same 15-min window: #IPSAVL again (skip) + #MUNBRE (send)
  RSSParser.prototype.parseURL = async () => ({
    items: [
      {
        content: 'LINE-UPS | #IPSAVL IPS: Player A, Player B AVL: Player C, Player D',
        isoDate: now.toISOString(),
        pubDate: now.toUTCString(),
      },
      {
        content: 'LINE-UPS | #MUNBRE MUN: Player E, Player F BRE: Player G, Player H',
        isoDate: now.toISOString(),
        pubDate: now.toUTCString(),
      },
    ],
  });

  console.log('[TEST] Poll 2: duplicate across polls + new match...');
  await checkRSSAndSend(mockClient, postedMatches);
  console.assert(sentMessages.length === 2, `[FAIL] Expected 2 messages after poll 2, got ${sentMessages.length}`);
  console.assert(sentMessages[1].startsWith('LINE-UPS | #MUNBRE'), '[FAIL] Expected #MUNBRE to be sent');

  // 3. New window (fresh Set): #IPSAVL should be allowed again
  console.log('[TEST] Poll 3: new window allows posting again...');
  await checkRSSAndSend(mockClient, new Set());
  console.assert(sentMessages.length === 4, `[FAIL] Expected 4 messages after new window, got ${sentMessages.length}`);

  console.log('[PASS] rssReader.test.js');
})();