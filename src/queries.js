const { query, withTransaction } = require("./db");

function mapVehicle(row) {
  return {
    id: row.id_vehicul,
    plate: row.nr_inmatriculare,
    kilometers: row.kilometri,
    fabricationDate: row.data_fabricatie,
    pricePerHour: Number(row.pret_pe_ora),
    status: row.status,
    brandId: row.id_marca,
    brandName: row.marca,
    typeId: row.id_tip,
    typeName: row.tip,
    classId: row.id_clasa,
    className: row.clasa,
    availabilityStatus: row.availability_status || row.status,
    reservedUntil: row.reserved_until || null,
    nextReservationStart: row.next_reservation_start || null,
    nextReservationEnd: row.next_reservation_end || null
  };
}

function mapClient(row) {
  return {
    id: row.id_client,
    lastName: row.nume,
    firstName: row.prenume,
    address: row.adresa,
    email: row.email,
    phone: row.telefon,
    blocked: Boolean(row.id_incident),
    blockedReason: row.motiv || "",
    blockedAt: row.data_adaugare || null
  };
}

function mapRental(row) {
  return {
    id: row.id_inchiriere,
    startDate: row.data_inceput,
    endDate: row.data_final,
    durationHours: row.durata,
    totalCost: Number(row.cost_total),
    clientId: row.id_client,
    clientName: `${row.prenume} ${row.nume}`,
    vehicleId: row.id_vehicul,
    vehiclePlate: row.nr_inmatriculare
  };
}

function mapReview(row) {
  return {
    id: row.id_recenzie,
    rating: row.rating,
    title: row.titlu,
    content: row.continut,
    createdAt: row.data_creare,
    clientName: `${row.prenume} ${row.nume}`
  };
}

function mapMessage(row) {
  return {
    id: row.id_mesaj,
    subject: row.subiect,
    content: row.continut,
    createdAt: row.data_trimitere,
    clientName: `${row.prenume} ${row.nume}`,
    clientEmail: row.email,
    clientPhone: row.telefon
  };
}

async function getUserByUsername(username) {
  const result = await query(
    "SELECT id_utilizator, username, parola_hash, rol, id_client FROM utilizatori WHERE username = $1",
    [username]
  );
  return result.rows[0] || null;
}

async function getUserById(id) {
  const result = await query(
    "SELECT id_utilizator, username, rol, id_client FROM utilizatori WHERE id_utilizator = $1",
    [id]
  );
  return result.rows[0] || null;
}

async function createUser(payload) {
  const result = await query(
    "INSERT INTO utilizatori (username, parola_hash, rol, id_client) VALUES ($1, $2, $3, $4) RETURNING id_utilizator, username, rol, id_client",
    [payload.username, payload.passwordHash, payload.role, payload.clientId || null]
  );
  return result.rows[0];
}

async function registerClientUser(payload) {
  return withTransaction(async (client) => {
    const clientResult = await client.query(`
      INSERT INTO clienti (nume, prenume, adresa, email, telefon)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id_client
    `, [payload.lastName, payload.firstName, payload.address, payload.email, payload.phone]);

    const userResult = await client.query(
      "INSERT INTO utilizatori (username, parola_hash, rol, id_client) VALUES ($1, $2, 'Client', $3) RETURNING id_utilizator, username, rol, id_client",
      [payload.username, payload.passwordHash, clientResult.rows[0].id_client]
    );

    return userResult.rows[0];
  });
}

async function getDashboardSummary() {
  const [vehicleStats, clientStats, rentalStats, historyStats] = await Promise.all([
    query(`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'Disponibil')::int AS disponibile,
        COUNT(*) FILTER (WHERE status = 'Inchiriat')::int AS inchiriate
      FROM vehicule
    `),
    query(`
      SELECT
        COUNT(*)::int AS total,
        COUNT(cn.id_client)::int AS nedoriti
      FROM clienti c
      LEFT JOIN clienti_nedoriti cn ON cn.id_client = c.id_client
    `),
    query(`
      SELECT
        COUNT(*)::int AS total,
        COALESCE(SUM(cost_total), 0)::numeric AS venit
      FROM inchirieri
    `),
    query("SELECT COUNT(*)::int AS total FROM istoric_modificari")
  ]);

  return {
    vehicles: vehicleStats.rows[0],
    clients: clientStats.rows[0],
    rentals: {
      total: rentalStats.rows[0].total,
      revenue: Number(rentalStats.rows[0].venit)
    },
    history: historyStats.rows[0]
  };
}

