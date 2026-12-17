import crypto from 'crypto';

export const generateApiKey = () => {
  const raw = `to_${crypto.randomBytes(24).toString('hex')}`;
  const hash = hashApiKey(raw);
  const prefix = raw.slice(0, 10);
  return { raw, hash, prefix };
};

export const hashApiKey = (rawKey) =>
  crypto.createHash('sha256').update(rawKey).digest('hex');
