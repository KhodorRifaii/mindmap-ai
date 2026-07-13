"use client";

import Link from "next/link";
import LegalLayout, { LegalSection } from "@/components/LegalLayout";

const P = ({ children }: { children: React.ReactNode }) => (
  <span className="legal-placeholder">{children}</span>
);

const SECTIONS: LegalSection[] = [
  {
    id: "who-we-are",
    title: "Who we are",
    body: (
      <>
        <p>
          MindMap AI is operated by <P>[LEGAL ENTITY NAME]</P>, <P>[REGISTERED ADDRESS]</P>. For the
          purposes of the GDPR and equivalent laws, we are the <strong>data controller</strong> for
          the personal data described here.
        </p>
        <p>
          <P>
            [If you are required to appoint one, name your Data Protection Officer and their contact
            details. If you are not established in the EU/UK but offer the Service there, you may
            need an Article 27 representative.]
          </P>
        </p>
      </>
    ),
  },
  {
    id: "what-we-collect",
    title: "What we collect",
    body: (
      <>
        <p>
          <strong>Account data.</strong> Your name, email address, and password hash. If you sign in
          with Google, we receive your name, email, and Google account identifier — we never receive
          your Google password.
        </p>
        <p>
          <strong>Content you upload.</strong> The documents, PDFs, and notes you give us, plus
          everything we derive from them: extracted claims, vector embeddings, graph nodes and
          edges, and your traversal history.
        </p>
        <p>
          <strong>Usage data.</strong> Which features you use, when, and how — including queries you
          ask the tutor and quizzes you take.
        </p>
        <p>
          <strong>Technical data.</strong> IP address, browser and device type, and log data.
        </p>
        <p>
          <P>
            [Confirm this list is exhaustive and accurate against what your app actually logs. An
            under-disclosed category is a regulatory problem; an over-disclosed one erodes trust
            unnecessarily. Also: do you use analytics or error-tracking SDKs? Those belong here.]
          </P>
        </p>
      </>
    ),
  },
  {
    id: "how-we-use",
    title: "How we use it",
    body: (
      <>
        <ul>
          <li>
            <strong>To run the Service:</strong> parse your uploads, generate embeddings, build your
            graph, answer your questions, and schedule your recall.
          </li>
          <li>
            <strong>To maintain your account:</strong> authenticate you, process payments, and
            provide support.
          </li>
          <li>
            <strong>To keep the Service safe:</strong> detect abuse, prevent fraud, and enforce our{" "}
            <Link href="/terms">Terms</Link>.
          </li>
          <li>
            <strong>To improve the Service:</strong> understand aggregate usage patterns and fix
            what&apos;s broken.
          </li>
        </ul>
        <p>
          <P>
            [THE CENTRAL QUESTION: is customer-uploaded content ever used to train, fine-tune, or
            evaluate models — yours or a third party&apos;s? Answer unambiguously here. If the
            answer is no, state it plainly; it is the single most reassuring sentence on this page.
            If it is yes-with-opt-out, the opt-out must be genuinely accessible and disclosed at
            signup, not buried.]
          </P>
        </p>
      </>
    ),
  },
  {
    id: "legal-basis",
    title: "Legal basis for processing",
    body: (
      <>
        <p>Where the GDPR or UK GDPR applies, we rely on:</p>
        <ul>
          <li>
            <strong>Contract</strong> — to provide the Service you signed up for.
          </li>
          <li>
            <strong>Legitimate interests</strong> — to secure the Service, prevent abuse, and
            improve it, balanced against your rights.
          </li>
          <li>
            <strong>Consent</strong> — where required, for example for optional analytics or
            marketing email.
          </li>
          <li>
            <strong>Legal obligation</strong> — where we must retain or disclose data by law.
          </li>
        </ul>
        <p>
          <P>
            [Map each processing purpose in the section above to exactly one legal basis. A
            regulator will ask for this mapping. If you rely on legitimate interests, you should
            have a documented Legitimate Interests Assessment on file.]
          </P>
        </p>
      </>
    ),
  },
  {
    id: "subprocessors",
    title: "Who we share it with",
    body: (
      <>
        <p>
          We do not sell your personal data. We share it only with service providers who help us run
          MindMap AI, and only to the extent they need it.
        </p>
        <p>
          <P>
            [LIST YOUR SUBPROCESSORS. At minimum this likely includes: your model/inference
            provider, your hosting and database provider, your authentication provider, your payment
            processor, and any error-tracking or analytics vendor. For each, name the vendor, what
            it does, and where it processes data. This list must be accurate and kept current —
            under GDPR you may also owe customers notice before adding a new subprocessor.]
          </P>
        </p>
        <p>
          We may also disclose data where required by law, or to protect our rights, safety, or
          property.
        </p>
      </>
    ),
  },
  {
    id: "transfers",
    title: "International transfers",
    body: (
      <>
        <p>
          <P>
            [Where is your data physically processed and stored? If personal data leaves the EEA/UK,
            you must name the transfer mechanism — Standard Contractual Clauses, an adequacy
            decision, or the EU–US Data Privacy Framework — and say so here. This section cannot be
            left vague.]
          </P>
        </p>
      </>
    ),
  },
  {
    id: "retention",
    title: "How long we keep it",
    body: (
      <>
        <p>
          <P>
            [SPECIFY CONCRETE PERIODS. For each of: account data; uploaded documents; derived
            embeddings and graph structures; usage logs; backups. &ldquo;As long as necessary&rdquo;
            is not a sufficient answer under GDPR.]
          </P>
        </p>
        <p>
          When you delete a document, we remove it and the nodes derived from it from your active
          graph. Copies may persist in encrypted backups for up to <P>[BACKUP RETENTION WINDOW]</P>{" "}
          before being overwritten.
        </p>
        <p>
          When you close your account, we delete your data within <P>[DELETION SLA]</P>, except
          where we must retain records to comply with law.
        </p>
      </>
    ),
  },
  {
    id: "your-rights",
    title: "Your rights",
    body: (
      <>
        <p>
          Depending on where you live, you may have the right to access, correct, delete, port, or
          restrict processing of your personal data, and to object to certain processing. Where we
          rely on consent, you can withdraw it at any time.
        </p>
        <p>
          To exercise any of these, contact <P>[privacy@yourdomain.com]</P>. We&apos;ll respond
          within <P>[RESPONSE SLA — GDPR default is one month]</P>.
        </p>
        <p>
          If you&apos;re in the EEA or UK, you also have the right to lodge a complaint with your
          supervisory authority.
        </p>
        <p>
          <P>
            [If you have users in California, Virginia, Colorado, or other US states with
            comprehensive privacy laws, add the specific disclosures those statutes require —
            including a &ldquo;Do Not Sell or Share&rdquo; mechanism if applicable.]
          </P>
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <>
        <p>
          We use technical and organizational measures to protect your data, including{" "}
          <P>
            [encryption in transit and at rest? access controls? audit logging? state what you
            actually do — do not claim controls you have not implemented]
          </P>
          .
        </p>
        <p>
          No system is perfectly secure. If a breach affects your personal data, we&apos;ll notify
          you and the relevant regulator where the law requires it.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies",
    body: (
      <>
        <p>
          We use cookies that are strictly necessary to keep you signed in and to keep the Service
          secure.
        </p>
        <p>
          <P>
            [Do you use any non-essential cookies — analytics, marketing, A/B testing? If so, you
            need a consent banner in the EU/UK, and this section must list each cookie, its purpose,
            and its lifespan. If you genuinely use only essential cookies, say so — it&apos;s a
            competitive advantage worth stating.]
          </P>
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <>
        <p>
          The Service is not directed at children under{" "}
          <P>[AGE — must be consistent with the eligibility age in the Terms]</P>. We do not
          knowingly collect their personal data. If you believe a child has given us data, contact us
          and we will delete it.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <>
        <p>
          We may update this policy. If changes are material, we&apos;ll notify you by{" "}
          <P>[MECHANISM]</P> before they take effect. The &ldquo;last updated&rdquo; date at the top
          always reflects the current version.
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
          <P>[privacy@yourdomain.com]</P>
        </p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalLayout
      eyebrow="Legal"
      title="Privacy Policy"
      updated="[PLACEHOLDER: DATE]"
      intro={
        <>
          <p>
            You hand MindMap AI your documents. That deserves a clear account of what happens to
            them.
          </p>
          <p className="mt-3">
            This policy explains what we collect, why, who we share it with, how long we keep it,
            and what you can demand of us.
          </p>
        </>
      }
      sections={SECTIONS}
    />
  );
}