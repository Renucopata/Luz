# Lo quiero

Luz's wish list, gift coupons and shared plans. Built for phones, in Spanish.

## How each person gets in

| Who | Where | What it asks for |
| --- | --- | --- |
| Luz, by QR | Scan the code | Nothing: goes straight to the gift |
| Luz, by link | `/r/...` or the home page | PIN and keyword |
| You | `/regalar` | Your own PIN (`ADMIN_PIN`) |

Each phone stays signed in for up to a year. Luz never receives the contents of an unopened gift, not even
behind the scenes. "Probar la animación" lets you preview a gift without opening it for her.

## Deploy to Vercel

1. Push this folder to a **private** GitHub repo (Luz's PIN and keyword are in `lib/sesion.ts`).
2. In Vercel: **Add New > Project** and import the repo.
3. In the project: **Storage > Create Database > Neon** and connect it to the project. This adds `DATABASE_URL`.
4. In **Settings > Environment Variables** add `ADMIN_PIN` with the PIN you want for yourself.
5. **Redeploy** so it picks up both variables. The tables are created on the first visit.

Then open `https://your-domain/regalar` on your phone and add it to the home screen.

Optional: `LUZ_PIN` and `LUZ_PALABRA` replace her PIN and keyword without touching the code.
Changing `ADMIN_PIN` or the database signs everyone out.

## Run it locally

```
npm install
npm run dev
```

No database needed: without `DATABASE_URL` it uses an embedded one in `.data/`. Your local PIN is in `.env.local`
(copy `.env.example` if that file is missing). `npm test` runs the tests.

## Where things are

- `lib/papeles.ts`: the wrapping papers and colors
- `lib/categorias.ts`: the gift types
- `lib/escena.ts`: the 3D gift opening
- `lib/almacen.ts`: the database
