import path from 'node:path';
import type { PublicMediaFolder } from './githubMediaStorage.js';

export const MAX_PUBLIC_COURSE_MEDIA_BYTES = 50 * 1024 * 1024;

export type DetectedCourseMedia = {
  extension: string;
  mimeType: string;
  folder: PublicMediaFolder;
};

export function detectCourseMedia(buffer: Buffer): DetectedCourseMedia | null {
  if (buffer.subarray(0, 4).toString('hex') === '25504446') {
    return { extension: '.pdf', mimeType: 'application/pdf', folder: 'pdf' };
  }
  if (buffer.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') {
    return { extension: '.png', mimeType: 'image/png', folder: 'images' };
  }
  if (buffer.subarray(0, 3).toString('hex') === 'ffd8ff') {
    return { extension: '.jpg', mimeType: 'image/jpeg', folder: 'images' };
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { extension: '.webp', mimeType: 'image/webp', folder: 'images' };
  }
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    return { extension: '.mp4', mimeType: 'video/mp4', folder: 'videos' };
  }
  if (buffer.subarray(0, 4).toString('hex') === '1a45dfa3') {
    return { extension: '.webm', mimeType: 'video/webm', folder: 'videos' };
  }
  return null;
}

export function normalizedOriginalName(name: string): string {
  return path.posix.basename(name.replaceAll('\\', '/'))
    .replace(/[\u0000-\u001f]/g, '')
    .slice(0, 180) || 'media';
}
