# HumanEarn - Technical Architecture

Detailed technical architecture and design decisions for the HumanEarn platform.

## System Overview

HumanEarn is a three-tier application:
1. **Frontend**: Next.js Mini App with MiniKit SDK
2. **Backend**: Node.js API for validation and orchestration
3. **Smart Contract**: Solidity contract on World Chain for payments and state

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    World App Ecosystem                           │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │              Frontend (Next.js + MiniKit)                   │ │
│  │                                                             │ │
│  │  Components:                                                │ │
│  │  • TaskFeed: Browse active tasks                            │ │
│  │  • TaskCard: Individual task display + actions              │ │
│  │  • UserProfile: Earnings, stats, streak                     │ │
│  │                                                             │ │
│  │  MiniKit Commands Used:                                     │ │
│  │  • getProfile() - User authentication                       │ │
│  │  • getAddress() - Wallet address                            │ │
│  │  • verify() - World ID proof generation                     │ │
│  │  • signMessage() - Optional message signing                 │ │
│  └───────────────────┬─────────────────────────────────────────┘ │
│                      │                                            │
└──────────────────────┼────────────────────────────────────────────┘
                       │
                       │ HTTPS/REST API
                       │
        ┌──────────────▼─────────────────┐
        │    Backend API (Node.js)        │
        │                                 │
        │  Routes:                        │
        │  • /api/tasks                   │
        │    - GET /active                │
        │    - GET /:id                   │
        │    - POST /:id/submit           │
        │    - GET /:id/responses         │
        │                                 │
        │  • /api/users                   │
        │    - GET /:address/stats        │
        │    - GET /:address/history      │
        │                                 │
        │  Services:                      │
        │  • worldid.js - Verify proofs   │
        │  • blockchain.js - Web3 calls   │
        │                                 │
        │  Database (PostgreSQL/SQLite):  │
        │  • responses table              │
        │  • tasks cache (optional)       │
        └─────────┬───────────────────────┘
                  │
                  │ JSON-RPC (ethers.js)
                  │
     ┌────────────▼──────────────────────────────────┐
     │         World Chain (Optimism L2)             │
     │                                               │
     │  ┌─────────────────────────────────────────┐  │
     │  │     HumanEarn Smart Contract            │  │
     │  │                                         │  │
     │  │  State:                                 │  │
     │  │  • tasks mapping                        │  │
     │  │  • hasResponded mapping                 │  │
     │  │  • worldIdUsedForTask mapping           │  │
     │  │  • userEarnings mapping                 │  │
     │  │                                         │  │
     │  │  Functions:                             │  │
     │  │  • createTask()                         │  │
     │  │  • completeTask() [onlyOwner]           │  │
     │  │  • cancelTask()                         │  │
     │  │  • fundTask()                           │  │
     │  │                                         │  │
     │  │  Events:                                │  │
     │  │  • TaskCreated                          │  │
     │  │  • TaskCompleted                        │  │
     │  │  • PaymentProcessed                     │  │
     │  └─────────────────────────────────────────┘  │
     │                                               │
     │  Token Contracts:                             │
     │  • USDC (payment token)                       │
     │  • WORC (optional)                            │
     └───────────────────────────────────────────────┘
