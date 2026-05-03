# RentFlow - sistem web pentru inchirieri auto

## Echipa

- Popescu Eduard
- Hantea Lorena
- Mihai Raluca

Aplicatia este construita pe baza PDF-ului si diagramelor primite:
- autentificare pe roluri: `Administrator`, `Angajat`, `Manager`, `Client`
- gestiune vehicule, clienti, marci, tipuri si clase
- inregistrare inchiriere cu validare client nedorit si disponibilitate vehicul
- calcul automat durata si cost total
- actualizare status vehicul dupa inchiriere
- istoric modificari si rapoarte de activitate
- portal client pentru rezervari, reviews si mesaje
- schema PostgreSQL completa in folderul `database/`
- backend Node.js modular conectat la PostgreSQL prin `pg`

## Rulare

1. Instalezi dependinta:

```bash
npm install
```

2. Creezi fisierul `.env` pornind de la `.env.example` si completezi parola PostgreSQL.

3. Reimporti schema si datele demo, fiindca parolele din `utilizatori` sunt acum criptate:

```bash
psql -U postgres -d rentflow -f /Users/eduardpopescu/Desktop/proiectINCHIRIERI/database/schema.sql
psql -U postgres -d rentflow -f /Users/eduardpopescu/Desktop/proiectINCHIRIERI/database/seeds.sql
```

Nota: fisierul `seeds.sql` este compatibil cu trigger-ele bazei de date. Vehiculul de demo porneste ca `Disponibil`, iar statusul devine `Inchiriat` automat dupa inserarea inchirierii.

4. Pornesti aplicatia:

```bash
npm start
```

5. Deschizi in browser:

```text
http://127.0.0.1:3000
```

## Conturi initiale de test

- `admin / admin123`
- `angajat / angajat123`
- `manager / manager123`

Conturile de `Client` se pot crea din interfata de register si sunt stocate in baza de date.

## Structura

- `server.js` - punct de intrare
- `src/` - backend modular (`config`, `db`, `security`, `queries`, `server`)
- `public/index.html` - interfata aplicatiei
- `public/styles.css` - design responsive
- `public/app.js` - frontend conectat la API-ul real
- `database/schema.sql` - baza de date PostgreSQL
- `database/seeds.sql` - date demo pentru testare
- `database/README.md` - instructiuni de import
- `database/backup.sh` - script pentru backup SQL
- `docs/` - documente de proiect: cerinte, diagrame, prezentare si materiale de testare
- `.env.example` - configurare conexiune DB
- `.vscode/settings.json` - ascunde `node_modules` si backup-urile din VS Code
- `.gitignore` - exclude fisiere generate local

## Organizare repository

- `main` - versiunea stabila a proiectului
- `develop` - branch-ul de integrare pentru dezvoltare
- `feature/*` - branch-uri folosite pentru functionalitati si actualizari punctuale de documentatie

Pentru predare, folderul `docs/` centralizeaza materialele cerute: cerinte, diagrame, testare si prezentare.

## Observatii

- Parolele utilizatorilor sunt stocate criptat in baza de date folosind `pbkdf2`.
- Accesul este limitat pe roluri in backend.
- Validarile critice pentru inchirieri exista atat in backend, cat si in baza de date prin trigger-e.
- Pentru backup poti rula:

```bash
sh database/backup.sh
```
