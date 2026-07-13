"use client";

import Link from "next/link";
import LegalLayout, { LegalSection } from "@/components/LegalLayout";

const P = ({ children }: { children: React.ReactNode }) => (
  <span className="legal-placeholder">{children}</span>
);

const SECTIONS: LegalSection[] = [
  {
    id: "acceptance",
    title: "Acceptance of terms",
    body: (
      <>
        <p>
          By creating an account, accessing, or using MindMap AI (the &ldquo;Service&rdquo;), you
          agree to be bound by these Terms of Service. If you do not agree, do not use the Service.
        </p>
        <p>
          These Terms form a binding agreement between you and <P>[LEGAL ENTITY NAME]</P>, a{" "}
          <P>[ENTITY TYPE]</P> registered in <P>[JURISDICTION]</P> (&ldquo;we,&rdquo;
          &ldquo;us,&rdquo; &ldquo;MindMap AI&rdquo;).
        </p>
      </>
    ),
  },
  {
    id: "eligibility",
    title: "Eligibility",
    body: (
      <>
        <p>
          You must be at least{" "}
          <P>[MINIMUM AGE — 13? 16? 18? depends on jurisdiction and COPPA/GDPR exposure]</P> years
          old to use the Service. If you are using the Service on behalf of an organization, you
          represent that you have authority to bind that organization to these Terms.
        </p>
        <p>
          You may not use the Service if you are barred from doing so under applicable law, or if
          your account has previously been terminated for breach of these Terms.
        </p>
      </>
    ),
  },
  {
    id: "accounts",
    title: "Your account",
    body: (
      <>
        <p>
          You are responsible for safeguarding your credentials and for all activity that occurs
          under your account. Notify us immediately at <P>[SECURITY CONTACT EMAIL]</P> if you
          suspect unauthorized access.
        </p>
        <p>
          You agree to provide accurate account information and to keep it current. We may suspend
          or terminate accounts that contain false information.
        </p>
      </>
    ),
  },
  {
    id: "your-content",
    title: "Your content",
    body: (
      <>
        <p>
          <strong>
            You retain all ownership of the documents, notes, and other material you upload
          </strong>{" "}
          (&ldquo;Your Content&rdquo;). We claim no ownership over it.
        </p>
        <p>
          You grant us a limited, non-exclusive, worldwide licence to store, process, transmit, and
          display Your Content <strong>solely to operate the Service for you</strong> — for example,
          to parse a PDF, generate embeddings, build your knowledge graph, and answer your questions
          about it.
        </p>
        <p>
          This licence exists only so the Service can function. It terminates when you delete Your
          Content or close your account, subject to the retention periods described in our{" "}
          <Link href="/privacy">Privacy Policy</Link>.
        </p>
        <p>
          <P>
            [CRITICAL — CONFIRM AND STATE EXPLICITLY: do you use customer content to train or
            fine-tune models? If no, say so here in plain language, because it is a core trust claim
            on your marketing pages. If yes, or if yes-with-opt-out, that must be disclosed here and
            surfaced at signup.]
          </P>
        </p>
        <p>
          You represent that you have the rights necessary to upload Your Content, and that doing so
          does not infringe any third party&apos;s copyright, confidentiality, or other rights.
        </p>
      </>
    ),
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    body: (
      <>
        <p>You agree not to:</p>
        <ul>
          <li>Upload material you do not have the legal right to upload.</li>
          <li>Use the Service to build, train, or benchmark a competing product.</li>
          <li>
            Attempt to reverse-engineer, scrape, or extract the underlying models, embeddings, or
            source code.
          </li>
          <li>
            Circumvent rate limits, quotas, or access controls, or use automated means to access the
            Service except through a documented API.
          </li>
          <li>
            Upload malware, or content that is unlawful, harassing, or that violates the rights of
            others.
          </li>
          <li>
            Use the Service in a way that degrades it for other users or threatens its security or
            integrity.
          </li>
        </ul>
        <p>
          We may suspend or terminate access for breach of this section, with or without notice
          depending on severity.
        </p>
      </>
    ),
  },
  {
    id: "ai-output",
    title: "AI-generated output",
    body: (
      <>
        <p>
          The Service uses machine learning to extract claims, build graphs, generate answers, and
          produce quizzes. <strong>Output may be incomplete, inaccurate, or misleading.</strong>
        </p>
        <p>
          You are responsible for verifying any output before relying on it — particularly in
          academic, professional, medical, legal, or financial contexts. Citations shown by the
          tutor point to locations in Your Content; they are not a guarantee that the underlying
          claim is correct, only that the passage exists.
        </p>
        <p>
          The Service is a study and comprehension tool. It is not a substitute for professional
          advice.
        </p>
      </>
    ),
  },
  {
    id: "plans",
    title: "Plans, billing, and cancellation",
    body: (
      <>
        <p>
          We offer a free tier and one or more paid plans. Current pricing and plan limits are
          published at <P>[PRICING PAGE URL]</P> and may change with notice.
        </p>
        <p>
          <P>
            [PLACEHOLDER — FILL IN: billing cycle; auto-renewal terms; refund policy; what happens
            to your graphs and uploads if you downgrade or stop paying; whether data is retained,
            frozen, or deleted, and after how long. Note that some jurisdictions — EU, UK, and
            others — grant statutory cancellation and refund rights that override whatever you write
            here.]
          </P>
        </p>
        <p>
          You may cancel at any time from your account settings. Cancellation takes effect{" "}
          <P>[at end of current billing period? immediately?]</P>.
        </p>
      </>
    ),
  },
  {
    id: "our-ip",
    title: "Our intellectual property",
    body: (
      <>
        <p>
          The Service — including its software, models, design, interface, and branding — is owned
          by us and protected by intellectual property law. These Terms grant you a limited,
          revocable, non-transferable right to use the Service; they do not transfer any ownership
          to you.
        </p>
        <p>
          Feedback you send us is given freely, and we may use it without obligation or
          compensation.
        </p>
      </>
    ),
  },
  {
    id: "availability",
    title: "Availability and changes",
    body: (
      <>
        <p>
          The Service is provided on an &ldquo;as available&rdquo; basis. We may modify, suspend, or
          discontinue features at any time. We aim to give advance notice of material changes but do
          not guarantee it.
        </p>
        <p>
          <P>
            [If you intend to offer an SLA or uptime commitment on paid plans, state it here or link
            to a separate SLA document. Do not imply one exists if it does not.]
          </P>
        </p>
      </>
    ),
  },
  {
    id: "warranties",
    title: "Disclaimer of warranties",
    body: (
      <>
        <p>
          To the maximum extent permitted by law, the Service is provided{" "}
          <strong>&ldquo;as is&rdquo; and &ldquo;as available,&rdquo;</strong> without warranties of
          any kind, express or implied, including merchantability, fitness for a particular purpose,
          and non-infringement.
        </p>
        <p>
          We do not warrant that the Service will be uninterrupted, secure, or error-free, or that
          any output will be accurate.
        </p>
        <p>
          <P>
            [Some jurisdictions do not permit exclusion of implied warranties. A local lawyer should
            confirm the carve-out language required for your jurisdiction and for consumers in the
            EU/UK.]
          </P>
        </p>
      </>
    ),
  },
  {
    id: "liability",
    title: "Limitation of liability",
    body: (
      <>
        <p>
          To the maximum extent permitted by law, we are not liable for indirect, incidental,
          special, consequential, or punitive damages, or for lost profits, data, or goodwill.
        </p>
        <p>
          Our total aggregate liability arising out of or relating to the Service is limited to{" "}
          <P>
            [LIABILITY CAP — commonly the greater of amounts paid in the prior 12 months, or a fixed
            floor such as USD 100. Must be set deliberately.]
          </P>
          .
        </p>
        <p>
          Nothing in these Terms excludes liability that cannot lawfully be excluded — including for
          death or personal injury caused by negligence, or for fraud.
        </p>
      </>
    ),
  },
  {
    id: "termination",
    title: "Termination",
    body: (
      <>
        <p>
          You may close your account at any time. We may suspend or terminate your access if you
          breach these Terms, if required by law, or if we discontinue the Service.
        </p>
        <p>
          On termination, your right to use the Service ends immediately. Deletion of Your Content
          follows the schedule in our <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </>
    ),
  },
  {
    id: "law",
    title: "Governing law and disputes",
    body: (
      <>
        <p>
          These Terms are governed by the laws of <P>[GOVERNING JURISDICTION]</P>, without regard to
          conflict-of-laws rules.
        </p>
        <p>
          <P>
            [DECIDE AND FILL IN: courts of exclusive jurisdiction, or an arbitration clause. If you
            serve EU/UK consumers, note that mandatory-arbitration and forum-selection clauses are
            frequently unenforceable against them — a lawyer should draft this section, not a
            template.]
          </P>
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to these Terms",
    body: (
      <>
        <p>
          We may update these Terms. If changes are material, we will notify you by{" "}
          <P>
            [email? in-app banner? both? state the mechanism and the notice period, e.g. 30 days]
          </P>{" "}
          before they take effect.
        </p>
        <p>
          Continuing to use the Service after changes take effect means you accept the revised
          Terms. If you do not accept them, stop using the Service and close your account.
        </p>
      </>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <>
        <p>
          <P>[LEGAL ENTITY NAME]</P>
          <br />
          <P>[REGISTERED ADDRESS]</P>
          <br />
          <P>[legal@yourdomain.com]</P>
        </p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalLayout
      eyebrow="Legal"
      title="Terms of Service"
      updated="[PLACEHOLDER: DATE]"
      intro={
        <>
          <p>
            These Terms govern your use of MindMap AI. They cover what you can expect from us, what
            we expect from you, who owns what, and what happens when things go wrong.
          </p>
          <p className="mt-3">
            We&apos;ve tried to write them in plain language. Where a term has a specific legal
            meaning, that meaning controls.
          </p>
        </>
      }
      sections={SECTIONS}
    />
  );
}