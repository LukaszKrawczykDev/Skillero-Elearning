import ffmpeg from 'fluent-ffmpeg';
import ffprobeInstaller from '@ffprobe-installer/ffprobe';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ustaw ścieżkę do ffprobe
ffmpeg.setFfprobePath(ffprobeInstaller.path);

/**
 * Pobierz metadane wideo (długość w sekundach)
 * @param {string} videoPath - Ścieżka do pliku wideo (może być względna lub bezwzględna)
 * @returns {Promise<number>} - Długość wideo w sekundach (zaokrąglona)
 */
export async function getVideoDuration(videoPath) {
  return new Promise((resolve, reject) => {
    let fullPath = videoPath;

    if (!videoPath.startsWith('/') && !videoPath.startsWith('http://') && !videoPath.startsWith('https://')) {
      const uploadsPath = path.join(__dirname, '../../uploads/videos', videoPath);
      if (fs.existsSync(uploadsPath)) {
        fullPath = uploadsPath;
      } else {
        fullPath = path.isAbsolute(videoPath) ? videoPath : path.join(__dirname, '../../', videoPath);
      }
    }

    if (fullPath.startsWith('http://') || fullPath.startsWith('https://')) {
      return reject(new Error('Nie można odczytać metadanych z URL - plik musi być lokalny'));
    }

    if (!fs.existsSync(fullPath)) {
      return reject(new Error(`Plik wideo nie istnieje: ${fullPath}`));
    }

    ffmpeg.ffprobe(fullPath, (err, metadata) => {
      if (err) {
        return reject(new Error(`Błąd odczytu metadanych wideo: ${err.message}`));
      }

      const duration = metadata.format?.duration || 
                      metadata.streams?.find(s => s.duration)?.duration || 
                      null;

      if (!duration) {
        return reject(new Error('Nie można odczytać długości wideo z metadanych'));
      }

      resolve(Math.round(parseFloat(duration)));
    });
  });
}

/**
 * Pobierz wszystkie metadane wideo
 * @param {string} videoPath - Ścieżka do pliku wideo
 * @returns {Promise<Object>} - Metadane wideo
 */
export async function getVideoMetadata(videoPath) {
  return new Promise((resolve, reject) => {
    let fullPath = videoPath;
    
    if (!videoPath.startsWith('/') && !videoPath.startsWith('http://') && !videoPath.startsWith('https://')) {
      const uploadsPath = path.join(__dirname, '../../uploads/videos', videoPath);
      if (fs.existsSync(uploadsPath)) {
        fullPath = uploadsPath;
      } else {
        fullPath = path.isAbsolute(videoPath) ? videoPath : path.join(__dirname, '../../', videoPath);
      }
    }

    if (fullPath.startsWith('http://') || fullPath.startsWith('https://')) {
      return reject(new Error('Nie można odczytać metadanych z URL - plik musi być lokalny'));
    }

    if (!fs.existsSync(fullPath)) {
      return reject(new Error(`Plik wideo nie istnieje: ${fullPath}`));
    }

    ffmpeg.ffprobe(fullPath, (err, metadata) => {
      if (err) {
        return reject(new Error(`Błąd odczytu metadanych wideo: ${err.message}`));
      }

      resolve({
        duration: metadata.format?.duration ? Math.round(parseFloat(metadata.format.duration)) : null,
        size: metadata.format?.size || null,
        bitrate: metadata.format?.bit_rate || null,
        format: metadata.format?.format_name || null,
        videoStream: metadata.streams?.find(s => s.codec_type === 'video') || null,
        audioStream: metadata.streams?.find(s => s.codec_type === 'audio') || null,
        fullMetadata: metadata,
      });
    });
  });
}

