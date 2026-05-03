# Mapare Cerinta -> Functionalitate Implementata

Proiect: `RentFlow - Sistem informatic distribuit pentru inchirieri auto`  
Autori: `Popescu Eduard`, `Hantea Lorena`, `Mihai Raluca`  
Data: `02.05.2026`

Acest document arata corespondenta dintre cerintele definite in documentatia proiectului si functionalitatile implementate in aplicatia web.

## Cerinte functionale

| ID | Cerinta | Status | Implementare in aplicatie |
|---|---|---|---|
| SYS-1 | Sistemul trebuie sa permita adaugarea unei masini noi in baza de date | Implementat | Pagina `Vehicule`, formular de adaugare vehicul, salvare in tabela `vehicule` |
| SYS-2 | Sistemul trebuie sa permita modificarea datelor unei masini existente | Implementat | Pagina `Vehicule`, actiune de editare vehicul |
| SYS-3 | Sistemul trebuie sa permita stergerea unei masini din sistem | Implementat | Pagina `Vehicule`, actiune de stergere vehicul |
| SYS-4 | Sistemul trebuie sa stocheze numarul de inmatriculare al fiecarei masini | Implementat | Camp `nr_inmatriculare` in tabela `vehicule`, afisat in lista vehiculelor |
| SYS-5 | Sistemul trebuie sa stocheze numarul de kilometri parcursi | Implementat | Camp `kilometri` in tabela `vehicule`, editabil din modulul `Vehicule` |
| SYS-6 | Sistemul trebuie sa stocheze data fabricatiei vehiculului | Implementat | Camp `data_fabricatiei` in tabela `vehicule` |
| SYS-7 | Sistemul trebuie sa stocheze marca vehiculului | Implementat | Relatie cu tabela `marci`, selectie in formularul de vehicul |
| SYS-8 | Sistemul trebuie sa stocheze tipul vehiculului | Implementat | Relatie cu tabela `tipuri_vehicule`, selectie in formularul de vehicul |
| SYS-9 | Sistemul trebuie sa stocheze pretul de inchiriere pe ora | Implementat | Camp `pret_pe_ora` in tabela `vehicule`, folosit la calculul costului |
| SYS-10 | Sistemul trebuie sa permita definirea claselor de vehicule | Implementat | Modul `Catalog`, sectiune `Clase vehicule` |
| SYS-11 | Sistemul trebuie sa permita modificarea claselor de vehicule | Implementat | Modul `Catalog`, editare clasa vehicul |
| SYS-12 | Sistemul trebuie sa stocheze numele clasei vehiculului | Implementat | Camp `nume` in tabela `clase_vehicule` |
| SYS-13 | Sistemul trebuie sa stocheze descrierea clasei vehiculului | Implementat | Camp `descriere` in tabela `clase_vehicule` |
| SYS-14 | Fiecare vehicul trebuie sa apartina unei clase | Implementat | Cheie externa `id_clasa` in tabela `vehicule`; selectie obligatorie in formular |
| SYS-15 | Sistemul trebuie sa permita definirea marcilor de masini | Implementat | Modul `Catalog`, sectiune `Marci` |
| SYS-16 | Sistemul trebuie sa permita definirea tipurilor de masini | Implementat | Modul `Catalog`, sectiune `Tipuri vehicule` |
| SYS-17 | Sistemul trebuie sa stocheze numele marcii | Implementat | Camp `nume` in tabela `marci` |
| SYS-18 | Sistemul trebuie sa stocheze detalii despre marca | Implementat | Camp `detalii` in tabela `marci` |
| SYS-19 | Sistemul trebuie sa stocheze numele tipului | Implementat | Camp `nume` in tabela `tipuri_vehicule` |
| SYS-20 | Sistemul trebuie sa stocheze detalii despre tip | Implementat | Camp `detalii` in tabela `tipuri_vehicule` |
| SW-21 | Sistemul trebuie sa permita adaugarea unui client nou | Implementat | Modul `Clienti` pentru roluri interne si `Register` pentru client |
| SW-22 | Sistemul trebuie sa permita modificarea datelor unui client | Implementat | Pagina `Clienti`, actiune de editare |
| SW-23 | Sistemul trebuie sa permita stergerea unui client | Implementat | Pagina `Clienti`, actiune de stergere |
| SW-24 | Sistemul trebuie sa stocheze numele clientului | Implementat | Camp `nume` in tabela `clienti` |
| SW-25 | Sistemul trebuie sa stocheze prenumele clientului | Implementat | Camp `prenume` in tabela `clienti` |
| SW-26 | Sistemul trebuie sa stocheze adresa clientului | Implementat | Camp `adresa` in tabela `clienti` |
| SW-27 | Sistemul trebuie sa stocheze adresa de email | Implementat | Camp `email` in tabela `clienti` |
| SW-28 | Sistemul trebuie sa stocheze numarul de telefon al clientului | Implementat | Camp `telefon` in tabela `clienti` |
| SW-29 | Sistemul trebuie sa permita inregistrarea unei inchirieri | Implementat | Pagina `Inchirieri`, formular de creare rezervare |
| SW-30 | Sistemul trebuie sa stocheze data inceperii inchirierii | Implementat | Camp `data_inceput` in tabela `inchirieri` |
| SW-31 | Sistemul trebuie sa stocheze data finalizarii inchirierii | Implementat | Camp `data_final` in tabela `inchirieri` |
| SW-32 | Sistemul trebuie sa asocieze fiecare inchiriere cu un client | Implementat | Cheie externa `id_client` in tabela `inchirieri` |
| SW-33 | Sistemul trebuie sa asocieze fiecare inchiriere cu o masina | Implementat | Cheie externa `id_vehicul` in tabela `inchirieri` |
| SW-34 | Sistemul trebuie sa calculeze durata inchirierii | Implementat | Calcul automat in fluxul de inchiriere, afisat in formular |
| SW-35 | Sistemul trebuie sa calculeze costul total al inchirierii | Implementat | Cost calculat din durata si pretul pe ora; admin/manager pot ajusta manual |
| SYS-36 | Sistemul trebuie sa pastreze istoricul tuturor inchirierilor | Implementat | Pagina `Istoric` si tabela `inchirieri` |
| SYS-37 | Sistemul trebuie sa permita vizualizarea istoricului pentru fiecare client | Implementat | Istoric filtrabil / listare rezervari pe client |
| SYS-38 | Sistemul trebuie sa permita vizualizarea istoricului pentru fiecare vehicul | Implementat | Istoric filtrabil / listare rezervari pe vehicul |
| SYS-39 | Sistemul trebuie sa mentina statusul fiecarei masini | Implementat | Camp `status` in tabela `vehicule` si sincronizare automata |
| SYS-40 | Statusul unei masini poate fi disponibil sau inchiriat | Implementat | Valorile statusului sunt controlate de logica aplicatiei si baza de date |
| SYS-41 | Sistemul trebuie sa actualizeze automat statusul unei masini dupa inchiriere | Implementat | Trigger SQL pentru sincronizarea statusului dupa operatii pe inchirieri |
| SW-42 | Sistemul trebuie sa permita marcarea unui client ca nedorit | Implementat | Modul `Clienti`, actiune `Marcheaza client nedorit` |
| SW-43 | Sistemul trebuie sa stocheze motivul incidentului | Implementat | Tabela `clienti_nedoriti`, camp `motiv` |
| SW-44 | Sistemul trebuie sa impiedice inchirierea unei masini catre un client nedorit | Implementat | Validare backend + trigger SQL care blocheaza rezervarea |
| SW-45 | Sistemul trebuie sa permita cautarea vehiculelor dupa marca | Implementat | Filtrare in pagina `Vehicule` |
| SW-46 | Sistemul trebuie sa permita cautarea vehiculelor dupa clasa | Implementat | Filtrare in pagina `Vehicule` |
| SW-47 | Sistemul trebuie sa permita filtrarea vehiculelor disponibile | Implementat | Lista vehiculelor include filtre si afisare status disponibil / rezervat |
| SW-48 | Sistemul trebuie sa genereze rapoarte despre inchirieri | Implementat | Pagina `Rapoarte`, raport rezervari |
| SW-49 | Sistemul trebuie sa genereze rapoarte despre vehicule disponibile | Implementat | Pagina `Rapoarte`, raport disponibilitate vehicule |
| SW-50 | Sistemul trebuie sa genereze rapoarte despre clienti | Implementat | Pagina `Rapoarte`, raport clienti; suplimentar exista `Reviews` si `Mesaje` |
| SYS-51 | Sistemul trebuie sa pastreze istoricul tuturor modificarilor efectuate in sistem | Implementat | Tabela `istoric_modificari`, pagina `Istoric` |
| SYS-52 | Sistemul trebuie sa inregistreze utilizatorul care a facut modificarea | Implementat | Camp utilizator in audit / istoric modificari |
| SYS-53 | Sistemul trebuie sa inregistreze data modificarii | Implementat | Timestamp in tabela `istoric_modificari` |

