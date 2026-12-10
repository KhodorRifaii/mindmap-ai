import Link from "next/link";
import PaperMark from "@/components/paper3d/PaperMark";

interface PaperFooterProps {
  note?: string;
}

export default function PaperFooter({
  note = "Live hero preview runs client-side in your browser; uploaded preview files stay on your device.",
}: PaperFooterProps) {
  return (
    <footer className="border-t border-[#E3DDD2] bg-[#EFEAE0]/65">
      <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-8 lg:px-12">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Link
              href="/"
              translate="no"
              className="inline-flex min-h-[44px] items-center gap-2.5 text-[#141413] no-underline"
            >
              <PaperMark size={24} accentCenter />
              <span className="text-[14.5px] font-bold tracking-[0.04em]">
                MINDMAP<span className="text-[#B8321D]">·</span>AI
              </span>
            </Link>
            <p className="mt-3 max-w-[36ch] text-[14px] leading-[1.58] text-[#4A4741]">
              Spatial 3D knowledge graphs, page-cited AI tutoring, and
              topology-driven active recall for dense documents.
            </p>
          </div>

          <div>
            <h2 className="p3d-mono text-[11.5px] font-medium text-[#5E5A52]">
              Product
            </h2>
            <ul className="mt-3 space-y-1.5 text-[14px]">
              <li>
                <Link
                  href="/how-it-works"
                  className="inline-flex min-h-[40px] items-center text-[#141413] no-underline hover:text-[#B8321D]"
                >
                  How it works
                </Link>
              </li>
              <li>
                <Link
                  href="/features"
                  className="inline-flex min-h-[40px] items-center text-[#141413] no-underline hover:text-[#B8321D]"
                >
                  Features
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="p3d-mono text-[11.5px] font-medium text-[#5E5A52]">
              Account
            </h2>
            <ul className="mt-3 space-y-1.5 text-[14px]">
              <li>
                <Link
                  href="/login"
                  className="inline-flex min-h-[40px] items-center text-[#141413] no-underline hover:text-[#B8321D]"
                >
                  Sign in
                </Link>
              </li>
              <li>
                <Link
                  href="/register"
                  className="inline-flex min-h-[40px] items-center text-[#141413] no-underline hover:text-[#B8321D]"
                >
                  Get started
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="p3d-mono text-[11.5px] font-medium text-[#5E5A52]">
              Legal
            </h2>
            <ul className="mt-3 space-y-1.5 text-[14px]">
              <li>
                <Link
                  href="/privacy"
                  className="inline-flex min-h-[40px] items-center text-[#141413] no-underline hover:text-[#B8321D]"
                >
                  Privacy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="inline-flex min-h-[40px] items-center text-[#141413] no-underline hover:text-[#B8321D]"
                >
                  Terms
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-2 border-t border-[#E3DDD2] pt-6 text-[12.5px] text-[#5E5A52] sm:flex-row sm:items-center">
          <p translate="no">© 2026 MindMap AI</p>
          <p>{note}</p>
        </div>
      </div>
    </footer>
  );
}