async function listBrands() {
  const result = await query("SELECT id_marca AS id, nume AS name, detalii AS details FROM marci ORDER BY nume");
  return result.rows;
}

async function createBrand(payload, actor) {
  return withTransaction(async (client) => {
    const result = await client.query(
      "INSERT INTO marci (nume, detalii) VALUES ($1, $2) RETURNING id_marca AS id, nume AS name, detalii AS details",
      [payload.name, payload.details]
    );
    await insertHistory(client, actor, "Marca", "Adaugare", `Marca ${payload.name} a fost adaugata.`);
    return result.rows[0];
  });
}

async function updateBrand(id, payload, actor) {
  return withTransaction(async (client) => {
    const result = await client.query(
      "UPDATE marci SET nume = $1, detalii = $2 WHERE id_marca = $3 RETURNING id_marca AS id, nume AS name, detalii AS details",
      [payload.name, payload.details, id]
    );
    await ensureFound(result.rows[0], "Marca inexistenta.");
    await insertHistory(client, actor, "Marca", "Modificare", `Marca ${payload.name} a fost actualizata.`);
    return result.rows[0];
  });
}

async function deleteBrand(id, actor) {
  return withTransaction(async (client) => {
    const result = await client.query("DELETE FROM marci WHERE id_marca = $1 RETURNING nume", [id]);
    await ensureFound(result.rows[0], "Marca inexistenta.");
    await insertHistory(client, actor, "Marca", "Stergere", `Marca ${result.rows[0].nume} a fost stearsa.`);
  });
}

async function listTypes() {
  const result = await query("SELECT id_tip AS id, nume AS name, detalii AS details FROM tipuri_vehicule ORDER BY nume");
  return result.rows;
}

async function createType(payload, actor) {
  return withTransaction(async (client) => {
    const result = await client.query(
      "INSERT INTO tipuri_vehicule (nume, detalii) VALUES ($1, $2) RETURNING id_tip AS id, nume AS name, detalii AS details",
      [payload.name, payload.details]
    );
    await insertHistory(client, actor, "TipVehicul", "Adaugare", `Tipul ${payload.name} a fost adaugat.`);
    return result.rows[0];
  });
}

async function updateType(id, payload, actor) {
  return withTransaction(async (client) => {
    const result = await client.query(
      "UPDATE tipuri_vehicule SET nume = $1, detalii = $2 WHERE id_tip = $3 RETURNING id_tip AS id, nume AS name, detalii AS details",
      [payload.name, payload.details, id]
    );
    await ensureFound(result.rows[0], "Tip inexistent.");
    await insertHistory(client, actor, "TipVehicul", "Modificare", `Tipul ${payload.name} a fost actualizat.`);
    return result.rows[0];
  });
}

async function deleteType(id, actor) {
  return withTransaction(async (client) => {
    const result = await client.query("DELETE FROM tipuri_vehicule WHERE id_tip = $1 RETURNING nume", [id]);
    await ensureFound(result.rows[0], "Tip inexistent.");
    await insertHistory(client, actor, "TipVehicul", "Stergere", `Tipul ${result.rows[0].nume} a fost sters.`);
  });
}

async function listClasses() {
  const result = await query("SELECT id_clasa AS id, nume AS name, descriere AS description FROM clase_vehicule ORDER BY nume");
  return result.rows;
}

async function createClass(payload, actor) {
  return withTransaction(async (client) => {
    const result = await client.query(
      "INSERT INTO clase_vehicule (nume, descriere) VALUES ($1, $2) RETURNING id_clasa AS id, nume AS name, descriere AS description",
      [payload.name, payload.description]
    );
    await insertHistory(client, actor, "ClasaVehicul", "Adaugare", `Clasa ${payload.name} a fost adaugata.`);
    return result.rows[0];
  });
}

