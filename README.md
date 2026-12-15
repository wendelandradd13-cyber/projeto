# ScoobyShop

O projeto está separado em duas partes:

- `frontend/`: aplicação Angular
- `backend/`: API ASP.NET Core e banco SQLite

## Desenvolvimento

Inicie a API:

```powershell
dotnet run --project backend/ScoobyShop.Api -p:UseAppHost=false
```

Em outro terminal, inicie o frontend:

```powershell
cd frontend
npm.cmd install
npm.cmd start
```

Abra `http://localhost:4200/`. O proxy do Angular encaminha `/api` e `/hubs` para a API em `http://localhost:5080`.

## Build

```powershell
./scripts/publish.ps1
```

O pacote final será criado em `dist/production`.