```

## Component Details

### Frontend (Mini App)

**Technology**: Next.js 14, React, TypeScript, Tailwind CSS, MiniKit SDK

**Key Files**:
- `app/page.tsx` - Main entry point, MiniKit initialization
- `components/TaskFeed.tsx` - Displays active tasks
- `components/TaskCard.tsx` - Individual task interaction
- `components/UserProfile.tsx` - User stats and earnings

**User Flow**:
1. User opens app → MiniKit auto-authenticates via World ID
2. User sees task feed → Fetches from backend API
3. User clicks task → Opens modal with questions
4. User submits answers → Triggers World ID verification
5. Proof sent to backend → Backend validates and pays
6. User receives confirmation → Balance updates in real-time

### Backend (API)

**Technology**: Node.js, Express, Sequelize, ethers.js

**Responsibilities**:
1. **Task Data Aggregation**: Read tasks from blockchain, cache for performance
2. **World ID Verification**: Validate proofs via World ID API
3. **Spam Prevention**: Check duplicate responses (address + World ID)
4. **Blockchain Orchestration**: Call `completeTask()` on contract
5. **Analytics**: Store responses for task creators to view

**Security Measures**:
- Rate limiting (100 requests per 15 minutes)
- Input validation on all endpoints
- Environment-based secrets (never hardcoded)
- World ID proof verification before payments
- Owner-only contract calls from admin wallet

**Database Schema**:

```sql
-- Responses table
CREATE TABLE responses (
  id SERIAL PRIMARY KEY,
  task_id VARCHAR(255) NOT NULL,
  user_address VARCHAR(42) NOT NULL,
  world_id_hash VARCHAR(255) UNIQUE NOT NULL,
  answers TEXT NOT NULL, -- JSON string
  timestamp TIMESTAMP DEFAULT NOW(),
  INDEX idx_task_id (task_id),
  INDEX idx_user_address (user_address)
);

-- Tasks cache (optional, for performance)
CREATE TABLE tasks (
  id VARCHAR(255) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  creator VARCHAR(42) NOT NULL,
  payout_per_response DECIMAL(20,8),
  max_responses INTEGER,
  current_responses INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP,
  expires_at TIMESTAMP
);
```

### Smart Contract

**Technology**: Solidity 0.8.20, OpenZeppelin contracts, Hardhat

**Design Patterns**:
1. **Escrow Pattern**: Funds locked in contract until task completion
2. **Access Control**: Only owner (backend) can call `completeTask()`
3. **Reentrancy Protection**: `nonReentrant` modifier on all state-changing functions
4. **SafeERC20**: Prevents token transfer failures

**Gas Optimization**:
- Pack struct variables efficiently
- Use mappings over arrays where possible
- Minimize storage writes
- Emit events instead of storing non-critical data

**Security Features**:
- World ID nullifier hash prevents double-spending
- Address-based duplicate check (backup)
- Task expiration prevents indefinite escrow
- Creator can cancel and reclaim funds

## Data Flow

### Task Creation Flow

```
Company → Frontend
  ↓
Approve USDC spending
  ↓
Call createTask() on contract
  ↓
Contract: Transfer USDC to escrow
  ↓
Contract: Emit TaskCreated event
  ↓
Backend: Index new task (optional)
  ↓
Task appears in feed
```

### Task Completion Flow

```
User → Click task
  ↓
Answer questions in modal
  ↓
Click Submit
  ↓
MiniKit.verify() → Generate World ID proof
  ↓
Frontend → POST /api/tasks/:id/submit
  {
    address: "0x...",
    answers: ["...", "..."],
    worldIdProof: { ... }
  }
  ↓
Backend: Verify World ID proof with Worldcoin API
  ↓
Backend: Check hasResponded[taskId][address]
  ↓
Backend: Check worldIdUsedForTask[taskId][hash]
  ↓
Backend: Store response in database
  ↓
Backend: Call contract.completeTask(taskId, address, worldIdHash)
  ↓
Contract: Validate constraints
  ↓
Contract: Calculate platform fee
  ↓
Contract: Transfer payout to user
  ↓
Contract: Emit TaskCompleted event
  ↓
Backend: Return success + transaction hash
  ↓
Frontend: Show success message
  ↓
User sees updated balance
```

## Integration Points

### MiniKit SDK

```typescript
// Initialize (automatic in World App)
if (MiniKit.isInstalled()) {
  // App is running in World App
}

// Get user profile
const profile = await MiniKit.commands.getProfile();
// Returns: { name, username, ... }

// Get wallet address
const address = await MiniKit.commands.getAddress();
// Returns: "0x..."

// Verify World ID
const result = await MiniKit.commands.verify({
  action: 'complete_task',
  signal: taskId.toString(),
});
// Returns: { status, proof: { merkle_root, nullifier_hash, ... } }
```

### World ID Verification API

```javascript
POST https://developer.worldcoin.org/api/v1/verify/{app_id}
{
  "merkle_root": "0x...",
  "nullifier_hash": "0x...",
  "proof": "0x...",
  "verification_level": "orb",
  "action": "complete_task",
  "signal": "123"
}

