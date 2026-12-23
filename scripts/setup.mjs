import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
const secret = () => randomBytes(24).toString("base64url");
writeFileSync(
  ".env.local",
  "ADMIN_PASSWORD=" + secret() + "\nSESSION_SECRET=" + secret() + "\n",
  { flag: "wx", mode: 0o600 },
);
console.log(
  "Created .env.local with a random admin password and signing key. Keep it private.",
);
