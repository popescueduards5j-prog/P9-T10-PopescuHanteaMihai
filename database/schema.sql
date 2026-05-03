DROP TABLE IF EXISTS istoric_modificari CASCADE;
DROP TABLE IF EXISTS mesaje CASCADE;
DROP TABLE IF EXISTS recenzii CASCADE;
DROP TABLE IF EXISTS inchirieri CASCADE;
DROP TABLE IF EXISTS clienti_nedoriti CASCADE;
DROP TABLE IF EXISTS clienti CASCADE;
DROP TABLE IF EXISTS vehicule CASCADE;
DROP TABLE IF EXISTS clase_vehicule CASCADE;
DROP TABLE IF EXISTS tipuri_vehicule CASCADE;
DROP TABLE IF EXISTS marci CASCADE;
DROP TABLE IF EXISTS utilizatori CASCADE;

CREATE TABLE utilizatori (
  id_utilizator SERIAL PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  parola_hash VARCHAR(255) NOT NULL,
  rol VARCHAR(20) NOT NULL CHECK (rol IN ('Administrator', 'Angajat', 'Manager', 'Client')),
  id_client INTEGER UNIQUE
);

CREATE TABLE marci (
  id_marca SERIAL PRIMARY KEY,
  nume VARCHAR(100) NOT NULL UNIQUE,
  detalii VARCHAR(255) NOT NULL
);

CREATE TABLE tipuri_vehicule (
  id_tip SERIAL PRIMARY KEY,
  nume VARCHAR(100) NOT NULL UNIQUE,
  detalii VARCHAR(255) NOT NULL
);

CREATE TABLE clase_vehicule (
  id_clasa SERIAL PRIMARY KEY,
  nume VARCHAR(100) NOT NULL UNIQUE,
  descriere VARCHAR(255) NOT NULL
);

CREATE TABLE clienti (
  id_client SERIAL PRIMARY KEY,
  nume VARCHAR(100) NOT NULL,
  prenume VARCHAR(100) NOT NULL,
  adresa VARCHAR(255) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  telefon VARCHAR(20) NOT NULL UNIQUE
);

ALTER TABLE utilizatori
ADD CONSTRAINT fk_utilizatori_client
FOREIGN KEY (id_client) REFERENCES clienti(id_client) ON DELETE SET NULL;

