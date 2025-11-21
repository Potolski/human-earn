# HumanEarn 🌍

**One-liner:** Real human insights marketplace where companies pay verified World ID users for authentic opinions on products, designs, and content.

## Description

HumanEarn is a micro-task opinion marketplace built on World Chain that connects companies needing genuine human feedback with World App's 23 million verified users. Unlike traditional survey platforms plagued by bots and duplicate responses, HumanEarn leverages World ID to ensure one-human-per-response, making it ideal for A/B testing, cultural sensitivity checks, consumer perception research, and subjective judgments that AI cannot replicate. Companies deposit USDC/WORC into task pools, users complete micro-surveys (2-4 questions) and receive instant on-chain payments with zero gas fees, creating a frictionless marketplace for authentic human insights.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         World App (MiniKit)                      │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Frontend (React + MiniKit SDK)                          │   │
│  │  - Task Feed                                             │   │
│  │  - Task Submission Interface                             │   │
│  │  - User Profile & Earnings                               │   │
│  └────────────────┬──────────────────────────────────┬──────┘   │
└───────────────────┼──────────────────────────────────┼──────────┘
                    │                                  │
            ┌───────▼────────┐              ┌─────────▼────────┐
            │  Backend API   │              │  World ID SDK    │
            │  (Node.js)     │              │  Verification    │
            │                │              └──────────────────┘
            │  - Validation  │
            │  - Task Logic  │
            │  - Anti-spam   │
            └───────┬────────┘
                    │
        ┌───────────▼───────────────────┐
        │     World Chain (L2)          │
        │                               │
        │  ┌─────────────────────────┐  │
        │  │  HumanEarn Contract     │  │
        │  │  (Solidity)             │  │
        │  │                         │  │
        │  │  - Task Pool Management │  │
        │  │  - Payment Distribution │  │
        │  │  - Completion Tracking  │  │
        │  └─────────────────────────┘  │
        │                               │
        │  USDC/WORC Token Contracts    │
        └───────────────────────────────┘

Data Flow:
1. Company creates task → Deposits funds to contract
2. User views task → Authenticates via World ID
3. User submits answer → Backend validates + checks World ID
4. Backend triggers payment → Contract transfers tokens to user
5. User receives instant payout in World App wallet
```

## Key Features

### For Companies
- **Create Research Tasks**: Upload images, designs, or text for user feedback
- **Flexible Questioning**: Define 1-3 micro-questions per task
- **Fair Pricing**: Set custom payout per response (e.g., $0.25-$2.00)
- **Guaranteed Quality**: World ID ensures unique human responses
- **Real-time Results**: Dashboard with aggregated insights

### For Workers (World App Users)
- **Instant Earnings**: Immediate payouts to your World App wallet
- **Zero Gas Fees**: All transactions on World Chain
- **Simple Tasks**: Answer 1-3 questions, earn money in seconds
- **Flexible Work**: Complete tasks anytime, from anywhere
- **Verified Rewards**: Your humanity is your competitive advantage

### Technical Features
- **Sybil-Resistant**: World ID verification ensures 1 human = 1 response
- **On-Chain Payments**: Smart contract handles escrow and distribution
- **MiniKit Integration**: Seamless UX within World App
- **Spam Prevention**: Backend validation + blockchain tracking

## Tech Stack

- **Frontend**: React + TypeScript + MiniKit SDK
- **Backend**: Node.js + Express + World ID SDK
- **Smart Contracts**: Solidity (Hardhat)
- **Blockchain**: World Chain (Optimism Superchain)
- **Tokens**: USDC, WORC

## MiniKit SDK Commands Used

```javascript
// Authentication & Profile
minikit.commands.getProfile()
minikit.commands.getAddress()

// Payments
minikit.commands.requestPayment()
minikit.commands.transfer()

// Verification
minikit.commands.verify()
minikit.commands.signMessage()

// On-chain interaction
minikit.commands.readContract()
minikit.commands.writeContract()
```

## Quick Start

### Prerequisites
- Node.js 18+
- World App (for testing)
- World Chain testnet tokens

### Installation

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Add your World App API keys, contract addresses, etc.

# Deploy smart contracts
cd contracts
npm run deploy:worldchain

# Start backend
cd ../backend
npm run dev

# Start frontend
cd ../frontend
npm run dev
```

### Environment Variables

```env
# World Chain
WORLD_CHAIN_RPC_URL=https://worldchain-mainnet.g.alchemy.com/v2/YOUR_KEY
CONTRACT_ADDRESS=0x...

# World ID
WORLD_ID_APP_ID=app_...
WORLD_ID_ACTION=complete_task

# Backend
DATABASE_URL=postgresql://...
JWT_SECRET=...
```

## Smart Contract Addresses

- **HumanEarn (World Chain Mainnet)**: `TBD`
- **HumanEarn (World Chain Sepolia)**: `TBD`

## Use Cases

### 1. **Perception & Taste**
- Which thumbnail looks more premium?
- Which ad makes you more curious?
- Which logo feels more trustworthy?

### 2. **Cultural & Contextual**
- Does this slogan make sense in your country?
- Is the tone of this ad respectful or offensive?

### 3. **Emotional Judgment**
- Which image feels more "friendly"?
- Which caption feels more authentic?

### 4. **Behavioral Intent**
- Would you click this? Why or why not?
- Would you buy this product?

### 5. **Consumer Research**
- What's the first thing you notice?
- Does this product seem expensive or cheap?

## Why HumanEarn?

AI can generate text, images, and even code—but it cannot replicate genuine human experience, cultural context, or emotional responses. Companies need real human feedback for:

- **Regulatory Compliance**: EU AI Act requires human oversight
- **Diverse Perspectives**: Authentic feedback across demographics
- **Subjective Judgments**: Taste, emotion, cultural sensitivity
- **Consumer Truth**: Real purchasing intent and behavior

HumanEarn makes it easy, fast, and affordable to get authentic human insights at scale.

## Hackathon Compliance

✅ Built with MiniKit SDK  
✅ Deployed on World Chain  
✅ Uses World ID for verification  
✅ Not gambling or chance-based  
✅ Proof validation in backend + smart contract  
✅ Real-world utility with post-hackathon viability  

## Demo

[Link to demo video]  
[Link to live app]

## Team

Built with ❤️ at ETH Global

## License

MIT

