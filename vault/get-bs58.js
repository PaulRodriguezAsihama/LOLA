const fs = require("fs");
const keypair = JSON.parse(fs.readFileSync("/home/paul/.config/solana/id.json", "utf8"));
const bytes = Buffer.from(keypair);
const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
let n = 0n;
for (let i = 0; i < bytes.length; i++) {
  n = (n << 8n) + BigInt(bytes[i]);
}
let result = "";
while (n > 0n) {
  result = alphabet[Number(n % 58n)] + result;
  n = n / 58n;
}
for (let i = 0; i < bytes.length && bytes[i] === 0; i++) {
  result = "1" + result;
}
console.log(result);
