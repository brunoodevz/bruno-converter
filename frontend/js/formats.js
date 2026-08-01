/**
 * formats.js
 * Catálogo central de conversões suportadas pelo Bruno Converter.
 * Cada entrada define: extensão de origem, extensões de destino possíveis,
 * categoria e se pode ser feita 100% no navegador (client) ou exige backend.
 */

const CATEGORY_LABEL = {
  document: 'Documentos',
  image: 'Imagens',
  audio: 'Áudio',
  video: 'Vídeo',
  archive: 'Arquivos compactados',
};

// Mapa: extensão de origem -> { category, targets: [{ext, engine}] }
const FORMAT_CATALOG = {
  pdf:  { category: 'document', targets: [
            { ext: 'docx', label: 'Word (.docx)', engine: 'server' },
            { ext: 'txt',  label: 'Texto (.txt)',  engine: 'server' },
            { ext: 'png',  label: 'Imagens (.png)', engine: 'server' },
          ] },
  docx: { category: 'document', targets: [
            { ext: 'pdf', label: 'PDF', engine: 'server' },
          ] },
  doc:  { category: 'document', targets: [
            { ext: 'pdf', label: 'PDF', engine: 'server' },
          ] },
  txt:  { category: 'document', targets: [
            { ext: 'pdf', label: 'PDF', engine: 'server' },
          ] },

  jpg:  { category: 'image', targets: [
            { ext: 'png',  label: 'PNG',  engine: 'client' },
            { ext: 'webp', label: 'WebP', engine: 'client' },
            { ext: 'pdf',  label: 'PDF',  engine: 'server' },
          ] },
  jpeg: { category: 'image', targets: [
            { ext: 'png',  label: 'PNG',  engine: 'client' },
            { ext: 'webp', label: 'WebP', engine: 'client' },
            { ext: 'pdf',  label: 'PDF',  engine: 'server' },
          ] },
  png:  { category: 'image', targets: [
            { ext: 'jpg',  label: 'JPG',  engine: 'client' },
            { ext: 'webp', label: 'WebP', engine: 'client' },
            { ext: 'pdf',  label: 'PDF',  engine: 'server' },
          ] },
  webp: { category: 'image', targets: [
            { ext: 'png', label: 'PNG', engine: 'client' },
            { ext: 'jpg', label: 'JPG', engine: 'client' },
          ] },

  mp3:  { category: 'audio', targets: [
            { ext: 'ogg', label: 'OGG', engine: 'server' },
            { ext: 'wav', label: 'WAV', engine: 'server' },
          ] },
  ogg:  { category: 'audio', targets: [
            { ext: 'mp3', label: 'MP3', engine: 'server' },
          ] },
  wav:  { category: 'audio', targets: [
            { ext: 'mp3', label: 'MP3', engine: 'server' },
          ] },

  mp4:  { category: 'video', targets: [
            { ext: 'webm', label: 'WebM',      engine: 'server' },
            { ext: 'mp3',  label: 'Extrair áudio (MP3)', engine: 'server' },
          ] },
  webm: { category: 'video', targets: [
            { ext: 'mp4', label: 'MP4', engine: 'server' },
          ] },

  zip:  { category: 'archive', targets: [
            { ext: 'files', label: 'Extrair arquivos', engine: 'server' },
          ] },
};

// Lista plana usada para renderizar o catálogo na home
const FORMAT_SHOWCASE = [
  { from: 'PDF',  to: 'DOCX', category: 'document', desc: 'Extraia texto editável de um PDF.' },
  { from: 'DOCX', to: 'PDF',  category: 'document', desc: 'Gere um PDF pronto para envio.' },
  { from: 'PDF',  to: 'TXT',  category: 'document', desc: 'Extraia apenas o texto puro.' },
  { from: 'TXT',  to: 'PDF',  category: 'document', desc: 'Transforme notas em um PDF formatado.' },
  { from: 'JPG/PNG', to: 'PDF', category: 'document', desc: 'Junte imagens em um único PDF.' },
  { from: 'PDF',  to: 'PNG',  category: 'document', desc: 'Exporte cada página como imagem.' },

  { from: 'PNG',  to: 'JPG',  category: 'image', desc: 'Reduza o tamanho removendo transparência.' },
  { from: 'JPG',  to: 'PNG',  category: 'image', desc: 'Converta com suporte a transparência.' },
  { from: 'WebP', to: 'PNG',  category: 'image', desc: 'Compatibilize imagens modernas.' },
  { from: 'PNG/JPG', to: 'WebP', category: 'image', desc: 'Formato leve para web.' },
  { from: 'Imagem', to: 'Redimensionada', category: 'image', desc: 'Ajuste largura e altura.' },
  { from: 'Imagem', to: 'Comprimida', category: 'image', desc: 'Reduza o peso ajustando qualidade.' },

  { from: 'MP3',  to: 'OGG', category: 'audio', desc: 'Formato aberto, ótimo para web.' },
  { from: 'OGG',  to: 'MP3', category: 'audio', desc: 'Máxima compatibilidade de player.' },
  { from: 'WAV',  to: 'MP3', category: 'audio', desc: 'Comprima áudio sem perda perceptível.' },
  { from: 'MP3',  to: 'WAV', category: 'audio', desc: 'Áudio sem compressão para edição.' },

  { from: 'MP4',  to: 'WebM', category: 'video', desc: 'Vídeo otimizado para navegadores.' },
  { from: 'WebM', to: 'MP4',  category: 'video', desc: 'Máxima compatibilidade de dispositivo.' },
  { from: 'MP4',  to: 'MP3',  category: 'video', desc: 'Extraia só a trilha de áudio.' },

  { from: 'ZIP',  to: 'Arquivos', category: 'archive', desc: 'Extraia o conteúdo compactado.' },
  { from: 'Arquivos', to: 'ZIP', category: 'archive', desc: 'Compacte vários arquivos em um só.' },
];

function getExtension(filename) {
  return filename.split('.').pop().toLowerCase();
}

function getTargetsFor(filename) {
  const ext = getExtension(filename);
  return FORMAT_CATALOG[ext] || null;
}
