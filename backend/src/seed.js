import dotenv from 'dotenv';
import { pool, query } from './config/db.js';
import { hashPassword } from './utils/hash.js';

dotenv.config();

const seedAdmin = async () => {
  try {
    const adminEmail = 'admin@drivingschool.com';
    const existing = await query('SELECT id FROM users WHERE email = $1', [adminEmail]);

    if (existing.rows.length > 0) {
      console.log('Admin account already exists.');
      return;
    }

    const passwordHash = await hashPassword('Admin@123');
    await query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, is_verified)
      VALUES ($1, $2, $3, $4, 'Admin', TRUE)`,
      ['System Admin', adminEmail, '9999999999', passwordHash]
    );

    console.log('Seeded Admin -> admin@drivingschool.com / Admin@123');
  } catch (err) {
    console.error('Seed failed:', err);
  } finally {
    await pool.end();
  }
};

seedAdmin();