async function updateClass(id, payload, actor) {
  return withTransaction(async (client) => {
    const result = await client.query(
      "UPDATE clase_vehicule SET nume = $1, descriere = $2 WHERE id_clasa = $3 RETURNING id_clasa AS id, nume AS name, descriere AS description",
      [payload.name, payload.description, id]
    );
    await ensureFound(result.rows[0], "Clasa inexistenta.");
    await insertHistory(client, actor, "ClasaVehicul", "Modificare", `Clasa ${payload.name} a fost actualizata.`);
    return result.rows[0];
  });
}

async function deleteClass(id, actor) {
  return withTransaction(async (client) => {
    const result = await client.query("DELETE FROM clase_vehicule WHERE id_clasa = $1 RETURNING nume", [id]);
    await ensureFound(result.rows[0], "Clasa inexistenta.");
    await insertHistory(client, actor, "ClasaVehicul", "Stergere", `Clasa ${result.rows[0].nume} a fost stearsa.`);
  });
}

async function listVehicles(filters = {}) {
  const values = [];
  const where = [];
  if (filters.search) {
    values.push(`%${filters.search}%`);
    where.push(`(
      LOWER(v.nr_inmatriculare) LIKE LOWER($${values.length}) OR
      LOWER(m.nume) LIKE LOWER($${values.length}) OR
      LOWER(cv.nume) LIKE LOWER($${values.length})
    )`);
  }
  if (filters.status && filters.status !== "all") {
    values.push(filters.status);
    where.push(`(
      CASE
        WHEN active_rental.data_final IS NOT NULL THEN 'Rezervat'
        ELSE 'Disponibil'
      END = $${values.length}
    )`);
  }

  const sql = `
    SELECT
      v.id_vehicul,
      v.nr_inmatriculare,
      v.kilometri,
      v.data_fabricatie,
      v.pret_pe_ora,
      v.status,
      v.id_marca,
      m.nume AS marca,
      v.id_tip,
      tv.nume AS tip,
      v.id_clasa,
      cv.nume AS clasa,
      active_rental.data_final AS reserved_until,
      next_rental.data_inceput AS next_reservation_start,
      next_rental.data_final AS next_reservation_end,
      CASE
        WHEN active_rental.data_final IS NOT NULL THEN 'Rezervat'
        ELSE 'Disponibil'
      END AS availability_status
    FROM vehicule v
    JOIN marci m ON m.id_marca = v.id_marca
    JOIN tipuri_vehicule tv ON tv.id_tip = v.id_tip
    JOIN clase_vehicule cv ON cv.id_clasa = v.id_clasa
    LEFT JOIN LATERAL (
      SELECT i.data_final
      FROM inchirieri i
      WHERE i.id_vehicul = v.id_vehicul
        AND CURRENT_TIMESTAMP >= i.data_inceput
        AND CURRENT_TIMESTAMP < i.data_final
      ORDER BY i.data_final ASC
      LIMIT 1
    ) active_rental ON true
    LEFT JOIN LATERAL (
      SELECT i.data_inceput, i.data_final
      FROM inchirieri i
      WHERE i.id_vehicul = v.id_vehicul
        AND i.data_inceput > CURRENT_TIMESTAMP
      ORDER BY i.data_inceput ASC
      LIMIT 1
    ) next_rental ON true
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY v.id_vehicul DESC
  `;
  const result = await query(sql, values);
  return result.rows.map(mapVehicle);
}

async function createVehicle(payload, actor) {
  return withTransaction(async (client) => {
    const result = await client.query(`
      INSERT INTO vehicule (nr_inmatriculare, kilometri, data_fabricatie, pret_pe_ora, status, id_marca, id_tip, id_clasa)
      VALUES ($1, $2, $3, $4, COALESCE($5, 'Disponibil'), $6, $7, $8)
      RETURNING id_vehicul
    `, [
      payload.plate,
      payload.kilometers,
      payload.fabricationDate,
      payload.pricePerHour,
      payload.status,
      payload.brandId,
      payload.typeId,
      payload.classId
    ]);
    await insertHistory(client, actor, "Vehicul", "Adaugare", `Vehiculul ${payload.plate} a fost adaugat.`);
    return getVehicleById(result.rows[0].id_vehicul, client);
  });
}

