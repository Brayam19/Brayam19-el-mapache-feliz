# EL MAPACHE FELIZ 🦝

Plataforma de rifas on-chain en USDT: los usuarios compran números (000–999), el pozo vive en un contrato
inmutable y al liquidar el sorteo el 90% se transfiere automáticamente al ganador y el 10% a la billetera
administradora. El número ganador corresponde a los **últimos 3 dígitos del Primer Premio** de la lotería
oficial configurada.

## Estructura

```
contracts/   Hardhat + Solidity 0.8.24 (USDTRaffle.sol, tests, script de despliegue)
web/         Next.js 14 App Router + Tailwind + RainbowKit/Wagmi v2 + Supabase Realtime
supabase/    Migración SQL del esquema (raffles, tickets) + seed de ejemplo
```

## Puesta en marcha

```bash
cp .env.example web/.env.local     # rellena Supabase / WalletConnect / direcciones
cp .env.example contracts/.env     # rellena RPC + clave de despliegue

# Contratos
cd contracts && npm install && npm test

# Frontend
cd ../web && npm install && npm run dev   # http://localhost:3000
```

Sin variables de Supabase el frontend arranca igualmente en **modo demo** con datos de ejemplo, útil para
revisar la UI antes de aprovisionar la base de datos.

### Base de datos

Ejecuta `supabase/migrations/0001_init.sql` (SQL Editor de Supabase o `supabase db push`) y opcionalmente
`supabase/seed.sql`. La migración habilita RLS con lectura pública, escritura solo con service role, y añade
`tickets`/`raffles` a la publicación `supabase_realtime`, que es lo que mantiene la cuadrícula sincronizada
entre visitantes.

### Despliegue del contrato

```bash
cd contracts
npm run deploy:bscTestnet     # o :bsc, :polygonAmoy, :polygon, :local
```

En redes locales el script despliega también un `MockUSDT` (6 decimales) si no defines `USDT_ADDRESS`.
Con `INITIAL_RAFFLE=true` crea además la rifa #1 de 1000 boletos.

## Contrato `USDTRaffle`

| Función | Acceso | Descripción |
| --- | --- | --- |
| `createRaffle(ticketPrice, totalTickets)` | owner | Crea la rifa en estado `Active` |
| `buyTickets(raffleId, ticketNumbers[])` | público | Cobra `ticketPrice * n` en USDT y asigna cada número |
| `closeRaffle(raffleId)` | owner | Detiene la venta |
| `settleWinner(raffleId, winningNumber)` | owner/oráculo | Paga 90% al dueño del número y 10% a `adminFeeAddress`, emite `RaffleWinnerDeclared` |
| `setAdminFeeAddress(address)` | owner | Rota la billetera de comisiones |

Un número solo puede venderse una vez; el pago usa `SafeERC20` (compatible con USDT en BNB Chain, que no
devuelve `bool`) y `ReentrancyGuard`.

## Flujo de compra en el frontend

1. Conectar billetera (MetaMask / Trust / WalletConnect) con selector de red y balance.
2. Elegir números en la cuadrícula o usar selección aleatoria (+1, +5, +10).
3. `approve` de USDT (si hace falta) → `buyTickets` → espera de confirmación.
4. `POST /api/tickets` registra la compra con el service role y Realtime actualiza la cuadrícula de todos.
