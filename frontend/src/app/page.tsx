'use client';

import { useEffect, useState } from 'react';
import MiniKit from '@worldcoin/minikit-js';
import TaskFeed from '@/components/TaskFeed';
import UserProfile from '@/components/UserProfile';

export default function Home() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    // Initialize MiniKit
    if (!MiniKit.isInstalled()) {
      console.log('MiniKit not available - running outside World App');
      return;
    }

    const init = async () => {
      try {
        // Get user profile
        const profile = await MiniKit.commands.getProfile();
        setUser(profile);

        setIsInitialized(true);
      } catch (error) {
        console.error('Failed to initialize:', error);
      }
    };

    init();
  }, []);

  if (!MiniKit.isInstalled()) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black text-white flex items-center justify-center p-4">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-4">HumanEarn 🌍</h1>
          <p className="text-gray-400 mb-8">
            Please open this app in World App to continue
          </p>
          <div className="max-w-md mx-auto text-left bg-gray-800 p-6 rounded-lg">
            <h2 className="text-xl font-semibold mb-4">What is HumanEarn?</h2>
            <p className="text-gray-300 mb-4">
              Earn money by sharing your genuine opinions on products, designs, and content.
              Companies pay you directly for your authentic human insights.
            </p>
            <ul className="space-y-2 text-gray-300">
              <li>✅ Instant payouts to your wallet</li>
              <li>✅ Zero gas fees on World Chain</li>
              <li>✅ Simple micro-tasks (1-3 questions)</li>
              <li>✅ Your humanity is your advantage</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black text-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-white"></div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-900 to-black text-white">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <header className="mb-8">
          <h1 className="text-4xl font-bold mb-2">HumanEarn 🌍</h1>
          <p className="text-gray-400">Earn rewards for your authentic opinions</p>
        </header>

        {user && <UserProfile user={user} />}
        
        <TaskFeed />
      </div>
    </main>
  );
}