async function updateVehicle(id, payload, actor) {
  return withTransaction(async (client) => {
    const result = await client.query(`
      UPDATE vehicule
      SET nr_inmatriculare = $1, kilometri = $2, data_fabricatie = $3, pret_pe_ora = $4, status = $5,
          id_marca = $6, id_tip = $7, id_clasa = $8
      WHERE id_vehicul = $9
      RETURNING id_vehicul
    `, [
      payload.plate,
      payload.kilometers,
      payload.fabricationDate,
      payload.pricePerHour,
      payload.status,
      payload.brandId,
      payload.typeId,
      payload.classId,
      id
    ]);
    await ensureFound(result.rows[0], "Vehicul inexistent.");
    await insertHistory(client, actor, "Vehicul", "Modificare", `Vehiculul ${payload.plate} a fost actualizat.`);
    return getVehicleById(id, client);
  });
}

async function deleteVehicle(id, actor) {
  return withTransaction(async (client) => {
    const result = await client.query("DELETE FROM vehicule WHERE id_vehicul = $1 RETURNING nr_inmatriculare", [id]);
    await ensureFound(result.rows[0], "Vehicul inexistent.");
    await insertHistory(client, actor, "Vehicul", "Stergere", `Vehiculul ${result.rows[0].nr_inmatriculare} a fost sters.`);
  });
}

async function getVehicleById(id, dbClient = null) {
  const executor = dbClient || { query };
  const result = await executor.query(`
    SELECT
      v.id_vehicul,
      v.nr_inmatriculare,
      v.kilometri,
      v.data_fabricatie,
      v.pret_pe_ora,
      v.status,
      v.id_marca,
      m.nume AS marca,
      v.id_tip,
      tv.nume AS tip,
      v.id_clasa,
      cv.nume AS clasa
    FROM vehicule v
    JOIN marci m ON m.id_marca = v.id_marca
    JOIN tipuri_vehicule tv ON tv.id_tip = v.id_tip
    JOIN clase_vehicule cv ON cv.id_clasa = v.id_clasa
    WHERE v.id_vehicul = $1
  `, [id]);
  return result.rows[0] ? mapVehicle(result.rows[0]) : null;
}

async function listClients() {
  const result = await query(`
    SELECT
      c.id_client,
      c.nume,
      c.prenume,
      c.adresa,
      c.email,
      c.telefon,
      cn.id_incident,
      cn.motiv,
      cn.data_adaugare
    FROM clienti c
    LEFT JOIN clienti_nedoriti cn ON cn.id_client = c.id_client
    ORDER BY c.id_client DESC
  `);
  return result.rows.map(mapClient);
}

async function listClientsByIds(clientIds) {
  if (!clientIds?.length) {
    return [];
  }
  const result = await query(`
    SELECT
      c.id_client,
      c.nume,
      c.prenume,
      c.adresa,
      c.email,
      c.telefon,
      cn.id_incident,
      cn.motiv,
      cn.data_adaugare
    FROM clienti c
    LEFT JOIN clienti_nedoriti cn ON cn.id_client = c.id_client
    WHERE c.id_client = ANY($1::int[])
    ORDER BY c.id_client DESC
  `, [clientIds]);
  return result.rows.map(mapClient);
}

async function createClient(payload, actor) {
  return withTransaction(async (client) => {
    const result = await client.query(`
      INSERT INTO clienti (nume, prenume, adresa, email, telefon)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id_client
    `, [payload.lastName, payload.firstName, payload.address, payload.email, payload.phone]);

    if (payload.blocked) {
      await client.query(
        "INSERT INTO clienti_nedoriti (motiv, id_client) VALUES ($1, $2)",
        [payload.blockedReason || "Marcat manual din sistem.", result.rows[0].id_client]
      );
    }

    await insertHistory(client, actor, "Client", "Adaugare", `Clientul ${payload.firstName} ${payload.lastName} a fost adaugat.`);
    return getClientById(result.rows[0].id_client, client);
  });
}

