/** Shared frame for the /giris and /kayit pages. */
export default function AuthLayout({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-navy-900 text-white">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-6">
          <p className="text-xl font-bold tracking-tight sm:text-2xl">Görev Yönetimi</p>
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 py-8 sm:py-16">
        <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
          <p className="mt-1 mb-5 text-sm text-slate-600">{description}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
