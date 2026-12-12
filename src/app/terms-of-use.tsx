import LegalDocumentScreen from "../../components/LegalDocumentScreen";
import { sections } from "../../lib/terms";

export default function TermsOfUseScreen() {
  return (
    <LegalDocumentScreen
      title="Terms of Use"
      intro="These terms explain the ground rules for using Habirove. Please verify accommodation details independently before making a housing decision or payment."
      sections={sections}
    />
  );
}