async function updateClient(id, payload, actor) {
  return withTransaction(async (client) => {
    const result = await client.query(`
      UPDATE clienti
      SET nume = $1, prenume = $2, adresa = $3, email = $4, telefon = $5
      WHERE id_client = $6
      RETURNING id_client
    `, [payload.lastName, payload.firstName, payload.address, payload.email, payload.phone, id]);
    await ensureFound(result.rows[0], "Client inexistent.");

    await syncBlockedClient(client, id, payload.blocked, payload.blockedReason);
    await insertHistory(client, actor, "Client", "Modificare", `Clientul ${payload.firstName} ${payload.lastName} a fost actualizat.`);
    return getClientById(id, client);
  });
}

async function deleteClient(id, actor) {
  return withTransaction(async (client) => {
    const result = await client.query("DELETE FROM clienti WHERE id_client = $1 RETURNING nume, prenume", [id]);
    await ensureFound(result.rows[0], "Client inexistent.");
    await insertHistory(client, actor, "Client", "Stergere", `Clientul ${result.rows[0].prenume} ${result.rows[0].nume} a fost sters.`);
  });
}

async function blockClient(id, reason, actor) {
  return withTransaction(async (client) => {
    const existing = await client.query("SELECT id_client FROM clienti WHERE id_client = $1", [id]);
    await ensureFound(existing.rows[0], "Client inexistent.");
    await syncBlockedClient(client, id, true, reason);
    const current = await getClientById(id, client);
    await insertHistory(client, actor, "ClientNedorit", "Marcare", `Clientul ${current.firstName} ${current.lastName} a fost marcat ca nedorit.`);
    return current;
  });
}

async function unblockClient(id, actor) {
  return withTransaction(async (client) => {
    const current = await getClientById(id, client);
    await ensureFound(current, "Client inexistent.");
    await syncBlockedClient(client, id, false, "");
    await insertHistory(client, actor, "ClientNedorit", "Eliminare", `Clientul ${current.firstName} ${current.lastName} a fost eliminat de pe lista neagra.`);
    return getClientById(id, client);
  });
}

async function getClientById(id, dbClient = null) {
  const executor = dbClient || { query };
  const result = await executor.query(`
    SELECT
      c.id_client,
      c.nume,
      c.prenume,
      c.adresa,
      c.email,
      c.telefon,
      cn.id_incident,
      cn.motiv,
      cn.data_adaugare
    FROM clienti c
    LEFT JOIN clienti_nedoriti cn ON cn.id_client = c.id_client
    WHERE c.id_client = $1
  `, [id]);
  return result.rows[0] ? mapClient(result.rows[0]) : null;
}

async function getClientDashboardSummary(clientId) {
  const [rentals, availableVehicles, clientProfile] = await Promise.all([
    query(`
      SELECT COUNT(*)::int AS total, COALESCE(SUM(cost_total), 0)::numeric AS spent
      FROM inchirieri
      WHERE id_client = $1
    `, [clientId]),
    query(`
      SELECT COUNT(*)::int AS available
      FROM vehicule
      WHERE status = 'Disponibil'
    `),
    getClientById(clientId)
  ]);

  return {
    vehicles: {
      total: 0,
      disponibile: availableVehicles.rows[0].available,
      inchiriate: 0
    },
    clients: {
      total: 1,
      nedoriti: clientProfile?.blocked ? 1 : 0
    },
    rentals: {
      total: rentals.rows[0].total,
      revenue: Number(rentals.rows[0].spent)
    },
    history: {
      total: 0
    }
  };
}

async function syncBlockedClient(client, clientId, blocked, blockedReason) {
  if (blocked) {
    await client.query(`
      INSERT INTO clienti_nedoriti (motiv, id_client)
      VALUES ($1, $2)
      ON CONFLICT (id_client)
      DO UPDATE SET motiv = EXCLUDED.motiv, data_adaugare = CURRENT_DATE
    `, [blockedReason || "Marcat manual din sistem.", clientId]);
  } else {
    await client.query("DELETE FROM clienti_nedoriti WHERE id_client = $1", [clientId]);
  }
}

