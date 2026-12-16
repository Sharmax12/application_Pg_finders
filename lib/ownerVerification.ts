export type VerificationReviewStatus =
  | "pending"
  | "verified"
  | "changes_requested"
  | "rejected";

export type VerificationDecision =
  | "unchanged"
  | "verified"
  | "changes_requested"
  | "rejected";

export type OwnerVerificationRequest = {
  id: string;
  owner_clerk_id: string;
  property_id: string;
  listing_title: string;
  listing_address: string;
  listing_city: string;
  owner_status: VerificationReviewStatus;
  listing_status: VerificationReviewStatus;
  identity_document_path: string;
  authority_document_path: string;
  property_photo_paths: string[];
  review_note: string | null;
  owner_verified_at: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type ListingVerificationStatus = {
  property_id: string;
  owner_status: Exclude<VerificationReviewStatus, "pending"> | null;
  listing_status: Exclude<VerificationReviewStatus, "pending"> | null;
  owner_verified_at: string | null;
  last_verified_at: string | null;
};

export const OWNER_VERIFICATION_COLUMNS =
  "id,owner_clerk_id,property_id,listing_title,listing_address,listing_city,owner_status,listing_status,identity_document_path,authority_document_path,property_photo_paths,review_note,owner_verified_at,reviewed_at,created_at";

const isAllowedEvidencePath = (
  path: string,
  ownerId: string,
  requestKey: string,
  filePattern: RegExp,
) => {
  const [pathOwner, pathKey, filename, ...extra] = path.split("/");
  return (
    pathOwner === ownerId &&
    pathKey === requestKey &&
    extra.length === 0 &&
    filePattern.test(filename ?? "")
  );
};

export function ownerVerificationPayload({
  ownerId,
  propertyId,
  requestKey,
  identityPath,
  authorityPath,
  propertyPhotoPaths,
}: {
  ownerId: string;
  propertyId: string;
  requestKey: string;
  identityPath: string;
  authorityPath: string;
  propertyPhotoPaths: string[];
}) {
  const cleanPropertyId = propertyId.trim();
  if (!ownerId || !cleanPropertyId || cleanPropertyId.length > 80) {
    throw new Error("Choose a valid listing.");
  }
  if (!/^[A-Za-z0-9_-]{12,64}$/.test(requestKey)) {
    throw new Error("Could not prepare the verification request. Try again.");
  }
  if (
    !isAllowedEvidencePath(
      identityPath,
      ownerId,
      requestKey,
      /^identity\.(jpg|jpeg|png|webp)$/i,
    ) ||
    !isAllowedEvidencePath(
      authorityPath,
      ownerId,
      requestKey,
      /^authority\.(jpg|jpeg|png|webp)$/i,
    )
  ) {
    throw new Error("Choose valid identity and ownership evidence.");
  }
  if (
    propertyPhotoPaths.length < 1 ||
    propertyPhotoPaths.length > 6 ||
    propertyPhotoPaths.some(
      (path) =>
        !isAllowedEvidencePath(
          path,
          ownerId,
          requestKey,
          /^property_[1-6]\.(jpg|jpeg|png|webp)$/i,
        ),
    ) ||
    new Set(propertyPhotoPaths).size !== propertyPhotoPaths.length
  ) {
    throw new Error("Add between one and six valid property photos.");
  }
  return {
    p_property_id: cleanPropertyId,
    p_request_key: requestKey,
    p_identity_document_path: identityPath,
    p_authority_document_path: authorityPath,
    p_property_photo_paths: propertyPhotoPaths,
  };
}

export function verificationDecisionNeedsNote(
  ownerDecision: VerificationDecision,
  listingDecision: VerificationDecision,
): boolean {
  return (
    ownerDecision === "changes_requested" ||
    ownerDecision === "rejected" ||
    listingDecision === "changes_requested" ||
    listingDecision === "rejected"
  );
}
