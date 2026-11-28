/**
 * Script para resetear contraseñas de usuarios en la base de datos en ejecución.
 * Lee los archivos Credentials.json (con los nuevos hashes) y actualiza la DB.
 * 
 * Modo de uso:
 *   cd backend
 *   npx ts-node ../scripts/apply-password-reset.ts
 * 
 * O也可以通过 API (si existe un endpoint de admin):
 *   curl -X PATCH http://localhost:5011/users/reset-all-passwords -H "Authorization: Bearer <token>"
 * 
 * Este script asume que los usuarios ya existen en la DB y solo actualiza sus credenciales.
 */

import { createConnection, Connection } from 'typeorm';

// NOTA: Este script es una referencia. La forma correcta de aplicar los cambios
// es reiniciar el backend después de actualizar los archivos JSON de seed.
// 
// Los archivos actualizados:
//   backend/src/seed-data/forDev/Credentials.json
//   backend/src/seed-data/forTest/Credentials.json
//
// Contraseñas:
//   Usuarios USER: User12345!
//   Usuarios ADM:  Admin12345!
//
// Para regenerar los hashes manualmente:
//   node -e "const bcrypt = require('bcryptjs'); const salt = bcrypt.genSaltSync(10); console.log(bcrypt.hashSync('User12345!', salt));"
console.log('=== RESETEO DE CONTRASEÑAS ===');
console.log('');
console.log('Los archivos Credentials.json ya fueron actualizados con los nuevos hashes.');
console.log('');
console.log('Para aplicar los cambios a la base de datos:');
console.log('  1. Opción A: Borrar la DB y reiniciar el backend');
console.log('     - docker compose down -v  (borra volúmenes, incluyendo PostgreSQL)');
console.log('     - docker compose up -d');
console.log('     - El seed se ejecutará automáticamente');
console.log('');
console.log('  2. Opción B: Actualizar contraseñas via SQL');
console.log(`     UPDATE user_credential SET password = '<hash>' WHERE user_id = '<userId>';`);
console.log('');
console.log('  3. Opción C: Usar el endpoint PATCH /users/{id} (solo SUPER)');
console.log('     No cambia contraseñas directamente, pero puedes crear/actualizar usuarios.');
console.log('');
console.log('=== CONTRASEÑAS ===');
console.log('  USER:  User12345!');
console.log('  ADM:   Admin12345!');
console.log('');
console.log('=== USUARIOS DISPONIBLES (forDev) ===');
console.log('  ADMIN:  dkincaidh@abc.net.au  (Darrin Kincaid)');
console.log('  USER:   cbleibaum0@usgs.gov  (Cristine Bleibaum)');
console.log('  ... y 18 usuarios USER más');
