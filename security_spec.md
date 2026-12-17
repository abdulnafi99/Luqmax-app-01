# Luqmax Car Care — Security Specification & Invariants

## 1. Data Invariants
1. **Identity Integrity**: A customer profile `/users/{userId}` can only be created when `request.auth.uid == userId` and `incoming().uid == request.auth.uid`.
2. **No Self-Elevated Privilege**: Customers can never create/modify `/admins/{userId}`, nor self-grant points (`points`, `earned`) on profile creation or update (except deducting points atomically alongside a `/redemptions/{redemptionId}` creation and `/pointHistory/{entryId}` debit).
3. **PII Isolation**: `/users/{userId}` and `/bookings/{bookingId}` contain PII (`email`, `phone`, `loc`, `notes`, `photos`). Reads and queries are strictly bounded to the owner (`uid == request.auth.uid`) or verified admin (`isAdmin()`).
4. **Public Slot Availability Without PII**: Slot conflict checks read `/bookedSlots/{bookingId}` (contains only `uid`, `date`, `time`, `mins`, `status`, `updatedAt`). Creating or cancelling a booking must atomically update both `/bookings/{bookingId}` and `/bookedSlots/{bookingId}`.
5. **Booking Integrity & Terminal State Locking**: Customers can create bookings only with `status == 'Pending'` and 4 uploaded photos. Customers can only cancel their own `'Pending'` or `'Approved'` bookings (cannot self-mark `'Completed'` or edit price/points). Once a booking reaches `'Completed'` or `'Cancelled'`, non-admin updates are strictly rejected.
6. **Email Verification & Admin Bootstrap**: Standard writes require `request.auth.token.email_verified == true` or verified admin membership (`exists(/databases/$(database)/documents/admins/$(request.auth.uid))`). Email-based admin checks always enforce `request.auth.token.email_verified == true`.
7. **Server Timestamps & Bounded Strings/Arrays**: All `createdAt` and `updatedAt` fields must equal `request.time`; `createdAt` is immutable. All IDs match `^[a-zA-Z0-9_-]+$` and max 128 chars.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **UID Spoofing on User Create**: `users/otherUid` with `{ uid: "otherUid", ... }` while signed in as `attackerUid`.
2. **Self-Inflation of Points on Register**: `users/attackerUid` with `{ points: 99999, earned: 99999 }`.
3. **Shadow Field Injection on Profile Update**: `users/attackerUid` adding `{ isAdmin: true, role: "admin" }`.
4. **Non-Owner PII Read**: Signed in as `userA`, reading `users/userB` or `bookings/bookingOfUserB`.
5. **Blanket List Query on Bookings**: Non-admin running `collection('bookings')` without `where('uid', '==', auth.uid)`.
6. **Self-Completing Booking**: Customer updating `bookings/{id}` from `Pending` to `Completed` to farm points.
7. **Mutating Terminal Booking**: Customer updating `bookings/{id}` when `existing().status == 'Completed'`.
8. **Orphaned Booking Without Slot Mirror**: Creating `bookings/{id}` without atomic batch write to `bookedSlots/{id}`.
9. **Spoofed Client Timestamp**: Creating `bookings/{id}` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
10. **ID Poisoning**: Creating `bookings/<2000-char-id>` or `bookings/invalid$id`.
11. **Missing Mandatory Photos**: Creating `bookings/{id}` with `photos: []` or non-string entries.
12. **Privilege Escalation via Admins Collection**: Non-admin creating `/admins/attackerUid`.
