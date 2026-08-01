/**
 * audio.converter.js
 * Conversão de áudio (MP3, OGG, WAV) via FFmpeg.
 *
 * Requer o binário `ffmpeg` disponível no PATH do servidor
 * (ex: `apt install ffmpeg` ou pacote `ffmpeg-static` no lugar do PATH global).
 */

const ffmpeg = require('fluent-ffmpeg');
const path = require('path');

const CODEC_BY_EXT = {
  mp3: { codec: 'libmp3lame', bitrate: '192k' },
  ogg: { codec: 'libvorbis', bitrate: '160k' },
  wav: { codec: 'pcm_s16le', bitrate: null },
};

/**
 * options: { bitrate?: string (ex: "128k"), compress?: boolean }
 */
function convertAudio({ inputPath, outputDir, originalName, options = {} }) {
  return new Promise((resolve, reject) => {
    const targetExt = options.__targetExt;
    const codecInfo = CODEC_BY_EXT[targetExt];

    if (!codecInfo) {
      return reject(new Error(`Formato de áudio de destino .${targetExt} não suportado.`));
    }

    const baseName = path.basename(originalName, path.extname(originalName));
    const outputPath = path.join(outputDir, `${baseName}-${Date.now()}.${targetExt}`);

    let command = ffmpeg(inputPath).audioCodec(codecInfo.codec);

    const bitrate = options.compress ? '96k' : (options.bitrate || codecInfo.bitrate);
    if (bitrate) command = command.audioBitrate(bitrate);

    command
      .on('error', (err) => reject(new Error('Falha ao converter áudio: ' + err.message)))
      .on('end', () => resolve(outputPath))
      .save(outputPath);
  });
}

module.exports = { convertAudio };
