"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const DATA_FILE = path.join(DATA_DIR, "submissions.json");
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || "0.0.0.0";
const MAX_BODY = 3 * 1024 * 1024;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".ico": "image/x-icon"
};

let submissions = loadSubmissions();
const sseClients = new Set();

function loadSubmissions() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    return Array.isArray(parsed.items) ? parsed.items.slice(0, 120) : [];
  } catch (_) {
    return [];
  }
}

function persistSubmissions() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const temporary = `${DATA_FILE}.tmp`;
    fs.writeFileSync(temporary, JSON.stringify({ items: submissions.slice(0, 120) }), "utf8");
    fs.renameSync(temporary, DATA_FILE);
  } catch (error) {
    console.error("无法保存作品数据：", error.message);
  }
}

function lanAddresses() {
  const addresses = [];
  const interfaces = os.networkInterfaces();
  Object.values(interfaces).forEach((entries) => {
    (entries || []).forEach((entry) => {
      if (entry && entry.family === "IPv4" && !entry.internal) addresses.push(entry.address);
    });
  });
  return Array.from(new Set(addresses));
}

function sendJson(response, status, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store"
  });
  response.end(body);
}

function broadcast(eventName, payload) {
  const packet = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  sseClients.forEach((client) => {
    try {
      client.write(packet);
    } catch (_) {
      sseClients.delete(client);
    }
  });
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    request.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        const error = new Error("Payload too large");
        error.statusCode = 413;
        reject(error);
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch (_) {
        const error = new Error("Invalid JSON");
        error.statusCode = 400;
        reject(error);
      }
    });
    request.on("error", reject);
  });
}

function sanitizeSubmission(input) {
  const name = String(input.name || "同学").trim().slice(0, 20) || "同学";
  const img = String(input.img || "");
  const imagePattern = /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;
  if (!imagePattern.test(img)) {
    const error = new Error("图片格式不正确");
    error.statusCode = 400;
    throw error;
  }
  if (img.length > MAX_BODY) {
    const error = new Error("图片过大");
    error.statusCode = 413;
    throw error;
  }
  const suppliedId = String(input.id || "");
  const id = /^[A-Za-z0-9_-]{5,80}$/.test(suppliedId)
    ? suppliedId
    : `w_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
  return {
    id,
    name,
    img,
    ts: Number.isFinite(Number(input.ts)) ? Number(input.ts) : Date.now(),
    local: false
  };
}

async function handleApi(request, response, url) {
  if (request.method === "GET" && url.pathname === "/api/info") {
    const addresses = lanAddresses();
    const urls = addresses.map((address) => `http://${address}:${PORT}`);
    if (!urls.length) urls.push(`http://localhost:${PORT}`);
    sendJson(response, 200, {
      port: PORT,
      localUrl: `http://localhost:${PORT}`,
      urls
    });
    return true;
  }

  if (request.method === "GET" && url.pathname === "/api/submissions") {
    sendJson(response, 200, { items: submissions });
    return true;
  }

  if (request.method === "POST" && url.pathname === "/api/upload") {
    try {
      const input = await readJsonBody(request);
      const item = sanitizeSubmission(input);
      submissions = [item, ...submissions.filter((entry) => entry.id !== item.id)].slice(0, 120);
      persistSubmissions();
      broadcast("submission", item);
      sendJson(response, 201, { ok: true, item });
    } catch (error) {
      sendJson(response, error.statusCode || 400, { ok: false, error: error.message });
    }
    return true;
  }

  if (request.method === "DELETE" && url.pathname === "/api/submissions") {
    submissions = [];
    persistSubmissions();
    broadcast("cleared", { ok: true });
    sendJson(response, 200, { ok: true });
    return true;
  }

  if (request.method === "GET" && url.pathname === "/api/events") {
    response.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no"
    });
    response.write(`event: hello\ndata: ${JSON.stringify({ ok: true })}\n\n`);
    sseClients.add(response);
    const heartbeat = setInterval(() => {
      try {
        response.write(": keep-alive\n\n");
      } catch (_) {
        clearInterval(heartbeat);
      }
    }, 20000);
    request.on("close", () => {
      clearInterval(heartbeat);
      sseClients.delete(response);
    });
    return true;
  }

  return false;
}

function serveStatic(request, response, url) {
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch (_) {
    response.writeHead(400);
    response.end("Bad request");
    return;
  }

  if (pathname === "/") pathname = "/index.html";
  const relative = pathname.replace(/^\/+/, "");
  const filePath = path.resolve(ROOT, relative);
  const rootPrefix = `${path.resolve(ROOT)}${path.sep}`;
  if (!filePath.startsWith(rootPrefix) && filePath !== path.join(ROOT, "index.html")) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.stat(filePath, (statError, stats) => {
    if (statError || !stats.isFile()) {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Not found");
      return;
    }
    const extension = path.extname(filePath).toLowerCase();
    const headers = {
      "Content-Type": MIME[extension] || "application/octet-stream",
      "Content-Length": stats.size,
      "Cache-Control": "no-cache"
    };
    response.writeHead(200, headers);
    if (request.method === "HEAD") {
      response.end();
      return;
    }
    const stream = fs.createReadStream(filePath);
    stream.on("error", () => {
      if (!response.headersSent) response.writeHead(500);
      response.end();
    });
    stream.pipe(response);
  });
}

const server = http.createServer(async (request, response) => {
  let url;
  try {
    url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
  } catch (_) {
    response.writeHead(400);
    response.end("Bad request");
    return;
  }

  if (url.pathname.startsWith("/api/")) {
    const handled = await handleApi(request, response, url);
    if (!handled) sendJson(response, 404, { ok: false, error: "API not found" });
    return;
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405);
    response.end("Method not allowed");
    return;
  }
  serveStatic(request, response, url);
});

server.listen(PORT, HOST, () => {
  console.log("");
  console.log("服饰纹样博物馆｜课堂联机服务已启动");
  console.log(`教师电脑：http://localhost:${PORT}`);
  lanAddresses().forEach((address) => {
    console.log(`学生手机：http://${address}:${PORT}/upload.html`);
  });
  console.log("按 Ctrl+C 结束服务。");
  console.log("");
});
