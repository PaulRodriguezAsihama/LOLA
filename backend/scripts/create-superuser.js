#!/usr/bin/env node
/**
 * Script para crear superuser: super@cattletoken.local
 * Ejecutar desde backend/: node scripts/create-superuser.js
 * O dentro del contenedor: docker exec -it cattletoken-backend node scripts/create-superuser.js
 */

const { DataSource } = require('loopback-datasource-juggler');
const { juggler } = require('@loopback/repository');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

// Configuración DB (ajustar si usas .env diferente)
const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASS || 'postgres123',
  database: process.env.DB_NAME || 'potosi',
};

const SUPERUSER = {
  email: 'super@cattletoken.local',
  name: 'Super',
  lastName: 'Admin',
  role: 'SUPER',
  password: 'SuperAdmin2024!', // Cambia esto por una password segura
  emailVerified: true,
};

async function createSuperUser() {
  const ds = new juggler.DataSource({
    name: 'db',
    connector: 'postgresql',
    ...DB_CONFIG,
  });

  await new Promise((resolve, reject) => {
    ds.connect(err => err ? reject(err) : resolve());
  });

  console.log('🔌 Conectado a PostgreSQL');

  // Verificar si ya existe
  const existing = await new Promise((resolve, reject) => {
    ds.connector.execute(
      'SELECT id FROM users WHERE email = $1',
      [SUPERUSER.email],
      (err, res) => err ? reject(err) : resolve(res)
    );
  });

  if (existing.length > 0) {
    console.log('⚠️  Usuario ya existe:', existing[0].id);
    
    // Actualizar rol a SUPER si no lo tiene
    await new Promise((resolve, reject) => {
      ds.connector.execute(
        'UPDATE users SET role = $1, "emailVerified" = true WHERE email = $2',
        [SUPERUSER.role, SUPERUSER.email],
        (err, res) => err ? reject(err) : resolve(res)
      );
    });
    console.log('✅ Rol actualizado a SUPER');
  } else {
    // Crear usuario
    const userId = uuidv4();
    await new Promise((resolve, reject) => {
      ds.connector.execute(
        `INSERT INTO users (id, email, name, "lastName", role, "emailVerified", blocked, "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, false, NOW(), NOW())`,
        [userId, SUPERUSER.email, SUPERUSER.name, SUPERUSER.lastName, SUPERUSER.role, SUPERUSER.emailVerified],
        (err, res) => err ? reject(err) : resolve(res)
      );
    });
    console.log('✅ Usuario creado:', userId);

    // Crear credencial (password hasheado con bcrypt)
    const hashedPassword = await bcrypt.hash(SUPERUSER.password, 10);
    const credId = uuidv4();
    await new Promise((resolve, reject) => {
      ds.connector.execute(
        `INSERT INTO user_credentials (id, password, "isGoogleLogin", active, "userId", "createdAt", "updatedAt")
         VALUES ($1, $2, false, true, $3, NOW(), NOW())`,
        [credId, hashedPassword, userId],
        (err, res) => err ? reject(err) : resolve(res)
      );
    });
    console.log('✅ Credencial creada (bcrypt)');
    console.log('📧 Email:', SUPERUSER.email);
    console.log('🔑 Password:', SUPERUSER.password);
  }

  await new Promise((resolve, reject) => {
    ds.disconnect(err => err ? reject(err) : resolve());
  });
  console.log('🔌 Desconectado');
}

createSuperUser().catch(err => {
  console.error('❌ Error:', err);
  process.exit(1);
});