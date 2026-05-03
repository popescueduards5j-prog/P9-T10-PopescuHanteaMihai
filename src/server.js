const http = require("http");
const fs = require("fs");
const path = require("path");
const config = require("./config");
const { healthcheck } = require("./db");
const { createSession, destroySession, getSession, verifyPassword, hashPassword } = require("./security");
const {
  sendJson,
  sendText,
  parseJsonBody,
  parseUrl,
  getPathSegments,
  notFound
} = require("./http");
const queries = require("./queries");

const publicDir = path.join(__dirname, "..", "public");
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

const server = http.createServer(async (req, res) => {
  try {
    if (req.url.startsWith("/api/")) {
      await handleApi(req, res);
      return;
    }
    serveStatic(req, res);
  } catch (error) {
    handleError(res, error);
  }
});

server.listen(config.port, config.host, async () => {
  try {
    await healthcheck();
    console.log(`RentFlow ruleaza la http://${config.host}:${config.port}`);
  } catch (error) {
    console.error("Conexiunea la baza de date a esuat:", error.message);
    console.error("Completeaza fisierul .env cu credentialele PostgreSQL si reporneste serverul.");
  }
});

async function handleApi(req, res) {
  const url = parseUrl(req);
  const segments = getPathSegments(req);
  const actor = await getActor(req);

  if (req.method === "POST" && url.pathname === "/api/auth/login") {
    const body = await parseJsonBody(req);
    requireFields(body, ["username", "password"]);
    const user = await queries.getUserByUsername(body.username.trim());
    if (!user || !verifyPassword(body.password, user.parola_hash)) {
      throw queries.createAppError(401, "Username sau parola invalida.");
    }

    const token = createSession(user);
    sendJson(res, 200, {
      token,
      user: {
        id: user.id_utilizator,
        username: user.username,
        role: user.rol
      }
    });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/auth/register") {
    const body = await parseJsonBody(req);
    requireFields(body, ["username", "password", "role"]);
    if (!["Angajat", "Manager", "Client"].includes(body.role)) {
      throw queries.createAppError(400, "Rol invalid pentru inregistrare.");
    }
    if (String(body.password).length < 6) {
      throw queries.createAppError(400, "Parola trebuie sa aiba cel putin 6 caractere.");
    }
    const existingUser = await queries.getUserByUsername(String(body.username).trim());
    if (existingUser) {
      throw queries.createAppError(409, "Exista deja un utilizator cu acest username.");
    }
    let user;
    if (body.role === "Client") {
      requireFields(body, ["firstName", "lastName", "address", "email", "phone"]);
      user = await queries.registerClientUser({
        username: String(body.username).trim(),
        passwordHash: hashPassword(String(body.password)),
        firstName: String(body.firstName).trim(),
        lastName: String(body.lastName).trim(),
        address: String(body.address).trim(),
        email: String(body.email).trim(),
        phone: String(body.phone).trim()
      });
    } else {
      user = await queries.createUser({
        username: String(body.username).trim(),
        passwordHash: hashPassword(String(body.password)),
        role: body.role
      });
    }
    sendJson(res, 201, {
      user: {
        id: user.id_utilizator,
        username: user.username,
        role: user.rol,
        clientId: user.id_client || null
      }
    });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/auth/logout") {
    if (actor?.token) {
      destroySession(actor.token);
    }
    sendJson(res, 200, { success: true });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/session") {
    ensureAuthenticated(actor);
    const user = await queries.getUserById(actor.id);
    sendJson(res, 200, {
      user: {
        id: user.id_utilizator,
        username: user.username,
        role: user.rol,
        clientId: user.id_client || null
      }
    });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/bootstrap") {
    ensureAuthenticated(actor);
    const clientScoped = actor.role === "Client";
    const [dashboard, brands, types, classes, vehicles, clients, rentals, history, reports] = await Promise.all([
      clientScoped ? queries.getClientDashboardSummary(actor.clientId) : queries.getDashboardSummary(),
      queries.listBrands(),
      queries.listTypes(),
      queries.listClasses(),
      queries.listVehicles({
        search: url.searchParams.get("search") || "",
        status: url.searchParams.get("status") || "all"
      }),
      clientScoped ? queries.listClientsByIds([actor.clientId]) : queries.listClients(),
      queries.listRentals(clientScoped ? { clientId: actor.clientId } : {}),
      clientScoped ? queries.listHistoryByUserId(actor.id) : queries.listHistory(),
      clientScoped ? null : queries.getReports()
    ]);

    const [reviews, messages] = await Promise.all([
      queries.listReviews(),
      clientScoped ? Promise.resolve([]) : queries.listMessages()
    ]);

    sendJson(res, 200, {
      user: {
        id: actor.id,
        username: actor.username,
        role: actor.role,
        clientId: actor.clientId || null
      },
      dashboard,
      brands,
      types,
      classes,
      vehicles,
      clients,
      rentals,
      history,
      reports,
      reviews,
      messages
    });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/vehicles") {
    ensureAuthenticated(actor);
    const vehicles = await queries.listVehicles({
      search: url.searchParams.get("search") || "",
      status: url.searchParams.get("status") || "all"
    });
    sendJson(res, 200, vehicles);
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/vehicles") {
    ensureRole(actor, ["Administrator"]);
    const body = await parseJsonBody(req);
    validateVehicle(body);
    const vehicle = await queries.createVehicle(body, actor);
    sendJson(res, 201, vehicle);
    return;
  }

  if (segments[0] === "api" && segments[1] === "vehicles" && segments[2]) {
    ensureRole(actor, ["Administrator"]);
    const id = Number(segments[2]);
    if (req.method === "PUT") {
      const body = await parseJsonBody(req);
      validateVehicle(body);
      const vehicle = await queries.updateVehicle(id, body, actor);
      sendJson(res, 200, vehicle);
      return;
    }
    if (req.method === "DELETE") {
      await queries.deleteVehicle(id, actor);
      sendJson(res, 200, { success: true });
      return;
    }
  }

  if (req.method === "GET" && url.pathname === "/api/brands") {
    ensureAuthenticated(actor);
    sendJson(res, 200, await queries.listBrands());
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/brands") {
    ensureRole(actor, ["Administrator"]);
    const body = await parseJsonBody(req);
    requireFields(body, ["name", "details"]);
    sendJson(res, 201, await queries.createBrand(body, actor));
    return;
  }

  if (segments[0] === "api" && segments[1] === "brands" && segments[2]) {
    ensureRole(actor, ["Administrator"]);
    const id = Number(segments[2]);
    if (req.method === "PUT") {
      const body = await parseJsonBody(req);
      requireFields(body, ["name", "details"]);
      sendJson(res, 200, await queries.updateBrand(id, body, actor));
      return;
    }
    if (req.method === "DELETE") {
      await queries.deleteBrand(id, actor);
      sendJson(res, 200, { success: true });
      return;
    }
  }

  if (req.method === "GET" && url.pathname === "/api/types") {
    ensureAuthenticated(actor);
    sendJson(res, 200, await queries.listTypes());
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/types") {
    ensureRole(actor, ["Administrator"]);
    const body = await parseJsonBody(req);
    requireFields(body, ["name", "details"]);
    sendJson(res, 201, await queries.createType(body, actor));
    return;
  }

  if (segments[0] === "api" && segments[1] === "types" && segments[2]) {
    ensureRole(actor, ["Administrator"]);
    const id = Number(segments[2]);
    if (req.method === "PUT") {
      const body = await parseJsonBody(req);
      requireFields(body, ["name", "details"]);
      sendJson(res, 200, await queries.updateType(id, body, actor));
      return;
    }
    if (req.method === "DELETE") {
      await queries.deleteType(id, actor);
      sendJson(res, 200, { success: true });
      return;
    }
  }

  if (req.method === "GET" && url.pathname === "/api/classes") {
    ensureAuthenticated(actor);
    sendJson(res, 200, await queries.listClasses());
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/classes") {
    ensureRole(actor, ["Administrator"]);
    const body = await parseJsonBody(req);
    requireFields(body, ["name", "description"]);
    sendJson(res, 201, await queries.createClass(body, actor));
    return;
  }

  if (segments[0] === "api" && segments[1] === "classes" && segments[2]) {
    ensureRole(actor, ["Administrator"]);
    const id = Number(segments[2]);
    if (req.method === "PUT") {
      const body = await parseJsonBody(req);
      requireFields(body, ["name", "description"]);
      sendJson(res, 200, await queries.updateClass(id, body, actor));
      return;
    }
    if (req.method === "DELETE") {
      await queries.deleteClass(id, actor);
      sendJson(res, 200, { success: true });
      return;
    }
  }

  if (req.method === "GET" && url.pathname === "/api/clients") {
    ensureAuthenticated(actor);
    sendJson(res, 200, actor.role === "Client" ? await queries.listClientsByIds([actor.clientId]) : await queries.listClients());
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/clients") {
    ensureRole(actor, ["Administrator", "Angajat"]);
    const body = await parseJsonBody(req);
    validateClient(body);
    sendJson(res, 201, await queries.createClient(body, actor));
    return;
  }

  if (segments[0] === "api" && segments[1] === "clients" && segments[2] && !segments[3]) {
    ensureRole(actor, ["Administrator", "Angajat"]);
    const id = Number(segments[2]);
    if (req.method === "PUT") {
      const body = await parseJsonBody(req);
      validateClient(body);
      sendJson(res, 200, await queries.updateClient(id, body, actor));
      return;
    }
    if (req.method === "DELETE") {
      await queries.deleteClient(id, actor);
      sendJson(res, 200, { success: true });
      return;
    }
  }

  if (segments[0] === "api" && segments[1] === "clients" && segments[2] && segments[3] === "block") {
    ensureRole(actor, ["Administrator", "Angajat"]);
    const id = Number(segments[2]);
    if (req.method === "POST") {
      const body = await parseJsonBody(req);
      sendJson(res, 200, await queries.blockClient(id, body.reason || "Incident operational.", actor));
      return;
    }
    if (req.method === "DELETE") {
      sendJson(res, 200, await queries.unblockClient(id, actor));
      return;
    }
  }

  if (req.method === "GET" && url.pathname === "/api/rentals") {
    ensureAuthenticated(actor);
    const rentals = await queries.listRentals({
      clientId: actor.role === "Client" ? actor.clientId : url.searchParams.get("clientId"),
      vehicleId: url.searchParams.get("vehicleId")
    });
    sendJson(res, 200, rentals);
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/rentals") {
    ensureRole(actor, ["Administrator", "Angajat", "Client"]);
    const body = await parseJsonBody(req);
    requireFields(body, ["vehicleId", "startDate", "endDate"]);
    if (actor.role !== "Client") {
      requireFields(body, ["clientId"]);
    }
    const rental = await queries.createRental({
      ...body,
      clientId: actor.role === "Client" ? actor.clientId : body.clientId
    }, actor);
    sendJson(res, 201, rental);
    return;
  }

  if (segments[0] === "api" && segments[1] === "rentals" && segments[2]) {
    ensureRole(actor, ["Administrator", "Angajat", "Manager"]);
    const id = Number(segments[2]);
    if (req.method === "PUT") {
      const body = await parseJsonBody(req);
      requireFields(body, ["vehicleId", "clientId", "startDate", "endDate"]);
      const rental = await queries.updateRental(id, body, actor);
      sendJson(res, 200, rental);
      return;
    }
  }

  if (req.method === "GET" && url.pathname === "/api/reviews") {
    ensureAuthenticated(actor);
    sendJson(res, 200, await queries.listReviews());
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/reviews") {
    ensureRole(actor, ["Client"]);
    const body = await parseJsonBody(req);
    requireFields(body, ["rating", "title", "content"]);
    sendJson(res, 201, await queries.createReview({
      rating: Number(body.rating),
      title: body.title,
      content: body.content
    }, actor));
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/messages") {
    ensureRole(actor, ["Administrator", "Angajat", "Manager"]);
    sendJson(res, 200, await queries.listMessages());
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/messages") {
    ensureRole(actor, ["Client"]);
    const body = await parseJsonBody(req);
    requireFields(body, ["subject", "content"]);
    sendJson(res, 201, await queries.createMessage({
      subject: body.subject,
      content: body.content
    }, actor));
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/history") {
    ensureAuthenticated(actor);
    sendJson(res, 200, await queries.listHistory());
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/reports") {
    ensureAuthenticated(actor);
    sendJson(res, 200, await queries.getReports());
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/health") {
    sendJson(res, 200, { status: "ok" });
    return;
  }

  notFound(res);
}

