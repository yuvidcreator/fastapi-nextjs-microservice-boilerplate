// ============================================================================
// FILE 6: src/app/page.tsx - HOME PAGE
// ============================================================================
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="max-w-2xl text-center space-y-8">
        <h1 className="text-5xl font-bold tracking-tight">
          Enterprise RBAC Auth System
        </h1>
        <p className="text-xl text-gray-600 dark:text-gray-400">
          A production-ready authentication system built with FastAPI and Next.js
        </p>

        <div className="flex gap-4 justify-center">
          <Link href="/login">
            <Button size="lg">Sign In</Button>
          </Link>
          <Link href="/register">
            <Button size="lg" variant="outline">Create Account</Button>
          </Link>
        </div>

        <div className="mt-12 p-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg">
          <h2 className="text-2xl font-semibold mb-4">Features</h2>
          <ul className="text-left space-y-2 text-gray-600 dark:text-gray-400">
            <li>✓ JWT Authentication with httpOnly cookies</li>
            <li>✓ Role-Based Access Control (RBAC)</li>
            <li>✓ OAuth Integration (Google, Facebook, Twitter)</li>
            <li>✓ Password strength validation</li>
            <li>✓ Email verification</li>
            <li>✓ Password reset flow</li>
          </ul>
        </div>
      </div>
    </div>
  );
}