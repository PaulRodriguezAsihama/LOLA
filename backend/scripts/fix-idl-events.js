const crypto = require('crypto');
const fs = require('fs');
const path = 'F:\\Projects\\CattleToken\\backend\\src\\solana\\cattle_platform.idl.json';
const idl = JSON.parse(fs.readFileSync(path, 'utf8'));

// 1. Add discriminators to events (sha256("event:EventName")[..8])
let eventChanged = 0;
idl.events.forEach(ev => {
  const hash = crypto.createHash('sha256').update('event:' + ev.name).digest();
  const discriminator = Array.from(hash.slice(0, 8));
  if (!ev.discriminator || JSON.stringify(ev.discriminator) !== JSON.stringify(discriminator)) {
    ev.discriminator = discriminator;
    eventChanged++;
  }
});

// 2. Add type definitions for events
const eventTypes = idl.events.map(ev => ({
  name: ev.name,
  type: {
    kind: 'struct',
    fields: ev.fields.map(f => ({
      name: f.name,
      type: f.type
    }))
  }
}));

const existingNames = idl.types.map(t => t.name);
const typesToAdd = eventTypes.filter(t => !existingNames.includes(t.name));
idl.types.push(...typesToAdd);

fs.writeFileSync(path, JSON.stringify(idl, null, 2) + '\n');
console.log('Events discriminators updated: ' + eventChanged);
console.log('Event type definitions added: ' + typesToAdd.length);
