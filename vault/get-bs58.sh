#!/bin/bash
node -e '
const fs = require("fs");
const bs58 = require("bs58");
const keypair = JSON.parse(fs.readFileSync(process.env.HOME + "/.config/solana/id.json", "utf8"));
console.log(bs58.encode(Buffer.from(keypair)));
'