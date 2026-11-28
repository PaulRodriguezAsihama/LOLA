#!/usr/bin/env node
/**
 * deploy-local.js
 *
 * Prepara las claves locales para desplegar el programa Anchor `cattle_platform`
 * en devnet y muestra el program id resultante.
 *
 * No contiene claves: las lee de variables de entorno o de
 * `backend/.env.docker.secrets` (gitignored).
 *
 *   SOLANA_PROGRAM_KEYPAIR       clave base58 (32 bytes) del keypair del PROGRAMA
 *   SOLANA_AUTHORITY_SECRET_KEY  clave base58 (32 bytes) de la wallet de autoridad
 *
 * Alternativa al keypair del programa: `--program-keypair <archivo.json>` con los
 * 64 bytes del keypair.
 *
 * Uso:
 *   node deploy-local.js
 *   node deploy-local.js --program-keypair vault/mi-keypair.json
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const {createPrivateKey, createPublicKey} = require('crypto');
const bs58 = require('bs58').default;

const ROOT = __dirname;
const SECRETS_FILE = path.join(ROOT, 'backend', '.env.docker.secrets');
const SOLANA_CONFIG_DIR = path.join(os.homedir(), '.config', 'solana');
const PROGRAM_KEYPAIR_OUT = path.join(SOLANA_CONFIG_DIR, 'program-keypair.json');
const AUTHORITY_OUT = path.join(SOLANA_CONFIG_DIR, 'id.json');

function parseEnvFile(file) {
  const out = {};
  if (!fs.existsSync(file)) return out;
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

function publicKeyFromSecret(secret) {
  const PKCS8_ED25519_PREFIX = Buffer.from('302e020100300506032b657004220420', 'hex');
  const priv = createPrivateKey({
    key: Buffer.concat([PKCS8_ED25519_PREFIX, Buffer.from(secret)]),
    format: 'der',
    type: 'pkcs8',
  });
  const spki = createPublicKey(priv).export({format: 'der', type: 'spki'});
  return spki.subarray(spki.length - 32);
}

function keypairFromSecretB58(b58, label) {
  const raw = bs58.decode(b58);
  if (raw.length === 64) return [...raw];
  if (raw.length === 32) return [...raw, ...publicKeyFromSecret(raw)];
  throw new Error(`${label}: se esperaban 32 o 64 bytes, se decodificaron ${raw.length}`);
}

function main() {
  const fileEnv = parseEnvFile(SECRETS_FILE);
  const env = name => process.env[name] || fileEnv[name];

  const argv = process.argv.slice(2);
  const flagIdx = argv.indexOf('--program-keypair');
  const programKeypairFile = flagIdx >= 0 ? argv[flagIdx + 1] : null;

  let programKeypair;
  let source;
  if (programKeypairFile) {
    programKeypair = JSON.parse(fs.readFileSync(programKeypairFile, 'utf8'));
    source = programKeypairFile;
  } else {
    const b58 = env('SOLANA_PROGRAM_KEYPAIR');
    if (!b58) {
      console.error(
        'Falta el keypair del programa.\n' +
          '  Defina SOLANA_PROGRAM_KEYPAIR (clave base58 de 32 bytes) o\n' +
          '  ejecute: node deploy-local.js --program-keypair <archivo.json>\n' +
          '\n' +
          'Usar un keypair distinto cambia el program id: actualice\n' +
          'SOLANA_PROGRAM_ID en backend/.env.docker para que apunte al mismo.',
      );
      process.exit(1);
    }
    programKeypair = keypairFromSecretB58(b58, 'SOLANA_PROGRAM_KEYPAIR');
    source = 'SOLANA_PROGRAM_KEYPAIR';
  }
  if (!Array.isArray(programKeypair) || programKeypair.length !== 64) {
    throw new Error(`El keypair del programa debe tener 64 bytes, tiene ${programKeypair && programKeypair.length}`);
  }
  const programPubkey = bs58.encode(Buffer.from(programKeypair.slice(32)));

  const authorityB58 = env('SOLANA_AUTHORITY_SECRET_KEY');
  if (!authorityB58) {
    console.error(
      'Falta SOLANA_AUTHORITY_SECRET_KEY.\n' +
        `  Definala en el entorno o en ${path.relative(ROOT, SECRETS_FILE)}`,
    );
    process.exit(1);
  }
  const authorityKeypair = keypairFromSecretB58(authorityB58, 'SOLANA_AUTHORITY_SECRET_KEY');
  const authorityPubkey = bs58.encode(Buffer.from(authorityKeypair.slice(32)));

  fs.mkdirSync(SOLANA_CONFIG_DIR, {recursive: true});
  if (fs.existsSync(AUTHORITY_OUT)) {
    const current = JSON.parse(fs.readFileSync(AUTHORITY_OUT, 'utf8'));
    const same =
      Array.isArray(current) &&
      current.length === authorityKeypair.length &&
      current.every((b, i) => b === authorityKeypair[i]);
    if (!same) {
      const backup = AUTHORITY_OUT + '.bak';
      fs.copyFileSync(AUTHORITY_OUT, backup);
      console.log('  (wallet anterior respaldada en ' + backup + ')');
    }
  }
  fs.writeFileSync(AUTHORITY_OUT, JSON.stringify(authorityKeypair));
  fs.writeFileSync(PROGRAM_KEYPAIR_OUT, JSON.stringify(programKeypair));

  console.log('Claves escritas:');
  console.log('  keypair del programa :', programPubkey, '(' + source + ')');
  console.log('  autoridad (upgrade)   :', authorityPubkey);
  console.log('  ~/.config/solana/id.json      ->', AUTHORITY_OUT);
  console.log('  program keypair                 ->', PROGRAM_KEYPAIR_OUT);
  console.log('');
  console.log('SOLANA_PROGRAM_ID=' + programPubkey);
  console.log('Si este id no coincide con backend/.env.docker, actualizalo antes de desplegar.');
  console.log('');
  console.log('Deploy:');
  console.log('  cd solana && cargo build-sbf');
  console.log('  solana program deploy --url devnet --program-id ' + PROGRAM_KEYPAIR_OUT + ' \\');
  console.log('    --upgrade-authority ' + AUTHORITY_OUT + ' \\');
  console.log('    --keypair ' + AUTHORITY_OUT + ' \\');
  console.log('    --max-len 800000 target/deploy/cattle_platform.so');
}

try {
  main();
} catch (e) {
  console.error('ERROR:', e.message);
  process.exit(1);
}