## Cerinte non-functionale

| ID | Cerinta | Status | Implementare in aplicatie |
|---|---|---|---|
| PERF-1 | Sistemul trebuie sa suporte cel putin 100 utilizatori simultan | Partial implementat | Arhitectura web cu backend + PostgreSQL permite acces concurent, dar nu exista test de incarcare documentat |
| PERF-2 | Timpul de raspuns trebuie sa fie sub 2 secunde | Partial implementat | Aplicatia raspunde rapid pe setul local de date, dar nu exista benchmark formal documentat |
| SAFE-1 | Sistemul trebuie sa efectueze backup automat al bazei de date | Partial implementat | Exista script de backup in folderul `database`, dar automatizarea periodica nu este demonstrata |
| SAFE-2 | Sistemul trebuie sa previna pierderea datelor | Partial implementat | Persistenta in PostgreSQL, constrangeri si chei externe; backup automat complet nedemonstrat |
| SEC-1 | Sistemul trebuie sa utilizeze autentificare bazata pe utilizator si parola | Implementat | Autentificare cu utilizatori stocati in tabela `utilizatori` |
| SEC-2 | Parolele trebuie stocate criptat | Implementat | Parolele sunt salvate hash-uit, nu in clar |
| SEC-3 | Accesul utilizatorilor trebuie limitat pe baza rolurilor | Implementat | Roluri `Administrator`, `Manager`, `Angajat`, `Client` cu interfete si permisiuni diferite |
| OTH-1 | Sistemul trebuie sa utilizeze o baza de date relationala | Implementat | Aplicatia foloseste PostgreSQL si model relational conform diagramei ER |
| OTH-2 | Sistemul trebuie sa permita accesul simultan al mai multor utilizatori | Implementat | Sesiuni separate pe tab prin `sessionStorage`; backend multi-user |

## Reguli de business

| ID | Regula | Status | Implementare in aplicatie |
|---|---|---|---|
| BR-1 | O masina nu poate fi inchiriata simultan de doi clienti | Implementat | Verificare de suprapunere intervale in backend si in baza de date |
| BR-2 | Un client aflat pe lista neagra nu poate face inchirieri | Implementat | Blocare la salvarea inchirierii pentru clienti nedoriti |
| BR-3 | Pretul final al inchirierii se calculeaza in functie de durata inchirierii | Implementat | Calcul automat al costului pe baza duratei si pretului pe ora |

## Observatie finala

Din punct de vedere functional, cerintele principale ale proiectului sunt implementate.  
Cerinte marcate `Partial implementat` sunt cele pentru care exista suport tehnic de baza, dar nu exista in proiect o demonstrare completa prin teste de performanta sau automatizare operationala.
