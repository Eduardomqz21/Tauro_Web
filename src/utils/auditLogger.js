const fs = require('fs').promises;
const path = require('path');

const LOG_FOLDER = path.resolve(__dirname, '../../logs/audit');
const FILE_PREFIX = 'auditoria';
let lastCleanedMonth = null;

function pad(value) {
  return String(value).padStart(2, '0');
}

function getMonthKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

function getDateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function getTimeKey(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

async function ensureLogFolder() {
  await fs.mkdir(LOG_FOLDER, { recursive: true });
}

function buildLogFilePath(date) {
  return path.join(LOG_FOLDER, `${FILE_PREFIX}-${getDateKey(date)}.log`);
}

async function cleanupOldMonthFiles() {
  await ensureLogFolder();
  const now = new Date();
  const currentMonth = getMonthKey(now);
  if (lastCleanedMonth === currentMonth) {
    return;
  }

  const allowedPrefix = `${FILE_PREFIX}-${currentMonth}-`;
  const files = await fs.readdir(LOG_FOLDER);
  const deletions = files
    .filter((file) => file.startsWith(`${FILE_PREFIX}-`) && !file.startsWith(allowedPrefix))
    .map((file) => fs.unlink(path.join(LOG_FOLDER, file)));

  if (deletions.length) {
    await Promise.allSettled(deletions);
  }

  lastCleanedMonth = currentMonth;
}

function normalizeAuditInput({ movimiento, usuario }) {
  const finalMovimiento = String(movimiento || '').trim();
  const finalUsuario = String(usuario || '').trim();
  if (!finalMovimiento) {
    throw new Error('Movimiento es requerido para auditoría.');
  }
  if (!finalUsuario) {
    throw new Error('Usuario es requerido para auditoría.');
  }
  return { movimiento: finalMovimiento, usuario: finalUsuario };
}

async function writeAudit({ movimiento, usuario }) {
  const normalized = normalizeAuditInput({ movimiento, usuario });
  await ensureLogFolder();
  await cleanupOldMonthFiles();

  const now = new Date();
  const entry = {
    fecha: getDateKey(now),
    hora: getTimeKey(now),
    movimiento: normalized.movimiento,
    usuario: normalized.usuario,
  };

  const filePath = buildLogFilePath(now);
  await fs.appendFile(filePath, JSON.stringify(entry) + '\n', 'utf8');
  return entry;
}

async function readCurrentMonth() {
  await ensureLogFolder();
  await cleanupOldMonthFiles();

  const now = new Date();
  const currentMonthPrefix = `${FILE_PREFIX}-${getMonthKey(now)}-`;
  const files = await fs.readdir(LOG_FOLDER);
  const entries = [];

  for (const file of files) {
    if (!file.startsWith(currentMonthPrefix)) continue;
    const content = await fs.readFile(path.join(LOG_FOLDER, file), 'utf8');
    for (const line of content.split('\n')) {
      if (!line.trim()) continue;
      try {
        const parsed = JSON.parse(line);
        if (parsed && parsed.fecha && parsed.hora && parsed.movimiento && parsed.usuario) {
          entries.push(parsed);
        }
      } catch (err) {
        // Ignore malformed lines
      }
    }
  }

  entries.sort((a, b) => `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`));
  return entries;
}

module.exports = {
  writeAudit,
  readCurrentMonth,
  init: ensureLogFolder,
};
