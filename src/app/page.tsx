import RunningTracker from '@/components/running-tracker';

export default function Home() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4">
      <RunningTracker />
    </main>
  );
}
