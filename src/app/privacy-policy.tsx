import LegalDocumentScreen, { type LegalSection } from "../../components/LegalDocumentScreen";
import { CONTACT_EMAILS } from "../../lib/contactEmails";

const sections: LegalSection[] = [
  {
    heading: "1. Who this policy covers",
    paragraphs: [
      "This Privacy Policy explains how Habirove handles information when you use the app to discover, compare, and save paying-guest accommodation. It describes the app's current intended practices and should be read together with our Terms of Use.",
    ],
  },
  {
    heading: "2. Information we handle",
    paragraphs: [
      "Account information: when you create or use an account, our authentication provider, Clerk, processes account details such as your name, email address, profile image, and account identifier.",
      "Saved places: when you save a property, the app stores the property identifier and your account identifier in our database provider, Supabase, so your saved list can be retrieved for your account.",
      "Search terms and filters are sent to Supabase to retrieve listings. The app does not attach search text to discovery measurement events. Budget quotes stay in memory. Hidden rooms and blocked publishers are stored on the device.",
      "Recent searches and guest shortlist IDs with listing snapshots are stored in ordinary device storage. This history is not uploaded as a history. If you choose to sign in, guest shortlist IDs are offered for sync to that account; account-specific saved-list snapshots are cached on the device for offline access. Another signed-in account does not see those account-scoped snapshots. Recent searches are cleared when you sign out, and you can remove or clear them in Search.",
      "When you tap Email the housing team, the app prepares an email draft containing the campus or area and budget you entered. The draft stays in your email app unless you choose to send it. If no email app can open, the app copies those request details to the device clipboard and offers the general enquiry form. If you submit the web form, Netlify receives the reply email, place or room reference, optional preferences and message. No payment or subscription is created.",
      "The app records aggregate daily counts for searches that return results, searches with no results, email-draft taps and guest-shortlist sign-in actions. These events contain no search text, listing ID or account ID; Habirove stores the day, event name and count. Service providers may separately process standard connection and technical information.",
      "A student can search without location access. Administrators may choose to use their current location at a property to populate its public map coordinates. You can use manual entry instead. Selected profile images go to Clerk. Administrators can upload listing photos for public display.",
      "If you request owner or listing verification, the app uploads the identity document, management-authority evidence, and property photos you select to a private Supabase storage bucket. Only the submitting account and authorised Habirove administrators can access those files. Public listing details may show the separate owner-identity and listing-verification outcomes and dates, but do not include evidence files, review notes, or account identifiers. Submit only material you are authorised to share; do not upload resident documents or payment details.",
      "The app may also process basic technical information needed by the authentication, hosting, database, and mobile-platform services that support it. Do not send passwords, payment card details, or other sensitive information to support.",
    ],
  },
  {
    heading: "3. How we use information",
    paragraphs: [
      "We use information to create and secure accounts, authenticate users, show accommodation listings, remember saved places, respond to support requests, maintain the service, and investigate suspected abuse or technical issues.",
      "Device-only recent searches and guest shortlist data are used to make discovery and offline saving convenient. They are not sent as a browsing history. A listing identifier is sent to Supabase only when you choose to sync a guest shortlist after signing in.",
      "Habirove does not currently provide in-app booking or payment processing. Do not treat saving a listing as a reservation or payment.",
    ],
  },
  {
    heading: "4. Service providers and sharing",
    paragraphs: [
      "Owner submissions are stored in Supabase for review. Published listing information is visible to visitors. Maps can load OpenStreetMap and directions can open Google Maps. These services receive the map location and standard connection information.",
      "We rely on third-party service providers, including Clerk for authentication and Supabase for database services. They process information as needed to provide their services and under their own applicable terms and privacy notices. Device operating systems and app-distribution or hosting services may also process technical information.",
      "We do not make your account details public simply because you create an account. We may disclose information when reasonably necessary to protect users or the service, comply with law, enforce our terms, or respond to a valid legal request. We do not sell personal information as a product.",
    ],
  },
  {
    heading: "5. Storage and security",
    paragraphs: [
      "We use service providers and technical access controls intended to protect information. No internet service or method of electronic storage is completely secure, so we cannot promise absolute security. Keep your sign-in credentials confidential and notify us if you suspect unauthorised access.",
      "Verification evidence is separated from public listing data and is available only through authenticated owner or administrator workflows. Listing verification does not mean that a physical safety inspection has taken place.",
    ],
  },
  {
    heading: "6. Retention and account requests",
    paragraphs: [
      "We keep information for as long as reasonably needed to operate the service, maintain saved places, resolve support issues, meet legal obligations, and protect the service. Retention periods can vary by data type and provider.",
      "In Profile, open Settings, choose Delete account and confirm permanent deletion. Without the app, use www.habirove.com/delete-account/. We verify requests, remove the account and linked personal data, and email a completion notice. A request receipt is not confirmation of completed deletion. We may retain records required by law.",
    ],
  },
  {
    heading: "7. Your choices",
    paragraphs: [
      "You can choose what profile information to provide, manage device permissions through your operating system, and contact us with questions about your information. You can also stop using the app. Depending on your location, you may have additional privacy rights under applicable law; contact us to make a request.",
    ],
  },
  {
    heading: "8. Children and changes to this policy",
    paragraphs: [
      "Habirove is a general accommodation-discovery service and is not intended to collect information from children in violation of applicable law. If you believe a child has provided personal information unlawfully, contact us.",
      "We may update this policy as the product or applicable requirements change. We will update the date at the top of this page when we make a revision. Continued use after an update is subject to applicable law and the updated policy.",
    ],
  },
];

export default function PrivacyPolicyScreen() {
  return (
    <LegalDocumentScreen
      title="Privacy Policy"
      intro="Your information matters. This policy describes the information Habirove currently handles, why it is used, and the choices available to you."
      sections={sections}
      contactEmail={CONTACT_EMAILS.privacy}
    />
  );
}
