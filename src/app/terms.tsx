import { LegalScreen } from '@/screens/legal';
import { TERMS_DOC } from '@/screens/legal/content';

export default function TermsRoute() {
  return <LegalScreen doc={TERMS_DOC} />;
}