async function listRentals(filters = {}) {
  const values = [];
  const where = [];
  if (filters.clientId) {
    values.push(filters.clientId);
    where.push(`i.id_client = $${values.length}`);
  }
  if (filters.vehicleId) {
    values.push(filters.vehicleId);
    where.push(`i.id_vehicul = $${values.length}`);
  }

  const result = await query(`
    SELECT
      i.id_inchiriere,
      i.data_inceput,
      i.data_final,
      i.durata,
      i.cost_total,
      i.id_client,
      c.nume,
      c.prenume,
      i.id_vehicul,
      v.nr_inmatriculare
    FROM inchirieri i
    JOIN clienti c ON c.id_client = i.id_client
    JOIN vehicule v ON v.id_vehicul = i.id_vehicul
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY i.data_inceput DESC
  `, values);
  return result.rows.map(mapRental);
}

async function createRental(payload, actor) {
  const startDate = new Date(payload.startDate);
  const endDate = new Date(payload.endDate);
  const durationHours = Math.ceil((endDate - startDate) / 36e5);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || durationHours <= 0) {
    throw createAppError(400, "Intervalul de inchiriere este invalid.");
  }

  return withTransaction(async (client) => {
    const blockedClient = await client.query(`
      SELECT c.id_client
      FROM clienti c
      LEFT JOIN clienti_nedoriti cn ON cn.id_client = c.id_client
      WHERE c.id_client = $1 AND cn.id_incident IS NOT NULL
    `, [payload.clientId]);
    if (blockedClient.rows[0]) {
      throw createAppError(400, "Clientul este pe lista de clienti nedoriti.");
    }

    const vehicleResult = await client.query(
      "SELECT nr_inmatriculare, pret_pe_ora FROM vehicule WHERE id_vehicul = $1",
      [payload.vehicleId]
    );
    const vehicle = vehicleResult.rows[0];
    await ensureFound(vehicle, "Vehicul inexistent.");

    const overlapResult = await client.query(`
      SELECT data_final
      FROM inchirieri
      WHERE id_vehicul = $1
        AND $2::timestamp < data_final
        AND $3::timestamp > data_inceput
      ORDER BY data_final DESC
      LIMIT 1
    `, [payload.vehicleId, payload.startDate, payload.endDate]);
    if (overlapResult.rows[0]) {
      throw createAppError(
        409,
        `Vehiculul este rezervat in intervalul selectat. Poate fi rezervat dupa ${new Date(overlapResult.rows[0].data_final).toLocaleString("ro-RO")}.`
      );
    }

    const calculatedCost = Number(vehicle.pret_pe_ora) * durationHours;
    const totalCost = ["Administrator", "Manager"].includes(actor.role) && payload.totalCost !== undefined && payload.totalCost !== null
      ? Number(payload.totalCost)
      : calculatedCost;
    if (Number.isNaN(totalCost) || totalCost < 0) {
      throw createAppError(400, "Costul total este invalid.");
    }
    const result = await client.query(`
      INSERT INTO inchirieri (data_inceput, data_final, durata, cost_total, id_client, id_vehicul)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id_inchiriere
    `, [payload.startDate, payload.endDate, durationHours, totalCost, payload.clientId, payload.vehicleId]);

    const rental = await getRentalById(result.rows[0].id_inchiriere, client);
    await insertHistory(client, actor, "Inchiriere", "Creare", `Inchiriere noua pentru ${rental.clientName} cu vehiculul ${rental.vehiclePlate}.`);
    await insertHistory(client, actor, "Vehicul", "Actualizare status", `Vehiculul ${rental.vehiclePlate} a fost marcat automat ca Inchiriat.`);
    return rental;
  });
}

