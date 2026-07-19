export type LegalSection = { heading: string; body: string };

export const LAST_UPDATED = "July 2026";

export const TERMS_SECTIONS: LegalSection[] = [
  {
    heading: "Using MindMap AI",
    body: "MindMap AI turns documents you upload into knowledge graphs, flashcards and quizzes. You need an account to use it, and you're responsible for keeping your login details secure. You must be old enough to enter a contract in your country.",
  },
  {
    heading: "Your content stays yours",
    body: "You keep ownership of everything you upload and everything generated from it. You grant us only the permission needed to store your files, process them, and show the results back to you.",
  },
  {
    heading: "What you upload",
    body: "Only upload material you have the right to use. Don't upload anything unlawful, malicious, or that infringes someone else's rights. We may remove content that breaches this.",
  },
  {
    heading: "AI-generated results",
    body: "Maps, summaries, flashcards and tutor answers are produced automatically and can be wrong or incomplete. Check anything important against the original source. Don't rely on output for medical, legal, or financial decisions.",
  },
  {
    heading: "Public maps",
    body: "If you publish a map, it becomes visible to other users, who can view and fork it. Don't publish anything private or confidential. You can unpublish a map at any time, though existing forks remain with the people who made them.",
  },
  {
    heading: "Service availability",
    body: "This is an early-access product. Features can change, and we can't promise uninterrupted availability. We'll give reasonable notice before any change that removes something significant.",
  },
  {
    heading: "Ending your account",
    body: "You can delete your account whenever you like, which removes your maps and history permanently. We may suspend accounts that breach these terms or put the service at risk.",
  },
  {
    heading: "Liability",
    body: "The service is provided as-is. To the extent the law allows, we aren't liable for lost data, lost profits, or indirect damages arising from your use of it.",
  },
];

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    heading: "What we collect",
    body: "Your account details (name, email, and profile photo if you sign in with Google), the documents you upload, the maps and flashcards generated from them, and your quiz results.",
  },
  {
    heading: "Why we collect it",
    body: "To generate your knowledge graphs, keep your work available across devices, show your study progress, and let collaborators you invite access shared maps.",
  },
  {
    heading: "Document processing",
    body: "Uploaded files are stored so maps can be regenerated without re-uploading. Their text is sent to an AI provider to extract concepts and relationships. We don't use your documents to train models.",
  },
  {
    heading: "Who can see your data",
    body: "Your maps are private by default. Only you can see them unless you invite a collaborator or publish the map. We don't sell your data or share it for advertising.",
  },
  {
    heading: "Service providers",
    body: "We use third parties for authentication, database hosting, file storage, and AI processing. They only handle data as needed to provide those services.",
  },
  {
    heading: "Keeping it secure",
    body: "Data is transmitted over encrypted connections and access is scoped to your account. No system is perfectly secure, so use a strong, unique password.",
  },
  {
    heading: "Your choices",
    body: "You can export everything you've created as JSON, delete individual maps, or delete your account entirely. Deleting your account removes your data permanently.",
  },
  {
    heading: "Retention",
    body: "We keep your data while your account is active. After deletion, content is removed from live systems promptly and from backups within a short period.",
  },
];