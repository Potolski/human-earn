const { DataTypes } = require('sequelize');
const { sequelize } = require('./index');

// Response model - stores task responses
const Response = sequelize.define('Response', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  taskId: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'task_id',
  },
  userAddress: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'user_address',
  },
  worldIdHash: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    field: 'world_id_hash',
  },
  answers: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: 'JSON string of answers',
  },
  timestamp: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'responses',
  timestamps: false,
  indexes: [
    {
      fields: ['task_id'],
    },
    {
      fields: ['user_address'],
    },
    {
      fields: ['world_id_hash'],
    },
  ],
});

// Task model - caches task data from blockchain
const Task = sequelize.define('Task', {
  id: {
    type: DataTypes.STRING,
    primaryKey: true,
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  creator: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  payoutPerResponse: {
    type: DataTypes.DECIMAL(20, 8),
    allowNull: false,
    field: 'payout_per_response',
  },
  maxResponses: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'max_responses',
  },
  currentResponses: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    field: 'current_responses',
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    field: 'is_active',
  },
  createdAt: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'created_at',
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'expires_at',
  },
}, {
  tableName: 'tasks',
  timestamps: false,
});

module.exports = {
  Response,
  Task,
};

