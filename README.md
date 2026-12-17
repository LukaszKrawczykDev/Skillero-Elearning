# Skillero

Platforma e-learningowa zrealizowana w ramach pracy inżynierskiej. Uczestnik może przeglądać kursy, składać zamówienia i śledzić postępy w nauce. Instruktor zarządza swoimi kursami, a administrator obsługuje m.in. zgłoszenia instruktorów i recenzje.

Frontend wykorzystuje React i Vite. Backend działa w Node.js z Express, Prisma i PostgreSQL.

## Uruchomienie lokalne

W katalogu `backend` utwórz plik `.env`. Ustaw `DATABASE_URL` i `DIRECT_URL` na adres własnej bazy PostgreSQL oraz `JWT_SECRET` na losowy sekret. Następnie wykonaj w tym samym katalogu:

```sh
npm ci
npx prisma generate
npx prisma migrate deploy
npm run dev
```

W drugim terminalu przejdź do katalogu `frontend` i wykonaj:

```sh
npm ci
npm run dev
```

Otwórz adres podany przez Vite. Backend domyślnie nasłuchuje na porcie 4000.

## Testy backendu

Przed wykonaniem `npm test -- --runInBand` skonfiguruj osobną bazę testową i zastosuj migracje. Testy usuwają rekordy z bazy wskazanej w konfiguracji.