CREATE TABLE vehicule (
  id_vehicul SERIAL PRIMARY KEY,
  nr_inmatriculare VARCHAR(20) NOT NULL UNIQUE,
  kilometri INTEGER NOT NULL CHECK (kilometri >= 0),
  data_fabricatie DATE NOT NULL,
  pret_pe_ora NUMERIC(10, 2) NOT NULL CHECK (pret_pe_ora > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'Disponibil' CHECK (status IN ('Disponibil', 'Inchiriat')),
  id_marca INTEGER NOT NULL REFERENCES marci(id_marca) ON UPDATE CASCADE,
  id_tip INTEGER NOT NULL REFERENCES tipuri_vehicule(id_tip) ON UPDATE CASCADE,
  id_clasa INTEGER NOT NULL REFERENCES clase_vehicule(id_clasa) ON UPDATE CASCADE
);

CREATE TABLE clienti_nedoriti (
  id_incident SERIAL PRIMARY KEY,
  motiv VARCHAR(255) NOT NULL,
  data_adaugare DATE NOT NULL DEFAULT CURRENT_DATE,
  id_client INTEGER NOT NULL UNIQUE REFERENCES clienti(id_client) ON DELETE CASCADE
);

CREATE TABLE inchirieri (
  id_inchiriere SERIAL PRIMARY KEY,
  data_inceput TIMESTAMP NOT NULL,
  data_final TIMESTAMP NOT NULL,
  durata INTEGER NOT NULL CHECK (durata > 0),
  cost_total NUMERIC(10, 2) NOT NULL CHECK (cost_total >= 0),
  id_client INTEGER NOT NULL REFERENCES clienti(id_client) ON UPDATE CASCADE,
  id_vehicul INTEGER NOT NULL REFERENCES vehicule(id_vehicul) ON UPDATE CASCADE,
  CONSTRAINT chk_perioada_inchiriere CHECK (data_final > data_inceput)
);

CREATE TABLE recenzii (
  id_recenzie SERIAL PRIMARY KEY,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  titlu VARCHAR(120) NOT NULL,
  continut VARCHAR(600) NOT NULL,
  data_creare TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  id_client INTEGER NOT NULL REFERENCES clienti(id_client) ON DELETE CASCADE
);

CREATE TABLE mesaje (
  id_mesaj SERIAL PRIMARY KEY,
  subiect VARCHAR(160) NOT NULL,
  continut VARCHAR(1200) NOT NULL,
  data_trimitere TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  id_client INTEGER NOT NULL REFERENCES clienti(id_client) ON DELETE CASCADE
);

CREATE TABLE istoric_modificari (
  id_istoric SERIAL PRIMARY KEY,
  entitate VARCHAR(100) NOT NULL,
  actiune VARCHAR(100) NOT NULL,
  detalii VARCHAR(255) NOT NULL,
  data_modificare TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  id_utilizator INTEGER NOT NULL REFERENCES utilizatori(id_utilizator) ON UPDATE CASCADE
);

CREATE INDEX idx_vehicule_status ON vehicule(status);
CREATE INDEX idx_vehicule_marca ON vehicule(id_marca);
CREATE INDEX idx_vehicule_clasa ON vehicule(id_clasa);
CREATE INDEX idx_inchirieri_client ON inchirieri(id_client);
CREATE INDEX idx_inchirieri_vehicul ON inchirieri(id_vehicul);
CREATE INDEX idx_istoric_utilizator ON istoric_modificari(id_utilizator);
CREATE INDEX idx_recenzii_client ON recenzii(id_client);
CREATE INDEX idx_mesaje_client ON mesaje(id_client);

CREATE OR REPLACE FUNCTION verifica_client_nedorit()
RETURNS TRIGGER AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM clienti_nedoriti
    WHERE id_client = NEW.id_client
  ) THEN
    RAISE EXCEPTION 'Clientul este pe lista de clienti nedoriti si nu poate inchiria.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION verifica_disponibilitate_interval()
RETURNS TRIGGER AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM inchirieri i
    WHERE i.id_vehicul = NEW.id_vehicul
      AND i.id_inchiriere <> COALESCE(NEW.id_inchiriere, -1)
      AND NEW.data_inceput < i.data_final
      AND NEW.data_final > i.data_inceput
  ) THEN
    RAISE EXCEPTION 'Vehiculul este deja rezervat in intervalul selectat.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION sincronizeaza_status_vehicul()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE vehicule
  SET status = CASE
    WHEN EXISTS (
      SELECT 1
      FROM inchirieri i
      WHERE i.id_vehicul = vehicule.id_vehicul
        AND CURRENT_TIMESTAMP >= i.data_inceput
        AND CURRENT_TIMESTAMP < i.data_final
    ) THEN 'Inchiriat'
    ELSE 'Disponibil'
  END
  WHERE id_vehicul IN (
    COALESCE(NEW.id_vehicul, -1),
    COALESCE(OLD.id_vehicul, -1)
  );

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_verifica_client_nedorit
BEFORE INSERT OR UPDATE ON inchirieri
FOR EACH ROW
EXECUTE FUNCTION verifica_client_nedorit();

CREATE TRIGGER trg_verifica_disponibilitate_interval
BEFORE INSERT OR UPDATE ON inchirieri
FOR EACH ROW
EXECUTE FUNCTION verifica_disponibilitate_interval();

CREATE TRIGGER trg_sincronizeaza_status_vehicul_insert
AFTER INSERT ON inchirieri
FOR EACH ROW
EXECUTE FUNCTION sincronizeaza_status_vehicul();

CREATE TRIGGER trg_sincronizeaza_status_vehicul_update
AFTER UPDATE ON inchirieri
FOR EACH ROW
EXECUTE FUNCTION sincronizeaza_status_vehicul();

CREATE TRIGGER trg_sincronizeaza_status_vehicul_delete
AFTER DELETE ON inchirieri
FOR EACH ROW
EXECUTE FUNCTION sincronizeaza_status_vehicul();
