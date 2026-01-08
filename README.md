# Backend setup (MongoDB)

- Copy `.env.example` to `.env` and set `MONGODB_URI` if needed.
- Install deps: `npm install`
- Run dev server: `npm run dev`
- Seed demo data: `npm run seed` (optional)

Notes:
- The server will attempt to connect to the database before starting. If it cannot connect, it exits with code 1.
- Models are in `src/models` and services in `src/services`.
