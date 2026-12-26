import 'dotenv/config';
import { pool, query } from './config/db.js';
import { hashPassword } from './utils/hash.js';

const seedUsers = [
  {
    full_name: 'System Admin',
    email: 'admin@drivingschool.com',
    phone: '919999999999',
    password: process.env.ADMIN_PASSWORD || 'Admin@123',
    role: 'Admin',
  },
  {
    full_name: 'Front Desk Staff',
    email: 'staff@drivingschool.com',
    phone: '919888888888',
    password: process.env.STAFF_PASSWORD || 'Staff@123',
    role: 'Staff',
  },
  {
    full_name: 'Rajesh Instructor',
    email: 'instructor@drivingschool.com',
    phone: '919777777777',
    password: process.env.INSTRUCTOR_PASSWORD || 'Instructor@123',
    role: 'Instructor',
  },
];


async function runSeed() {
  try {
    console.log('Seeding default users...\n');

    for (const user of seedUsers) {
      const existing = await query('SELECT id FROM users WHERE phone = $1 OR email = $2', [
        user.phone,
        user.email,
      ]);

      if (existing.rows.length > 0) {
        console.log(`[SKIP] ${user.role} (${user.phone}) already exists.`);
        continue;
      }

      const passwordHash = await hashPassword(user.password);

      await query(
        `INSERT INTO users (full_name, email, phone, password_hash, role, is_verified)
         VALUES ($1, $2, $3, $4, $5, TRUE)`,
        [user.full_name, user.email, user.phone, passwordHash, user.role]
      );

      console.log(`[OK]   ${user.role} seeded -> ${user.phone} / ${user.password}`);
    }

    console.log('\nSeeding complete.');
  } catch (err) {
    console.error('Seed error:', err);
  } finally {
    await pool.end();
  }
}

runSeed();