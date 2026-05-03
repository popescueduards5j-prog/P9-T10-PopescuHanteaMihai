# Baza de date PostgreSQL

Schema este construita dupa modelul relational din proiect:
- `utilizatori`
- `marci`
- `tipuri_vehicule`
- `clase_vehicule`
- `clienti`
- `vehicule`
- `clienti_nedoriti`
- `inchirieri`
- `istoric_modificari`

## Ce include

- chei primare si chei externe
- constrangeri `CHECK`
- indecsi pentru cautare si filtrare
- trigger pentru blocarea clientilor nedoriti
- trigger pentru verificarea disponibilitatii vehiculului
- trigger pentru actualizarea automata a statusului vehiculului dupa inchiriere
- coloana `detalii` in istoricul modificarilor
- parole stocate criptat in `utilizatori`

## Import rapid

1. Creezi baza de date:

```sql
CREATE DATABASE rentflow;
```

2. Rulezi schema:

```bash
psql -U postgres -d rentflow -f database/schema.sql
```

3. Incarci datele demo:

```bash
psql -U postgres -d rentflow -f database/seeds.sql
```

## Backup

Poti genera un backup SQL rapid cu:

```bash
sh database/backup.sh
```

Scriptul foloseste datele din `.env`, daca fisierul exista.

## Observatie

Aplicatia web foloseste acum backend real si PostgreSQL. Daca ai rulat o versiune mai veche a schemei, ruleaza din nou `schema.sql` si `seeds.sql`.