function serveStatic(req, res) {
  const requestPath = req.url === "/" ? "/index.html" : req.url;
  const filePath = path.join(publicDir, requestPath);

  if (!filePath.startsWith(publicDir)) {
    sendText(res, 403, "Forbidden");
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      sendText(res, 404, "Not found");
      return;
    }

    const extension = path.extname(filePath);
    res.writeHead(200, { "Content-Type": mimeTypes[extension] || "text/plain; charset=utf-8" });
    res.end(data);
  });
}

async function getActor(req) {
  const authorization = req.headers.authorization || "";
  if (!authorization.startsWith("Bearer ")) {
    return null;
  }
  const token = authorization.slice("Bearer ".length);
  const session = getSession(token);
  return session ? { ...session, token } : null;
}

function ensureAuthenticated(actor) {
  if (!actor) {
    throw queries.createAppError(401, "Trebuie sa fii autentificat.");
  }
}

function ensureRole(actor, allowedRoles) {
  ensureAuthenticated(actor);
  if (!allowedRoles.includes(actor.role)) {
    throw queries.createAppError(403, "Nu ai permisiunea necesara.");
  }
}

function requireFields(payload, fields) {
  fields.forEach((field) => {
    if (payload[field] === undefined || payload[field] === null || payload[field] === "") {
      throw queries.createAppError(400, `Campul ${field} este obligatoriu.`);
    }
  });
}

function validateVehicle(payload) {
  requireFields(payload, ["plate", "kilometers", "fabricationDate", "pricePerHour", "brandId", "typeId", "classId"]);
  if (Number(payload.kilometers) < 0) {
    throw queries.createAppError(400, "Kilometrii trebuie sa fie pozitivi.");
  }
  if (Number(payload.pricePerHour) <= 0) {
    throw queries.createAppError(400, "Pretul pe ora trebuie sa fie mai mare ca zero.");
  }
}

function validateClient(payload) {
  requireFields(payload, ["lastName", "firstName", "address", "email", "phone"]);
}

function handleError(res, error) {
  if (error.code === "23505") {
    sendJson(res, 409, { error: "Exista deja o inregistrare cu aceste date unice." });
    return;
  }
  if (error.code === "23503") {
    sendJson(res, 409, { error: "Operatia nu este permisa din cauza relatiilor existente in baza de date." });
    return;
  }
  if (error.code === "P0001") {
    sendJson(res, 400, { error: error.message });
    return;
  }
  sendJson(res, error.statusCode || 500, { error: error.message || "A aparut o eroare neasteptata." });
}
