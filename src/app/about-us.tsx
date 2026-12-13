import LegalDocumentScreen, { type LegalSection } from "../../components/LegalDocumentScreen";
import { CONTACT_EMAILS } from "../../lib/contactEmails";

const sections: LegalSection[] = [
  {
    heading: "Our story",
    paragraphs: [
      "Habirove began with a simple problem: finding a place to live can be unnecessarily difficult. Information about rent, deposits, meals, facilities and house rules is often scattered or incomplete.",
      "We are building a more thoughtful residential living experience, starting with PGs and shared accommodation in Delhi.",
    ],
  },
  {
    heading: "Our mission",
    paragraphs: [
      "Make finding and experiencing a place to live simpler, safer and more transparent. We believe people should be able to make housing decisions with clearer information and fewer surprises.",
    ],
  },
  {
    heading: "Discover. Compare. Decide.",
    paragraphs: [
      "Explore accommodation, shortlist places that fit your priorities, and compare listing details alongside your own estimates of monthly living costs.",
      "Listing information and estimates are not guarantees. Confirm details directly with the property owner or manager before committing or paying.",
    ],
  },
  {
    heading: "Looking ahead",
    paragraphs: [
      "Our vision is to build a connected ecosystem for residential living. We are developing the experience gradually, with residents and property owners in mind.",
      "Beyond accommodation. Better everyday living.",
    ],
  },
];

export default function AboutUsScreen() {
  return <LegalDocumentScreen title="About Habirove" intro="Find your place. Live better." sections={sections} contactEmail={CONTACT_EMAILS.hello} />;
}