Response:
{
  "success": true,
  "nullifier_hash": "0x..."
}
```

### World Chain RPC

```javascript
// Using ethers.js
const provider = new ethers.JsonRpcProvider(
  'https://worldchain-mainnet.g.alchemy.com/v2/API_KEY'
);

const contract = new ethers.Contract(
  CONTRACT_ADDRESS,
  ABI,
  wallet
);

// Read operations (free)
const task = await contract.getTask(taskId);

// Write operations (gas cost)
const tx = await contract.completeTask(taskId, address, worldIdHash);
await tx.wait();
```

## Scalability Considerations

### Current Design (MVP)
- **Users**: Supports up to 10,000 concurrent users
- **Tasks**: Unlimited (on-chain storage)
- **Responses**: PostgreSQL can handle millions
- **API**: Single server, horizontally scalable

### Future Optimizations

1. **Caching Layer**:
   - Redis for active tasks
   - Reduce blockchain RPC calls

2. **Event Indexing**:
   - Use The Graph or custom indexer
   - Fast queries without RPC

3. **Database Sharding**:
   - Shard by task ID or user address
   - Distribute load across instances

4. **CDN for Media**:
   - IPFS for decentralized storage
   - Cloudflare CDN for fast delivery

5. **Async Processing**:
   - Queue-based task completion
   - RabbitMQ or Bull for job queue

## Security Architecture

### Threat Model

**Threat**: Sybil attacks (one person, multiple responses)
**Mitigation**: World ID ensures unique human per task

**Threat**: Replay attacks (reuse World ID proof)
**Mitigation**: `nullifier_hash` is unique per action + signal

**Threat**: Double submission
**Mitigation**: Check `hasResponded` mapping + `worldIdUsedForTask`

**Threat**: Backend compromise
**Mitigation**: Admin key in secure environment (HSM for production)

**Threat**: Smart contract exploit
**Mitigation**: OpenZeppelin libraries, audits, reentrancy guards

### Best Practices Implemented

✅ Input validation on all user inputs
✅ Environment variables for secrets
✅ Rate limiting on API endpoints
✅ HTTPS/TLS for all communications
✅ Principle of least privilege (role-based access)
✅ Event logging for audit trail

## Monitoring & Observability

### Metrics to Track

**Frontend**:
- Page load time
- Task submission success rate
- MiniKit command errors

**Backend**:
- API response time (p50, p95, p99)
- World ID verification failures
- Database query performance
- Rate limit hits

**Smart Contract**:
- Gas costs per transaction
- Task completion rate
- Failed transactions
- Platform fees collected

### Logging

```javascript
// Backend logging structure
{
  timestamp: "2024-11-21T12:00:00Z",
  level: "info",
  service: "backend",
  event: "task_submitted",
  taskId: "123",
  userAddress: "0x...",
  worldIdHash: "0x...",
  success: true,
  txHash: "0x..."
}
```

## Deployment Architecture

### Development
- Local Hardhat network
- SQLite in-memory database
- localhost:3000 (frontend) + localhost:3001 (backend)

### Staging
- World Chain Sepolia testnet
- PostgreSQL (Supabase)
- Vercel (frontend) + Railway (backend)

### Production
- World Chain mainnet
- PostgreSQL (managed service)
- Vercel (frontend) + Cloud Run / Railway (backend)
- CloudFlare CDN for static assets

## Future Enhancements

1. **Multi-chain Support**: Deploy on Optimism, Base, Arbitrum
2. **Off-chain Signatures**: Gasless task creation via meta-transactions
3. **Task Templates**: Pre-built question sets for common use cases
4. **Advanced Analytics**: Sentiment analysis, demographic breakdowns
5. **Referral System**: Reward users for bringing in companies
6. **Mobile SDK**: Native iOS/Android integration

## References

- [World App MiniKit Docs](https://docs.worldcoin.org/minikit)
- [World ID Protocol](https://docs.worldcoin.org/world-id)
- [World Chain Network Info](https://worldchain.org)
- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts)
- [Ethers.js Documentation](https://docs.ethers.org)

