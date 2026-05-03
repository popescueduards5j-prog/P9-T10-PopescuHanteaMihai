const crypto = require("crypto");

const sessions = new Map();

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const iterations = 100000;
  const hash = crypto.pbkdf2Sync(password, salt, iterations, 64, "sha512").toString("hex");
  return `pbkdf2$${iterations}$${salt}$${hash}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.startsWith("pbkdf2$")) {
    return false;
  }

  const [, iterationString, salt, hash] = storedHash.split("$");
  const iterations = Number(iterationString);
  const candidate = crypto.pbkdf2Sync(password, salt, iterations, 64, "sha512").toString("hex");
  return crypto.timingSafeEqual(Buffer.from(candidate, "hex"), Buffer.from(hash, "hex"));
}

function createSession(user) {
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, {
    id: user.id_utilizator,
    username: user.username,
    role: user.rol,
    clientId: user.id_client || null,
    createdAt: Date.now()
  });
  return token;
}

function getSession(token) {
  return sessions.get(token) || null;
}

function destroySession(token) {
  sessions.delete(token);
}

module.exports = {
  hashPassword,
  verifyPassword,
  createSession,
  getSession,
  destroySession
};
