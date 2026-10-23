const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const TAG_LENGTH = 16;

const getKey = () => {
  const secret = process.env.ENCRYPTION_KEY;
  if (!secret) {
    console.warn('[ENCRYPTION] ENCRYPTION_KEY not set — encryption disabled, storing plaintext.');
    return null;
  }
  return crypto.scryptSync(secret, 'aicte-fdr-salt', 32);
};

const encrypt = (text) => {
  if (!text) return text;
  const key = getKey();
  if (!key) return text;

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(String(text), 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const tag = cipher.getAuthTag();

  return `enc:${iv.toString('hex')}:${tag.toString('hex')}:${encrypted}`;
};

const decrypt = (data) => {
  if (!data) return data;
  if (typeof data !== 'string' || !data.startsWith('enc:')) return data;

  const key = getKey();
  if (!key) return data;

  try {
    const parts = data.split(':');
    const iv = Buffer.from(parts[1], 'hex');
    const tag = Buffer.from(parts[2], 'hex');
    const encrypted = parts[3];

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('[ENCRYPTION] Decryption failed:', err.message);
    return data;
  }
};

const encryptFields = (obj, fields) => {
  const result = { ...obj };
  for (const field of fields) {
    if (result[field]) result[field] = encrypt(result[field]);
  }
  return result;
};

const decryptFields = (obj, fields) => {
  if (!obj) return obj;
  const result = { ...obj };
  for (const field of fields) {
    if (result[field]) result[field] = decrypt(result[field]);
  }
  return result;
};

const decryptRows = (rows, fields) => rows.map(row => decryptFields(row, fields));

module.exports = { encrypt, decrypt, encryptFields, decryptFields, decryptRows };
