'use client';

import { useEffect, useState } from 'react';
import useSWR from 'swr';
import MiniKit from '@worldcoin/minikit-js';
import { API_BASE_URL } from '@/config';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

interface UserProfileProps {
  user: any;
}

export default function UserProfile({ user }: UserProfileProps) {
  const [address, setAddress] = useState<string>('');

  useEffect(() => {
    const getAddress = async () => {
      try {
        const addr = await MiniKit.commands.getAddress();
        setAddress(addr);
      } catch (error) {
        console.error('Failed to get address:', error);
      }
    };

    getAddress();
  }, []);

  const { data: stats } = useSWR(
    address ? `${API_BASE_URL}/api/users/${address}/stats` : null,
    fetcher,
    {
      refreshInterval: 10000,
    }
  );

  return (
    <div className="bg-gradient-to-r from-blue-900 to-purple-900 rounded-lg p-6 mb-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold mb-1">
            Welcome, {user.name || 'Human'} 👋
          </h2>
          <p className="text-gray-300 text-sm">
            {address ? `${address.slice(0, 6)}...${address.slice(-4)}` : 'Loading...'}
          </p>
        </div>

        <div className="text-right">
          <p className="text-3xl font-bold text-green-400">
            ${stats?.totalEarnings || '0.00'}
          </p>
          <p className="text-gray-300 text-sm">Total Earned</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mt-6">
        <div className="bg-black bg-opacity-30 rounded-lg p-4 text-center">
          <p className="text-2xl font-bold">{stats?.completedTasks || 0}</p>
          <p className="text-gray-300 text-sm">Tasks Completed</p>
        </div>
        <div className="bg-black bg-opacity-30 rounded-lg p-4 text-center">
          <p className="text-2xl font-bold">{stats?.streak || 0}</p>
          <p className="text-gray-300 text-sm">Day Streak 🔥</p>
        </div>
        <div className="bg-black bg-opacity-30 rounded-lg p-4 text-center">
          <p className="text-2xl font-bold">{stats?.rank || '-'}</p>
          <p className="text-gray-300 text-sm">Leaderboard</p>
        </div>
      </div>
    </div>
  );
}

