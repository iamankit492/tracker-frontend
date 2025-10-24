import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <h1 className="text-4xl font-bold mb-8">Welcome to Study Tracker</h1>
      <div className="space-x-4">
        <Link href="/login" className="bg-blue-600 text-white px-6 py-3 rounded hover:bg-blue-700">
          Login
        </Link>
        <Link href="/signup" className="bg-green-600 text-white px-6 py-3 rounded hover:bg-green-700">
          Sign Up
        </Link>
      </div>
    </div>
  );
}
