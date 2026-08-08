import { LegalScreen } from '@/screens/legal';
import { PRIVACY_DOC } from '@/screens/legal/content';

export default function PrivacyRoute() {
  return <LegalScreen doc={PRIVACY_DOC} />;
}
