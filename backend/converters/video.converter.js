/**
 * video.converter.js
 * Conversão de vídeo (MP4 <-> WebM) e extração de áudio, via FFmpeg.
 */

const ffmpeg = require('fluent-ffmpeg');
const path = require('path');

function convertVideo({ inputPath, outputDir, originalName, options = {} }) {
  return new Promise((resolve, reject) => {
    const targetExt = options.__targetExt;
    const baseName = path.basename(originalName, path.extname(originalName));
    const outputPath = path.join(outputDir, `${baseName}-${Date.now()}.${targetExt}`);

    let command = ffmpeg(inputPath);

    if (targetExt === 'webm') {
      command = command.videoCodec('libvpx-vp9').audioCodec('libopus');
    } else if (targetExt === 'mp4') {
      command = command.videoCodec('libx264').audioCodec('aac');
    } else {
      return reject(new Error(`Formato de vídeo de destino .${targetExt} não suportado.`));
    }

    command
      .on('error', (err) => reject(new Error('Falha ao converter vídeo: ' + err.message)))
      .on('end', () => resolve(outputPath))
      .save(outputPath);
  });
}

function extractAudio({ inputPath, outputDir, originalName }) {
  return new Promise((resolve, reject) => {
    const baseName = path.basename(originalName, path.extname(originalName));
    const outputPath = path.join(outputDir, `${baseName}-${Date.now()}.mp3`);

    ffmpeg(inputPath)
      .noVideo()
      .audioCodec('libmp3lame')
      .audioBitrate('192k')
      .on('error', (err) => reject(new Error('Falha ao extrair áudio: ' + err.message)))
      .on('end', () => resolve(outputPath))
      .save(outputPath);
  });
}

module.exports = { convertVideo, extractAudio };
