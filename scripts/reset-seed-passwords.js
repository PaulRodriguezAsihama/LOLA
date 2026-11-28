/**
 * Script para reemplazar las contraseñas de los usuarios seed con contraseñas conocidas.
 * 
 * Los usuarios con rol USER usan "User12345!"
 * Los usuarios con rol ADM usan "Admin12345!"
 * 
 * Ejecutar: node scripts/reset-seed-passwords.js
 */

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const USER_PASSWORD = 'User12345!';
const ADMIN_PASSWORD = 'Admin12345!';

// Generar hashes
const salt = bcrypt.genSaltSync(10);
const userHash = bcrypt.hashSync(USER_PASSWORD, salt);
const adminHash = bcrypt.hashSync(ADMIN_PASSWORD, salt);

console.log(`Password para USERS: ${USER_PASSWORD}`);
console.log(`Hash: ${userHash}`);
console.log(`Password para ADMINS: ${ADMIN_PASSWORD}`);
console.log(`Hash: ${adminHash}`);
console.log('');

// Procesar archivos
const credFiles = [
  { path: 'backend/src/seed-data/forDev/Credentials.json', usersPath: 'backend/src/seed-data/forDev/Users.json' },
  { path: 'backend/src/seed-data/forTest/Credentials.json', usersPath: 'backend/src/seed-data/forTest/Users.json' },
];

for (const { path: credPath, usersPath } of credFiles) {
  const fullCredPath = path.resolve(__dirname, '..', credPath);
  const fullUsersPath = path.resolve(__dirname, '..', usersPath);

  if (!fs.existsSync(fullCredPath)) {
    console.log(`✗ No encontrado: ${credPath}`);
    continue;
  }

  const credentials = JSON.parse(fs.readFileSync(fullCredPath, 'utf8'));
  const users = JSON.parse(fs.readFileSync(fullUsersPath, 'utf8'));

  // Crear un mapa de userId -> user para saber el rol
  const userMap = {};
  for (const user of users) {
    userMap[user.id] = user;
  }

  let updatedCount = 0;
  for (const cred of credentials) {
    const user = userMap[cred.userId];
    const isAdmin = user && (user.role === 'ADM' || user.role === 'SUPER');
    cred.password = isAdmin ? adminHash : userHash;
    updatedCount++;
  }

  fs.writeFileSync(fullCredPath, JSON.stringify(credentials, null, 2) + '\n');
  
  // Contar cuántos ADM vs USER se actualizaron
  const adminCount = credentials.filter(c => {
    const user = userMap[c.userId];
    return user && (user.role === 'ADM' || user.role === 'SUPER');
  }).length;

  console.log(`✓ ${credPath}`);
  console.log(`  → ${updatedCount} credenciales actualizadas (${adminCount} ADM, ${updatedCount - adminCount} USER)`);
  console.log('');
}

// Verificar que los hashes funcionan
console.log('--- VERIFICACIÓN ---');
for (const { path: credPath } of credFiles) {
  const fullCredPath = path.resolve(__dirname, '..', credPath);
  const credentials = JSON.parse(fs.readFileSync(fullCredPath, 'utf8'));
  const testPassword = credentials[0].password;
  const testResult = bcrypt.compareSync('User12345!', testPassword);
  console.log(`${credPath}: el primer pass coincide con User12345! => ${testResult}`);
}

console.log('');
console.log('✅ Listo! Los seed users ahora tienen contraseñas conocidas.');
