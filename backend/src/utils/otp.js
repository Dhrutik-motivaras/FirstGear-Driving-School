import crypto from 'crypto';

export const generateOtp = () => crypto.randomInt(100000, 999999).toString();

export const getOtpExpiry = (minutes = 10) => new Date(Date.now() + minutes * 60 * 1000);

export const normalizeIndianPhone = (phone = '') => {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  return null;
};