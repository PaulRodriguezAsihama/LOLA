const fs = require('fs');
const path = 'F:\\Projects\\CattleToken\\backend\\src\\solana\\cattle_platform.idl.json';
const idl = JSON.parse(fs.readFileSync(path, 'utf8'));

function fixDefined(obj) {
  if (obj === null || obj === undefined) return;
  if (Array.isArray(obj)) {
    obj.forEach(fixDefined);
    return;
  }
  if (typeof obj === 'object') {
    // Fix { defined: "TypeName" } → { defined: { name: "TypeName" } }
    if (obj.defined && typeof obj.defined === 'string') {
      obj.defined = { name: obj.defined };
    }
    // Also fix { defined: { name: "TypeName", generics: [...] } } — already correct, leave as is
    for (const key of Object.keys(obj)) {
      fixDefined(obj[key]);
    }
  }
}

fixDefined(idl);
fs.writeFileSync(path, JSON.stringify(idl, null, 2) + '\n');

// Count how many defined references exist
const content = fs.readFileSync(path, 'utf8');
const matches = content.match(/"defined":\s*\{/g);
console.log('Fixed. Found ' + (matches ? matches.length : 0) + ' defined references.');
