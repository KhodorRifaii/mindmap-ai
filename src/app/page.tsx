import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-background px-4">
      <div className="max-w-2xl text-center space-y-6">
        <h1 className="text-5xl font-semibold tracking-tight">MindMap AI</h1>
        <p className="text-lg text-muted-foreground leading-relaxed">
          Turn your PDFs and notes into interactive 3D knowledge maps.
          Study smarter with AI, collaborate in real-time.
        </p>
        <div className="flex gap-3 justify-center">
          <Link
            href="/register"
            className="inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground px-6 py-2.5 text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            Get started free
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-6 py-2.5 text-sm font-medium hover:bg-accent transition-colors"
          >
            Sign in
          </Link>
        </div>
      </div>
    </main>
  );
}