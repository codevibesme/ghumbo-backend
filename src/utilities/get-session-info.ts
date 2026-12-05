import { TSessionInfo } from '../schemas/auth_sessions.schema.js';
import { UAParser } from 'ua-parser-js';

// Both fields read like the email copy: "Chrome on Android" and "Kolkata, West Bengal, India".
// Anything we can't work out comes back as '' so email templates show their own fallback.

const LOOKUP_TIMEOUT_MS = 1500;

const isPrivateIp = (ip: string): boolean =>
  !ip ||
  ip === '::1' ||
  ip.startsWith('127.') ||
  ip.startsWith('10.') ||
  ip.startsWith('192.168.') ||
  /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ||
  ip.startsWith('fc') ||
  ip.startsWith('fd') ||
  ip.startsWith('fe80:');

const getLocationFromIP = async (rawIp: string): Promise<string> => {
  const ip = rawIp.replace(/^::ffff:/, '');
  if (isPrivateIp(ip)) return '';

  try {
    const res = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,city,regionName,country`,
      { signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS) },
    );
    if (!res.ok) return '';

    const data = (await res.json()) as {
      status?: string;
      city?: string;
      regionName?: string;
      country?: string;
    };
    if (data.status !== 'success') return '';

    return [data.city, data.regionName, data.country]
      .map((part) => part?.trim())
      .filter((part, i, all) => !!part && all.indexOf(part) === i)
      .join(', ');
  } catch (err) {
    console.error('Failed to get location from IP', err);
    return '';
  }
};

const getDevice = (userAgent: string): string => {
  const { browser, os, device } = UAParser(userAgent);
  const where = os.name || device.model || device.vendor;

  if (browser.name && where) return `${browser.name} on ${where}`;
  return browser.name || where || '';
};

export const getSessionInfo = async (
  ip: string,
  userAgent: string,
): Promise<TSessionInfo> => ({
  location: await getLocationFromIP(ip),
  device: getDevice(userAgent),
});
