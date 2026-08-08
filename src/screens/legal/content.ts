/**
 * Legal document content (privacy policy + terms of service), structured for
 * the in-app reader. Mirrors docs/privacy-policy.md and docs/terms-of-service.md.
 */

export interface LegalSection {
  heading: string;
  paragraphs: string[];
}

export interface LegalDoc {
  title: string;
  updated: string;
  sections: LegalSection[];
}

export const PRIVACY_DOC: LegalDoc = {
  title: 'Privacy Policy',
  updated: 'Last updated: August 8, 2026',
  sections: [
    {
      heading: '1. We do not collect your data',
      paragraphs: [
        'The App has no accounts, no login, and no cloud service. It does not collect, upload, transmit, or sell any of your personal information.',
        'Your tasks, notes, templates, categories, profile details (name, avatar, status) and settings are stored only on your device in a local on-device database (SQLite). Nothing you enter leaves your device.',
      ],
    },
    {
      heading: '2. No analytics, ads, or tracking',
      paragraphs: [
        'The App contains no third-party analytics, advertising SDKs, tracking cookies, or network requests for data collection. It does not read your contacts, location, photos, or any other personal data.',
      ],
    },
    {
      heading: '3. Accounts and cloud sync (optional)',
      paragraphs: [
        'You can use the App as a guest with no account at all. If you choose to sign in with an email/password or Google account, the App enables cloud sync.',
        'Your task data is copied to Google Firebase (Firestore) under a storage space that only your account can access. The sync is opt-in: it only starts after you sign in, and signing out stops it. Your local data is never deleted by signing out.',
        'Sync uses encrypted transport (HTTPS/TLS), and Firebase security rules restrict your data to your own account. To delete your cloud copy, contact us (section 8).',
      ],
    },
    {
      heading: '4. Notifications',
      paragraphs: [
        'The App can schedule local notifications on your device (task reminders, a daily digest, and routine nudges) when you choose to enable them and grant notification permission.',
        'Notifications are scheduled and delivered entirely on your device by your operating system. No notification content is sent to us or to any external service.',
        'You control all of this: every reminder is optional, toggles can be turned off at any time in the App’s settings, and you can revoke notification permission in your device’s system settings.',
      ],
    },
    {
      heading: '5. Your data, your control',
      paragraphs: [
        'Everything you enter stays on your device (and, only if you sign in, in your private cloud space).',
        'You can edit or delete any of your tasks, notes, templates, and categories at any time from within the App.',
        'To erase local data, remove the App from your device or clear its storage from your device’s settings.',
      ],
    },
    {
      heading: '6. Children’s privacy',
      paragraphs: [
        'The App does not collect data from anyone, including children, and contains no features designed to obtain personal information from minors.',
      ],
    },
    {
      heading: '7. Changes to this policy',
      paragraphs: [
        'We may update this policy from time to time. The “Last updated” date will always reflect the latest revision.',
      ],
    },
    {
      heading: '8. Contact',
      paragraphs: [
        'If you have questions about this policy, please contact us at privacy@to-do-list.app (placeholder).',
      ],
    },
  ],
};

export const TERMS_DOC: LegalDoc = {
  title: 'Terms of Service',
  updated: 'Last updated: August 8, 2026',
  sections: [
    {
      heading: '1. The service',
      paragraphs: [
        'The App is a personal task and schedule planner provided for your personal, non-commercial use. It operates entirely on your device — we provide the software; your tasks, notes, and settings remain on your device.',
      ],
    },
    {
      heading: '2. Your data',
      paragraphs: [
        'All data you create in the App is stored locally on your device. We do not collect, see, or store any of it, and we have no access to it. You are responsible for backing up and protecting your device.',
        'Losing, uninstalling, or clearing the App’s storage may permanently remove your data. The App makes no backups and cannot recover lost data.',
      ],
    },
    {
      heading: '3. Accounts and cloud sync',
      paragraphs: [
        'Signing in is optional. Guest mode requires no account and keeps your data local only.',
        'If you sign in with an email/password or Google account, your task data is synced to Google Firebase (Firestore) under a storage space restricted to your account. You are responsible for keeping your account credentials secure. We cannot recover your password, access your account for you, or recover cloud data deleted by you.',
      ],
    },
    {
      heading: '4. Notifications',
      paragraphs: [
        'The App may schedule local notifications on your device when you enable them (see the Privacy Policy). Notification delivery is handled by your operating system and may be delayed or missed while your device is in battery-saving or “Do Not Disturb” modes, or if notification permission is revoked. We are not liable for missed or delayed notifications.',
      ],
    },
    {
      heading: '5. Acceptable use',
      paragraphs: [
        'You agree not to use the App to: store, distribute, or display unlawful, abusive, or infringing content; attempt to reverse-engineer, tamper with, or interfere with the App; or violate any applicable law or regulation.',
      ],
    },
    {
      heading: '6. No warranty',
      paragraphs: [
        'The App is provided “as is” and “as available”, without warranties of any kind, whether express or implied, including fitness for a particular purpose. We make no guarantee that the App will be uninterrupted, error-free, or that your data will not be lost.',
      ],
    },
    {
      heading: '7. Limitation of liability',
      paragraphs: [
        'To the fullest extent permitted by law, we shall not be liable for any indirect, incidental, special, consequential, or punitive damages — including lost data, lost time, or lost productivity — arising out of your use of the App, even if advised of the possibility of such damages.',
      ],
    },
    {
      heading: '8. Changes to these terms',
      paragraphs: [
        'We may update these terms from time to time. Continued use of the App after changes are published constitutes acceptance of the updated terms.',
      ],
    },
    {
      heading: '9. Governance',
      paragraphs: [
        'These terms are governed by the laws of your local jurisdiction for any matters not directly preempted by applicable law.',
      ],
    },
    {
      heading: '10. Contact',
      paragraphs: [
        'Questions about these terms? You may reach us at legal@to-do-list.app (placeholder).',
      ],
    },
  ],
};
