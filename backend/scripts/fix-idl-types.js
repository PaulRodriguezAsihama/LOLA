const fs = require('fs');
const path = 'F:\\Projects\\CattleToken\\backend\\src\\solana\\cattle_platform.idl.json';
let content = fs.readFileSync(path, 'utf8');
const count = (content.match(/"publicKey"/g) || []).length;
content = content.replace(/"publicKey"/g, '"pubkey"');
fs.writeFileSync(path, content);
console.log('Replaced ' + count + ' occurrences of "publicKey" → "pubkey"');
