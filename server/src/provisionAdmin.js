// Operator-only CLI. The password is read from stdin, never from process arguments.
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { connectDB } = require('./config/db');
const { env } = require('./config/env');
const { Admin, isPhoneTaken, isUsernameTaken } = require('./utils/userHelper');
const { registerSchema } = require('./middleware/validate');

async function provision() {
  const [username, phone, name] = process.argv.slice(2);
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (email) require('zod').z.string().email().max(254).parse(email);
  if (process.stdin.isTTY) throw new Error('Pipe a password from a secret manager to stdin.');
  const password = require('node:fs')
    .readFileSync(0, 'utf8')
    .replace(/\r?\n$/, '');
  const result = registerSchema.safeParse({ username, phone, name, password });
  if (!result.success)
    throw new Error('Invalid account details. Check username, phone, name and password length.');
  await connectDB(env.MONGO_URI);
  if ((await isUsernameTaken(username)) || (await isPhoneTaken(phone))) {
    throw new Error('Username or phone already registered.');
  }
  const account = await require('./models/Identity').saveAccount(
    new Admin({ username, phone, name, email, passwordHash: await bcrypt.hash(password, 12) }),
  );
  console.log('Review and add this ID to ADMIN_IDS:', String(account._id));
}

provision()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
