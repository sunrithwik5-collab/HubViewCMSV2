// ─── Create Initial Administrator Account ──────────────────────────────────
// There is no public registration endpoint by design. Run this script once
// (by hand) to create the first admin login for HubView Pro.
//
// Usage (interactive — prompts for name/email/password):
//   cd server
//   node scripts/createAdmin.js
//
// Usage (non-interactive — pass values as flags, useful for CI/deploy scripts):
//   node scripts/createAdmin.js --name "Dr. Ramesh K." --email admin@4shospital.com --password "SomeStrongPassword123!"
//
// Safe to re-run: if a user with the given email already exists, the
// script reports that and exits without creating a duplicate or touching
// the existing account.

require('dotenv').config();
const readline = require('readline');
const connectDB = require('../config/database');
const User = require('../models/User');
const authService = require('../auth/auth.service');

function parseFlags(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) {
      const key = argv[i].slice(2);
      flags[key] = argv[i + 1];
      i += 1;
    }
  }
  return flags;
}

function prompt(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

    if (!hidden) {
      rl.question(question, (answer) => {
        rl.close();
        resolve(answer.trim());
      });
      return;
    }

    // Mask password input so it isn't echoed to the terminal.
    const stdin = process.stdin;
    process.stdout.write(question);
    let answer = '';
    const onData = (char) => {
      char = char.toString('utf8');
      if (char === '\n' || char === '\r' || char === '\u0004') {
        stdin.setRawMode(false);
        stdin.removeListener('data', onData);
        process.stdout.write('\n');
        rl.close();
        resolve(answer.trim());
      } else if (char === '\u0003') {
        process.exit(1);
      } else if (char === '\u007f') {
        answer = answer.slice(0, -1);
      } else {
        answer += char;
      }
    };
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on('data', onData);
  });
}

async function main() {
  const flags = parseFlags(process.argv.slice(2));

  await connectDB();

  const name = flags.name || (await prompt('Full name: '));
  const email = (flags.email || (await prompt('Email: '))).trim().toLowerCase();
  const password = flags.password || (await prompt('Password: ', { hidden: true }));

  if (!name || !email || !password) {
    console.error('❌ Name, email, and password are all required.');
    process.exit(1);
  }
  if (password.length < 8) {
    console.error('❌ Password must be at least 8 characters.');
    process.exit(1);
  }

  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`ℹ️  A user with email "${email}" already exists. No changes made.`);
    process.exit(0);
  }

  const user = await authService.createUser({ name, email, password, role: 'admin' });
  console.log(`✅ Administrator account created: ${user.email} (role: ${user.role})`);
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Failed to create administrator account:', err.message);
  process.exit(1);
});
