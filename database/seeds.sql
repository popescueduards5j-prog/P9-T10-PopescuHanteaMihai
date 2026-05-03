INSERT INTO utilizatori (username, parola_hash, rol) VALUES
  ('admin', 'pbkdf2$100000$a3c536c1e06b03320d55872c4e430c36$a3596588f95359a96db93a318d456284d0621349eb522bc032efbfd7028c011dc97c32876e684aaf215d06daf6cfada6a59b21471a59c7f6388dd3204e1f9d37', 'Administrator'),
  ('angajat', 'pbkdf2$100000$08a86ecc288965d5f22d874d03425a68$ae12b0aa19fba6608a88893dfb8483f4da8d0ccbef5252a9f42037b084b870a92427289ff7e0eca7b45db712f4bf28e974390642a8d72248236efb063bbb9ae3', 'Angajat'),
  ('manager', 'pbkdf2$100000$0cd08aca990bea11331851bd3b1016ef$95de66a80d3ba3133074240fc9e7c26a8e1516659d15bd1f1fad81bb89b862a841dedd5cf92c2f7286df261b646b0e5fa14b5f82f6f83c3b572330e17a8136ee', 'Manager');

INSERT INTO marci (nume, detalii) VALUES
  ('Dacia', 'Flota economica pentru oras'),
  ('Volkswagen', 'Modele compacte si business'),
  ('BMW', 'Vehicule premium');

INSERT INTO tipuri_vehicule (nume, detalii) VALUES
  ('Hatchback', 'Compact, potrivit urban'),
  ('SUV', 'Spatios si stabil'),
  ('Sedan', 'Confort sporit pentru drum lung');

INSERT INTO clase_vehicule (nume, descriere) VALUES
  ('Economy', 'Cost redus, trafic urban'),
  ('Business', 'Confort si consum echilibrat'),
  ('Premium', 'Dotari avansate si putere');

INSERT INTO clienti (nume, prenume, adresa, email, telefon) VALUES
  ('Popa', 'Ana', 'Bucuresti, Sector 2', 'ana.popa@email.com', '0712345678'),
  ('Stan', 'Mihai', 'Cluj-Napoca', 'mihai.stan@email.com', '0723456789'),
  ('Dobre', 'Ioana', 'Constanta', 'ioana.dobre@email.com', '0734567890');

INSERT INTO vehicule (nr_inmatriculare, kilometri, data_fabricatie, pret_pe_ora, status, id_marca, id_tip, id_clasa) VALUES
  ('B-101-RNT', 38200, '2021-03-12', 22.00, 'Disponibil', 1, 1, 1),
  ('CJ-88-AUTO', 29110, '2022-07-02', 38.00, 'Disponibil', 2, 2, 2),
  ('B-777-LUX', 16800, '2023-02-18', 55.00, 'Disponibil', 3, 3, 3);

INSERT INTO clienti_nedoriti (motiv, data_adaugare, id_client) VALUES
  ('Vehicul returnat deteriorat', CURRENT_DATE, 2);

INSERT INTO inchirieri (data_inceput, data_final, durata, cost_total, id_client, id_vehicul) VALUES
  ('2026-04-20 09:00:00', '2026-04-20 17:00:00', 8, 304.00, 1, 2);

INSERT INTO istoric_modificari (entitate, actiune, detalii, id_utilizator) VALUES
  ('Vehicul', 'Actualizare status', 'Vehiculul CJ-88-AUTO a fost marcat ca Inchiriat.', 1),
  ('ClientNedorit', 'Adaugare', 'Clientul Mihai Stan a fost adaugat pe lista neagra.', 1),
  ('Inchiriere', 'Creare', 'A fost inregistrata inchirierea initiala pentru Ana Popa.', 2);

INSERT INTO recenzii (rating, titlu, continut, id_client) VALUES
  (5, 'Experienta excelenta', 'Proces rapid, masina curata si personal foarte amabil.', 1),
  (4, 'Foarte bun', 'Pret corect si predare fara probleme. Voi reveni.', 3);

INSERT INTO mesaje (subiect, continut, id_client) VALUES
  ('Solicitare oferta weekend', 'As dori o oferta pentru un SUV disponibil in weekendul viitor.', 1),
  ('Intrebare predare', 'Pot preda masina sambata dupa ora 20:00?', 3);
