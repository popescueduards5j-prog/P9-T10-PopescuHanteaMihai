const { URL } = require("url");

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function sendText(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(payload);
}

function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk.toString();
      if (body.length > 1_000_000) {
        reject(new Error("Payload prea mare."));
      }
    });
    req.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(new Error("JSON invalid."));
      }
    });
    req.on("error", reject);
  });
}

function parseUrl(req) {
  return new URL(req.url, "http://127.0.0.1");
}

function getPathSegments(req) {
  const url = parseUrl(req);
  return url.pathname.split("/").filter(Boolean);
}

function notFound(res) {
  sendJson(res, 404, { error: "Resursa nu a fost gasita." });
}

module.exports = {
  sendJson,
  sendText,
  parseJsonBody,
  parseUrl,
  getPathSegments,
  notFound
};
