import {
  ownerVerificationPayload,
  verificationDecisionNeedsNote,
} from "../lib/ownerVerification";

const validPayload = () => ({
  ownerId: "user_owner123",
  propertyId: "listing-123",
  requestKey: "reqkey0123456789",
  identityPath: "user_owner123/reqkey0123456789/identity.jpg",
  authorityPath: "user_owner123/reqkey0123456789/authority.png",
  propertyPhotoPaths: [
    "user_owner123/reqkey0123456789/property_1.webp",
  ],
});

test("builds a validated verification request without changing its evidence paths", () => {
  const payload = ownerVerificationPayload(validPayload());
  expect(payload.p_property_id).toBe("listing-123");
  expect(payload.p_identity_document_path).toBe(
    "user_owner123/reqkey0123456789/identity.jpg",
  );
  expect(payload.p_property_photo_paths).toHaveLength(1);
});

test("rejects evidence paths that do not belong to the signed-in owner and request", () => {
  expect(() =>
    ownerVerificationPayload({
      ...validPayload(),
      identityPath: "user_other/reqkey0123456789/identity.jpg",
    }),
  ).toThrow("Choose valid identity and ownership evidence.");
  expect(() =>
    ownerVerificationPayload({
      ...validPayload(),
      propertyPhotoPaths: [
        "user_owner123/anotherkey0123456/property_1.jpg",
      ],
    }),
  ).toThrow("Add between one and six valid property photos.");
});

test("requires between one and six distinct property photos", () => {
  expect(() =>
    ownerVerificationPayload({ ...validPayload(), propertyPhotoPaths: [] }),
  ).toThrow("Add between one and six valid property photos.");
  expect(() =>
    ownerVerificationPayload({
      ...validPayload(),
      propertyPhotoPaths: Array.from(
        { length: 7 },
        (_, index) =>
          `user_owner123/reqkey0123456789/property_${index + 1}.jpg`,
      ),
    }),
  ).toThrow("Add between one and six valid property photos.");
});

test("requires a note for corrections and rejections, but not approvals", () => {
  expect(verificationDecisionNeedsNote("verified", "verified")).toBe(false);
  expect(verificationDecisionNeedsNote("changes_requested", "unchanged")).toBe(
    true,
  );
  expect(verificationDecisionNeedsNote("unchanged", "rejected")).toBe(true);
});
