export default function Home() {
  return (
    <main className="flex flex-1 min-h-screen flex-col items-center justify-center bg-[#071124] px-6 text-center text-slate-100 font-sans">
      <div className="max-w-2xl space-y-6">
        <div className="mx-auto h-1 w-16 rounded-full bg-cyan-400" />
        <h1 className="text-5xl font-bold tracking-tight text-white sm:text-6xl">
          SkyGuard <span className="text-cyan-400">AI</span>
        </h1>
        <p className="text-xl font-medium text-slate-300 sm:text-2xl">
          Drone Flight Health and Crash Predictor
        </p>
        <p className="text-sm font-medium uppercase tracking-[0.25em] text-cyan-400">
          Coming soon
        </p>
      </div>
    </main>
  );
}
