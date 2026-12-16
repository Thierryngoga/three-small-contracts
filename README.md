# three-small-contracts

ITLBT801 - Assignment 2.3: Three small contracts  
Student: Thierry Ngoga | BTI-20260389

## Run locally
Use Node.js 22 LTS and npm. From this directory:
```bash
npm ci
npx hardhat compile
npx hardhat test
```

The config uses the locally installed Solidity compiler (0.8.20).
The tests use Hardhat's in-process Ethereum network with disposable accounts and simulated ETH.
They assert receipts, event arguments, contract state, and mined failed transactions with status 0.

## Contracts
- SavingsGroup: owner adds members, members deposit ETH, balances are accumulated, and events are emitted.
- ProduceLog: owner approves collectors; approved collectors record a farmer address, whole kg, grade and block timestamp in an array.
- TicketSale: fixed price 0.01 ETH and maximum 3 tickets; exact payment required; custom errors for wrong amount and sold out.

These are teaching examples, not production contracts. SavingsGroup and TicketSale retain payments by design; no withdrawal functionality was requested. Do not deploy with real funds.

## Submission
Upload this project's contents (including .gitignore) to a new GitHub repository and submit the actual URL plus the PDF evidence report. Do not upload node_modules, artifacts, cache, or secrets.
