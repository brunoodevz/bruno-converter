# Bruno Converter

Plataforma completa de conversão de arquivos — documentos, imagens, áudio, vídeo e arquivos compactados — em um único lugar, sem cadastro e sem arquivos guardados permanentemente.

## Estrutura do projeto

```
bruno-converter/
├── frontend/                 # HTML + CSS + JS puro (nenhum framework necessário)
│   ├── index.html            # Página principal (upload + conversão)
│   ├── history.html          # Histórico local (LocalStorage)
│   ├── settings.html         # Configurações do usuário
│   ├── manifest.json         # PWA
│   ├── sw.js                 # Service worker (cache do app shell)
│   ├── css/
│   │   ├── reset.css
│   │   ├── tokens.css        # Cores, tipografia, espaçamento
│   │   ├── layout.css        # Navbar, hero, footer, grids
│   │   ├── components.css    # Dropzone, cards, botões, badges
│   │   └── animations.css
│   ├── js/
│   │   ├── formats.js        # Catálogo de conversões suportadas
│   │   ├── theme.js          # Tema claro/escuro
│   │   ├── storage.js        # Histórico e configurações (LocalStorage)
│   │   ├── converters.js     # Motor de conversão (client-side + chamada à API)
│   │   ├── upload.js         # Drag&drop, fila de arquivos, validação
│   │   └── app.js            # Orquestração geral
│   └── assets/icons/
│
└── backend/                  # Node.js + Express
    ├── server.js              # Ponto de entrada
    ├── routes/
    │   └── convert.routes.js  # POST /api/convert
    ├── converters/
    │   ├── index.js            # Registro de conversores (sourceExt -> targetExt)
    │   ├── image.converter.js  # sharp (redimensionar, comprimir, converter)
    │   ├── document.converter.js # pdf-lib, mammoth, libreoffice-convert, pdf-parse
    │   ├── audio.converter.js  # fluent-ffmpeg
    │   ├── video.converter.js  # fluent-ffmpeg
    │   ├── archive.converter.js # extract-zip, archiver
    │   ├── security.js         # validação de assinatura binária dos arquivos
    │   └── cleanup.js          # exclusão automática de arquivos temporários
    ├── uploads/                # arquivos recebidos (temporário, git-ignorado)
    ├── outputs/                # arquivos convertidos (temporário, git-ignorado)
    └── public/                 # reservado para build estático do frontend, se desejado
```

## Como rodar

### 1. Frontend (independente, funciona sozinho para imagens)

```bash
cd frontend
npx serve .
# ou apenas abra index.html no navegador
```

Conversões de **imagem (PNG/JPG/WebP)** funcionam 100% no navegador via `<canvas>`, sem precisar do backend.

### 2. Backend (necessário para PDF, Word, áudio, vídeo e ZIP)

```bash
cd backend
npm install
npm start
```

O servidor sobe em `http://localhost:4000` e expõe `POST /api/convert`.

**Dependências de sistema** (fora do `npm install`):
- `ffmpeg` — conversão de áudio e vídeo
- `libreoffice` — conversão DOCX ↔ PDF fiel ao layout
- `poppler-utils` (comando `pdftoppm`) — conversão PDF → imagens

Em Ubuntu/Debian:
```bash
sudo apt install ffmpeg libreoffice poppler-utils
```

Configure a variável de ambiente `BRUNO_API_BASE` no frontend (`window.BRUNO_API_BASE`) se o backend não estiver em `/api` relativo.

## Prioridade de implementação (conforme escopo)

1. ✅ Upload com drag-and-drop, validação e fila de arquivos
2. ✅ Conversão de imagens (PNG, JPG, WebP) — client-side via Canvas + backend via `sharp`
3. ✅ Conversão de áudio (MP3, OGG, WAV) — via FFmpeg
4. ✅ Conversão de PDF (PDF↔DOCX, PDF↔TXT, imagens↔PDF) — via `pdf-lib`, `mammoth`, `pdf-parse`, `libreoffice-convert`
5. ✅ Vídeo (MP4↔WebM, extração de áudio) — via FFmpeg
6. ✅ Arquivos compactados (extração e reorganização de ZIP)

## Segurança

- Nenhum arquivo é salvo permanentemente: uploads e outputs são apagados logo após o download, com uma rotina de segurança que remove qualquer arquivo esquecido após 1 hora (`converters/cleanup.js`).
- Limite de upload configurável (padrão 100 MB).
- Validação de assinatura binária (magic bytes) além da extensão, para reduzir risco de arquivos disfarçados (`converters/security.js`).
- Extensões executáveis (`.exe`, `.sh`, `.bat` etc.) são bloqueadas mesmo se renomeadas.

## Extras implementados

- Tema claro/escuro persistente
- Histórico local via LocalStorage (sem enviar dados a servidor algum)
- PWA instalável (manifest + service worker)
- Design responsivo (mobile-first no dropzone e navegação)
- Animações suaves de entrada e progresso