async function updateRental(id, payload, actor) {
  const startDate = new Date(payload.startDate);
  const endDate = new Date(payload.endDate);
  const durationHours = Math.ceil((endDate - startDate) / 36e5);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || durationHours <= 0) {
    throw createAppError(400, "Intervalul de inchiriere este invalid.");
  }

  return withTransaction(async (client) => {
    const currentResult = await client.query("SELECT id_vehicul FROM inchirieri WHERE id_inchiriere = $1", [id]);
    await ensureFound(currentResult.rows[0], "Inchiriere inexistenta.");

    const overlapResult = await client.query(`
      SELECT data_final
      FROM inchirieri
      WHERE id_vehicul = $1
        AND id_inchiriere <> $4
        AND $2::timestamp < data_final
        AND $3::timestamp > data_inceput
      ORDER BY data_final DESC
      LIMIT 1
    `, [payload.vehicleId, payload.startDate, payload.endDate, id]);
    if (overlapResult.rows[0]) {
      throw createAppError(
        409,
        `Vehiculul este rezervat in intervalul selectat. Poate fi folosit dupa ${new Date(overlapResult.rows[0].data_final).toLocaleString("ro-RO")}.`
      );
    }

    const vehicleResult = await client.query("SELECT pret_pe_ora FROM vehicule WHERE id_vehicul = $1", [payload.vehicleId]);
    await ensureFound(vehicleResult.rows[0], "Vehicul inexistent.");
    const calculatedCost = Number(vehicleResult.rows[0].pret_pe_ora) * durationHours;
    const totalCost = ["Administrator", "Manager"].includes(actor.role) && payload.totalCost !== undefined && payload.totalCost !== null
      ? Number(payload.totalCost)
      : calculatedCost;
    if (Number.isNaN(totalCost) || totalCost < 0) {
      throw createAppError(400, "Costul total este invalid.");
    }

    await client.query(`
      UPDATE inchirieri
      SET data_inceput = $1, data_final = $2, durata = $3, cost_total = $4, id_client = $5, id_vehicul = $6
      WHERE id_inchiriere = $7
    `, [payload.startDate, payload.endDate, durationHours, totalCost, payload.clientId, payload.vehicleId, id]);

    const rental = await getRentalById(id, client);
    await insertHistory(client, actor, "Inchiriere", "Modificare", `Inchirierea ${id} a fost actualizata.`);
    return rental;
  });
}

async function getRentalById(id, dbClient = null) {
  const executor = dbClient || { query };
  const result = await executor.query(`
    SELECT
      i.id_inchiriere,
      i.data_inceput,
      i.data_final,
      i.durata,
      i.cost_total,
      i.id_client,
      c.nume,
      c.prenume,
      i.id_vehicul,
      v.nr_inmatriculare
    FROM inchirieri i
    JOIN clienti c ON c.id_client = i.id_client
    JOIN vehicule v ON v.id_vehicul = i.id_vehicul
    WHERE i.id_inchiriere = $1
  `, [id]);
  return result.rows[0] ? mapRental(result.rows[0]) : null;
}

async function listHistory() {
  const result = await query(`
    SELECT
      h.id_istoric,
      h.entitate,
      h.actiune,
      h.detalii,
      h.data_modificare,
      u.id_utilizator,
      u.username
    FROM istoric_modificari h
    JOIN utilizatori u ON u.id_utilizator = h.id_utilizator
    ORDER BY h.data_modificare DESC
  `);
  return result.rows.map((row) => ({
    id: row.id_istoric,
    entity: row.entitate,
    action: row.actiune,
    details: row.detalii,
    timestamp: row.data_modificare,
    userId: row.id_utilizator,
    username: row.username
  }));
}

async function listReviews() {
  const result = await query(`
    SELECT r.id_recenzie, r.rating, r.titlu, r.continut, r.data_creare, c.prenume, c.nume
    FROM recenzii r
    JOIN clienti c ON c.id_client = r.id_client
    ORDER BY r.data_creare DESC
  `);
  return result.rows.map(mapReview);
}

async function createReview(payload, actor) {
  return withTransaction(async (client) => {
    const result = await client.query(`
      INSERT INTO recenzii (rating, titlu, continut, id_client)
      VALUES ($1, $2, $3, $4)
      RETURNING id_recenzie
    `, [payload.rating, payload.title, payload.content, actor.clientId]);
    await insertHistory(client, actor, "Recenzie", "Adaugare", `Utilizatorul ${actor.username} a adaugat o recenzie.`);
    const reviews = await listReviews();
    return reviews.find((item) => item.id === result.rows[0].id_recenzie);
  });
}

