# HumanEarn - Setup Guide

Complete guide to getting HumanEarn running for the ETH Global hackathon.

## Prerequisites

- Node.js 18+ installed
- World App downloaded on your phone
- Alchemy account (for World Chain RPC)
- Some test USDC/ETH on World Chain Sepolia (for testing)

## Quick Start (5 minutes)

### Step 1: Clone and Install Dependencies

```bash
# Navigate to project root
cd human-earn

# Install contract dependencies
cd contracts
npm install

# Install backend dependencies
cd ../backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### Step 2: Configure Environment Variables

#### Contracts (.env in contracts/)
```bash
cd contracts
cp ../env-files/contracts.env .env
```

Edit `.env`:
```env
PRIVATE_KEY=your_wallet_private_key
WORLD_CHAIN_RPC_URL=https://worldchain-sepolia.g.alchemy.com/v2/YOUR_KEY
FEE_COLLECTOR_ADDRESS=your_wallet_address
```

#### Backend (.env in backend/)
```bash
cd ../backend
cp ../env-files/backend.env .env
```

Edit `.env`:
```env
WORLD_CHAIN_RPC_URL=https://worldchain-sepolia.g.alchemy.com/v2/YOUR_KEY
CONTRACT_ADDRESS=will_add_after_deployment
ADMIN_PRIVATE_KEY=your_wallet_private_key
WORLD_ID_APP_ID=your_worldcoin_app_id
```

#### Frontend (.env.local in frontend/)
```bash
cd ../frontend
cp ../env-files/frontend.env .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_CONTRACT_ADDRESS=will_add_after_deployment
NEXT_PUBLIC_WORLD_CHAIN_RPC=https://worldchain-sepolia.g.alchemy.com/v2/YOUR_KEY
```

### Step 3: Deploy Smart Contract

```bash
cd contracts
npm run deploy:sepolia
```

**Copy the deployed contract address** and update:
- `backend/.env` → `CONTRACT_ADDRESS`
- `frontend/.env.local` → `NEXT_PUBLIC_CONTRACT_ADDRESS`

### Step 4: Start Backend

```bash
cd backend
npm run dev
```

Backend should be running on http://localhost:3001

### Step 5: Start Frontend

```bash
cd frontend
npm run dev
```

Frontend should be running on http://localhost:3000

### Step 6: Test in World App

1. Open World App on your phone
2. Navigate to Mini Apps
3. Add local development URL (if supported) or deploy to production
4. Test the flow!

## Detailed Configuration

### Getting World ID App ID

1. Go to https://developer.worldcoin.org/
2. Create a new app
3. Set action: `complete_task`
4. Copy your App ID
5. Add to `backend/.env`

### Getting Alchemy API Key

1. Go to https://www.alchemy.com/
2. Create account / Sign in
3. Create new app → Select "World Chain" or "Optimism"
4. Copy API key
5. Add to all .env files

### Getting Test Tokens

For World Chain Sepolia:
1. Get Sepolia ETH from https://sepoliafaucet.com/
2. Bridge to World Chain Sepolia using bridge UI
3. Or ask in World Chain Discord for testnet tokens

### Setting Up Database (Optional)

For development, SQLite (in-memory) is used by default.

For production, use PostgreSQL:
```bash
# Install PostgreSQL locally or use a service like Supabase

# Update backend/.env
DATABASE_URL=postgresql://user:password@localhost:5432/humanearn
```

## Project Structure

```
human-earn/
├── contracts/          # Solidity smart contracts
│   ├── HumanEarn.sol   # Main contract
│   ├── scripts/        # Deployment scripts
│   └── hardhat.config.js
│
├── backend/            # Node.js API server
│   ├── src/
│   │   ├── routes/     # API endpoints
│   │   ├── services/   # Business logic
│   │   ├── db/         # Database models
│   │   └── index.js    # Entry point
│   └── package.json
│
├── frontend/           # Next.js + MiniKit app
│   ├── src/
│   │   ├── app/        # Pages
│   │   ├── components/ # React components
│   │   └── config.ts   # Configuration
│   └── package.json
│
└── README.md           # Main documentation
```

## Running Tests

### Contract Tests
```bash
cd contracts
npm test
```

### Backend Tests
```bash
cd backend
npm test
```

## Deployment to Production

### 1. Deploy Contract to World Chain Mainnet
```bash
cd contracts
npm run deploy:worldchain
```

### 2. Deploy Backend (Example: Railway)
```bash
# Install Railway CLI
npm install -g railway

# Login and deploy
railway login
railway init
railway up
```

### 3. Deploy Frontend (Example: Vercel)
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
cd frontend
vercel
```

### 4. Register as World App Mini App
1. Go to World App Developer Portal
2. Submit your Mini App
3. Provide:
   - Name: HumanEarn
   - Description: "Earn rewards for authentic human insights"
   - URL: Your deployed frontend URL
   - Icon/Screenshots

## Troubleshooting

### "MiniKit not found"
- You're testing outside World App
- Use World App Simulator or deploy to test with actual app

### "World ID verification failed"
- Check your `WORLD_ID_APP_ID` is correct
- Ensure action name matches: `complete_task`
- Verify in World ID Developer Portal

### "Contract not deployed"
- Check your wallet has testnet ETH
- Verify RPC URL is correct
- Try increasing gas limit in hardhat.config.js

### "Database connection failed"
- For SQLite: No action needed (in-memory)
- For PostgreSQL: Check connection string
- Verify database exists and is accessible

### "CORS errors"
- Backend needs to allow frontend origin
- Check `cors()` configuration in backend/src/index.js

## Development Tips

### Hot Reload
- Frontend: Automatic with Next.js
- Backend: Using nodemon (automatic)
- Contracts: Redeploy after changes

### Debugging
```bash
# Backend logs
cd backend
DEBUG=* npm run dev

# Frontend logs
# Check browser console

# Contract logs
cd contracts
npx hardhat console --network worldchain-sepolia
```

### Creating Demo Tasks

Use Hardhat console:
```javascript
const HumanEarn = await ethers.getContractFactory("HumanEarn");
const contract = await HumanEarn.attach("YOUR_CONTRACT_ADDRESS");

// Approve USDC spending
const usdc = await ethers.getContractAt("IERC20", "USDC_ADDRESS");
await usdc.approve(contract.address, ethers.parseUnits("100", 6));

// Create task
await contract.createTask(
  "Which logo do you prefer?",
  "Help us choose between two logo designs",
  ["Which logo feels more trustworthy?", "Why?"],
  ["https://example.com/logo1.png", "https://example.com/logo2.png"],
  "USDC_ADDRESS",
  ethers.parseUnits("0.5", 6), // $0.50 per response
  100, // 100 responses
  30 // 30 days
);
```

## Support

- World App Docs: https://docs.worldcoin.org/minikit
- ETH Global Discord: [link]
- Project GitHub Issues: [your repo]

## Next Steps

1. ✅ Complete setup
2. 📝 Create 3-5 demo tasks
3. 🧪 Test full user flow
4. 🎨 Customize UI/branding
5. 📹 Record demo video
6. 🚀 Deploy to production
7. 🎤 Prepare pitch

Good luck! 🚀

