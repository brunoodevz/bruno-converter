/**
 * server.js
 * Ponto de entrada do backend do Bruno Converter.
 *
 * Responsabilidades:
 *  - Servir a API de conversão (/api/convert)
 *  - Servir o frontend estático em produção (opcional)
 *  - Rodar a limpeza automática de arquivos temporários
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

const convertRoutes = require('./routes/convert.routes');
const { startCleanupJob } = require('./converters/cleanup');

const app = express();
const PORT = process.env.PORT || 4000;

// ---------- Middlewares globais ----------
app.use(cors());
app.use(express.json());

// ---------- Rotas da API ----------
app.use('/api', convertRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'bruno-converter-backend', time: new Date().toISOString() });
});

// ---------- Frontend estático (opcional, para deploy único) ----------
const FRONTEND_DIST = path.join(__dirname, '..', 'frontend');
app.use(express.static(FRONTEND_DIST));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(FRONTEND_DIST, 'index.html'), (err) => {
    if (err) next();
  });
});

// ---------- Tratamento de erro genérico ----------
app.use((err, req, res, next) => {
  console.error('[Bruno Converter] Erro não tratado:', err.message);
  res.status(err.status || 500).json({
    error: 'internal_error',
    message: 'Não foi possível processar sua solicitação. Tente novamente.',
  });
});

app.listen(PORT, () => {
  console.log(`Bruno Converter backend rodando em http://localhost:${PORT}`);
  startCleanupJob(); // inicia rotina de exclusão automática de arquivos temporários
});