async function listMessages() {
  const result = await query(`
    SELECT m.id_mesaj, m.subiect, m.continut, m.data_trimitere, c.prenume, c.nume, c.email, c.telefon
    FROM mesaje m
    JOIN clienti c ON c.id_client = m.id_client
    ORDER BY m.data_trimitere DESC
  `);
  return result.rows.map(mapMessage);
}

async function createMessage(payload, actor) {
  return withTransaction(async (client) => {
    const result = await client.query(`
      INSERT INTO mesaje (subiect, continut, id_client)
      VALUES ($1, $2, $3)
      RETURNING id_mesaj
    `, [payload.subject, payload.content, actor.clientId]);
    await insertHistory(client, actor, "Mesaj", "Adaugare", `Utilizatorul ${actor.username} a trimis un mesaj nou.`);
    const messages = await listMessages();
    return messages.find((item) => item.id === result.rows[0].id_mesaj);
  });
}

async function listHistoryByUserId(userId) {
  const result = await query(`
    SELECT
      h.id_istoric,
      h.entitate,
      h.actiune,
      h.detalii,
      h.data_modificare,
      u.id_utilizator,
      u.username
    FROM istoric_modificari h
    JOIN utilizatori u ON u.id_utilizator = h.id_utilizator
    WHERE h.id_utilizator = $1
    ORDER BY h.data_modificare DESC
  `, [userId]);
  return result.rows.map((row) => ({
    id: row.id_istoric,
    entity: row.entitate,
    action: row.actiune,
    details: row.detalii,
    timestamp: row.data_modificare,
    userId: row.id_utilizator,
    username: row.username
  }));
}

async function getReports() {
  const [rentals, vehicles, clients, topVehicle, topClient] = await Promise.all([
    query("SELECT COUNT(*)::int AS total, COALESCE(SUM(cost_total), 0)::numeric AS revenue FROM inchirieri"),
    query(`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'Disponibil')::int AS available
      FROM vehicule
    `),
    query(`
      SELECT
        COUNT(*)::int AS total,
        COUNT(cn.id_client)::int AS blocked
      FROM clienti c
      LEFT JOIN clienti_nedoriti cn ON cn.id_client = c.id_client
    `),
    query(`
      SELECT v.nr_inmatriculare, COUNT(*)::int AS total
      FROM inchirieri i
      JOIN vehicule v ON v.id_vehicul = i.id_vehicul
      GROUP BY v.nr_inmatriculare
      ORDER BY total DESC, v.nr_inmatriculare ASC
      LIMIT 1
    `),
    query(`
      SELECT CONCAT(c.prenume, ' ', c.nume) AS nume_complet, COUNT(*)::int AS total
      FROM inchirieri i
      JOIN clienti c ON c.id_client = i.id_client
      GROUP BY nume_complet
      ORDER BY total DESC, nume_complet ASC
      LIMIT 1
    `)
  ]);

  return {
    rentals: {
      total: rentals.rows[0].total,
      revenue: Number(rentals.rows[0].revenue)
    },
    vehicles: vehicles.rows[0],
    clients: clients.rows[0],
    topVehicle: topVehicle.rows[0] || null,
    topClient: topClient.rows[0] || null
  };
}

async function insertHistory(client, actor, entity, action, details) {
  await client.query(
    "INSERT INTO istoric_modificari (entitate, actiune, detalii, id_utilizator) VALUES ($1, $2, $3, $4)",
    [entity, action, details, actor.id]
  );
}

async function ensureFound(value, message) {
  if (!value) {
    throw createAppError(404, message);
  }
}

function createAppError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

module.exports = {
  getUserByUsername,
  getUserById,
  createUser,
  registerClientUser,
  getDashboardSummary,
  getClientDashboardSummary,
  listBrands,
  createBrand,
  updateBrand,
  deleteBrand,
  listTypes,
  createType,
  updateType,
  deleteType,
  listClasses,
  createClass,
  updateClass,
  deleteClass,
  listVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  listClients,
  listClientsByIds,
  createClient,
  updateClient,
  deleteClient,
  blockClient,
  unblockClient,
  listRentals,
  createRental,
  updateRental,
  listHistory,
  listHistoryByUserId,
  listReviews,
  createReview,
  listMessages,
  createMessage,
  getReports,
  createAppError
};
