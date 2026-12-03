import Link from "next/link"

/**
 * Page personnalisée indiquant qu’une page est introuvable dans l’interface.
 * Elle s’affiche lorsque `notFound()` est appelé depuis une page du groupe de routes (frontend).
 *
 * Adaptez ce composant au design de l’application et proposez une navigation utile.
 */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center bg-[var(--canvas)] px-8 py-16 text-center text-[var(--ink)]">
      <p className="text-sm font-semibold text-[var(--accent)]">Erreur 404</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">Page introuvable</h1>
      <p className="mt-4 text-[var(--muted)]">
        Cette page n&apos;existe pas ou a été déplacée.
      </p>
      <Link
        className="mt-6 font-medium text-[var(--accent)] underline-offset-4 hover:underline"
        href="/"
      >
        &larr; Retour à l&apos;accueil
      </Link>
    </main>
  )
}
