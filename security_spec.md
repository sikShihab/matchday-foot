# MatchDay Firestore Security Spec

## Data Invariants
1. **User Profile Ownership & Role Integrity**: A user document under `/users/{userId}` can only be created or read by `userId == request.auth.uid` or the verified admin (`ikshihab2002@gmail.com` with `email_verified == true`). Non-admin users cannot create a profile with `role: "admin"` and cannot update `role`, `uid`, `email`, or `createdAt`.
2. **Match Session Governance**: Only the verified admin can create, update, or delete `/matches/{matchId}` documents. Signed-in users can list and inspect valid match documents (`status in ['open', 'hold', 'closed']`).
3. **Booking Relational Sync ("Master Gate")**: A booking under `/matches/{matchId}/bookings/{bookingId}` cannot exist without an existing parent match `/matches/{matchId}`. Players can only create/update/delete their own booking (`bookingId == request.auth.uid` and `userId == request.auth.uid`) while the parent match has `status == 'open'`, holding between `1` and `4` slots, with `On-spot` bookings strictly constrained to `paymentStatus == 'due'` and `paidAmount == 0`.
4. **Admin Roster & Payment Control**: Verified admin can create manual bookings (`manualEntry == true`), update payment status/totals and roster entries, or delete any booking.
5. **Announcements**: Signed-in users can read announcements; only verified admin can create, edit, or delete them.
6. **Immutable Audit Trail**: Signed-in users can append `/activityLogs/{logId}` only with `actorUserId == request.auth.uid` and `createdAt == request.time`. Only verified admin can read logs; no user may update or delete logs.

## The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Assigned Admin Role**: `users/{uid}` create with `{ uid, name: "Attacker", email: "x@y.com", role: "admin", createdAt: serverTimestamp() }` by a non-admin user.
2. **Profile Role Escalation Update**: `users/{uid}` update changing `role` from `"player"` to `"admin"`.
3. **Cross-User PII Read**: Non-admin user reading `/users/{otherUid}`.
4. **Unverified Admin Spoof**: Token with `email: "ikshihab2002@gmail.com"` and `email_verified: false` creating a match or reading `/activityLogs`.
5. **Orphan Booking**: Player creating `/matches/nonexistent-match-id/bookings/{uid}` when parent match does not exist.
6. **Booking Closed/Held Match**: Player creating a booking on a match whose parent `status` is `"closed"` or `"hold"`.
7. **Slot Limit Bypass**: Player creating a booking with `slots: 10` (exceeds max `4`).
8. **On-Spot Payment Spoofing**: Player creating an `On-spot` booking with `paymentStatus: "paid"` and `paidAmount: 0` or `dueAmount: 0`.
9. **Identity Spoofing on Booking**: Player A writing `/matches/{matchId}/bookings/{playerB_uid}` or setting `userId: playerB_uid`.
10. **Shadow Ghost Field Injection**: Player adding `isAdminOverride: true` to a booking or profile document.
11. **Timestamp Forgery**: Client writing `createdAt` or `updatedAt` to a backdated timestamp instead of `request.time`.
12. **Audit Log Tampering / Forgery**: Player updating/deleting an `/activityLogs/{logId}` entry or creating a log with `actorUserId != request.auth.uid`.
