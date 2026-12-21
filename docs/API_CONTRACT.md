# Convene REST API Contract

Bu doküman **Frontend (React + TypeScript)** ve **Backend (Java Spring Boot + MySQL)** ekiplerinin birbirini beklemeden paralel çalışabilmesi için ortak sözleşmedir.

- **Base URL:** `http://localhost:8080/api`
- **Frontend mocks** — Paper and Sponsorship use live APIs by default. VITE_USE_PAPER_MOCK=true enables paper demos. VITE_USE_MOCK controls unmerged Chair and Reviewer features.
- **Veritabanı Referansı:** `db/01_schema.sql`, `db/02_views.sql`, `db/03_triggers.sql`, `db/04_password_reset.sql`, `db/05_conference_management.sql`

---

## Ekip Modül Sahipliği

| Modül | Frontend Sayfaları | Frontend API Servisi | Backend Paketi (`com.convene.*`) | Ana DB Tabloları / View'ları |
|---|---|---|---|---|
| **Auth** | `pages/auth/*` | `src/api/authApi.ts` | `auth/` | `User`, `UserPhoneNumber`, `Author`, `Reviewer`, `Chair`, `Admin`, `Sponsor`, `SponsorEmail`, `SponsorPhoneNumber` |
| **Conference** | `pages/chair/CreateConference.tsx`, `pages/dashboard/*`, `pages/author/BrowseConferences.tsx` | `src/api/conferenceApi.ts` | `conference/` | `Conference`, `Track`, `OpenConferences` |
| **Author / Paper** | `pages/author/*` | `src/api/paperApi.ts` | `paper/` | `Paper`, `PaperKeyword`, `PaperVersion`, `Writes`, `AuthorPaperStatus`, `AuthorVisibleReviews` |
| **Reviewer** | `pages/reviewer/*` | `src/api/reviewerApi.ts` | `review/` | `Bids`, `DeclaresConflict`, `Serves_On`, `Assigned`, `Review`, `ReviewDraft`, `ReviewerConflicts` |
| **Chair Operations** | `pages/chair/{PaperAssignment,AcceptanceDecisions,SessionSchedule,AwardManagement}.tsx` | `src/api/chairApi.ts` | `chair/` | `Assigned`, `PaperScoreSummary`, `ReviewerWorkload`, `ReviewerSuggestions`, `Venue`, `Session`, `Award`, `Funds` |
| **Sponsorship** | `pages/sponsor/*`, `pages/chair/SponsorshipManagement.tsx` | `src/api/sponsorshipApi.ts` | `sponsorship/` | `Sponsorship_Package`, `Benefit`, `Includes`, `Sponsorship`, `SponsorshipPreferredTrack`, `PackageCatalog`, `SponsorshipOverview` |
| **Admin** | `pages/admin/*` | `src/api/adminApi.ts` | `admin/` | `User`, `Admin`, `Report` |

---

## 1. Auth (`/api/auth`)

| Method | Endpoint | Açıklama | İlgili Tablolar |
|---|---|---|---|
| `POST` | `/api/auth/login` | Akademik kullanıcı, admin veya sponsor girişi (`{ email, password, accountType }`) | `User`, `Sponsor`, `SponsorEmail` |
| `POST` | `/api/auth/register` | Yeni akademik hesap oluşturur (telefon numaraları dahil) | `User`, `UserPhoneNumber`, `Author` |
| `POST` | `/api/auth/register/sponsor` | Yeni kurumsal sponsor hesabı oluşturur | `Sponsor`, `SponsorEmail`, `SponsorPhoneNumber` |
| `POST` | `/api/auth/forgot-password` | Şifre sıfırlama isteği (`{ email }`) | `User` |
| `POST` | `/api/auth/logout` | Oturumu kapatır | — |
| `GET` | `/api/auth/me` | Aktif oturum bilgisini döndürür | `User` / `Sponsor` |

---

### Shared authentication contract

Authentication always calls Spring Boot, even when feature mocks are enabled.
Use the shared Axios client with credentials and `X-Requested-With: XMLHttpRequest` on writes.
Sessions use an HttpOnly cookie with a 30-minute idle timeout. No bearer token is needed.
`GET /api/auth/me` returns an empty body for a guest. Login and session responses include
`accountType` and either `user` (with numeric `user_id` and `roles`) or `sponsor` (numeric `sponsor_id` and `name`).

Academic registration returns HTTP 201 and a user with the Author role. Sign in separately.
Use the following body with a password of 8–128 characters.

```json
{"name":{"first_name":"Ada","last_name":"Example"},"email":"ada@example.test",
 "password":"example-only","phone_numbers":["+905550000000"],"affiliation":"Bilkent",
 "title":"Dr.","address":{"country":"TR","city":"Ankara","zip_code":"06800"}}
```

Inject `AccessControl` in Spring services. Use `requireRole(Role.Author)`, `requireSponsor()`,
`requireChair(conferenceId)` or `requireReviewer(conferenceId)` for the verified caller ID.
Check paper ownership and assignment separately. Admin routes require both the Admin row and
`User.is_admin`. `POST /api/auth/register/sponsor` accepts `name`, `organization_type`, `password`
and arrays `email` and `phone_number`. It returns the sponsor ID and name (201).
Any registered email can be used for sponsor login. Apply `db/06_sponsor_email.sql` once
to older volumes after resolving any duplicate corporate addresses.

Academic recovery uses `POST /api/auth/forgot-password` with email, followed by
`POST /api/auth/reset-password` with token and password. Configure Spring SMTP
(`SPRING_MAIL_HOST`, port, credentials and TLS as needed), `CONVENE_MAIL_FROM`, and
`CONVENE_FRONTEND_URL` (default http://localhost:5173). Unconfigured recovery returns 503.

### Local verification (PowerShell from repo root)

Run `docker compose up -d` and wait for MySQL. New volumes load the SQL scripts automatically.
For an existing database apply each missing migration once, in order. Use MySQL 8.0.23+ (invisible columns).

```powershell
Get-Content db/04_password_reset.sql | docker compose exec -T mysql sh -c 'mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"'
Get-Content db/05_conference_management.sql | docker compose exec -T mysql sh -c 'mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"'
```

Optionally run the same command with `db/dev/seed.sql` on a fresh local database only.
Use `chair@example.test` or `reviewer@example.test` in academic mode, or `admin@example.test`
in admin mode. Local fixture password is `Convene-local-2026!`. The seed is never loaded automatically. For an existing local database use `db/dev/admin.sql` instead of the full seed to add only the demo admin. Existing accounts are left untouched.

Run `.\mvnw.cmd test` then `.\mvnw.cmd spring-boot:run` in backend with JDK 25.
In frontend run `npm ci` then `npm run dev`. Verify `GET /api/health` returns 34 tables.
The integration tests run against the configured MySQL database and roll back their writes.

## 2. Conferences (`/api/conferences`)

| Method | Endpoint | Açıklama | İlgili Tablolar / View'lar |
|---|---|---|---|
| `GET` | `/api/conferences/open` | Başvuru süresi devam eden konferansları listeler | `OpenConferences` (View) |
| `GET` | `/api/conferences/chair` | Giriş yapan Chair'ın yönettiği konferanslar | `Conference`, `Chair` |
| `GET` | `/api/conferences/reviewer` | Giriş yapan Reviewer'ın PC üyesi olduğu konferanslar | `Conference`, `Serves_On` |
| `POST` | `/api/conferences` | Yeni konferans + track listesi oluşturur | `Conference`, `Track` |


---

### Conference workflow

The full development stack applies db/10_conference_settings.sql to existing volumes before
starting the backend. From the repository root run:

    docker compose -f compose.dev.yaml up -d

New MySQL volumes initialize automatically. For a standalone backend with an existing MySQL
volume initialized through 09, apply the migration once before restarting the backend:

    docker compose exec -T mysql sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" < /docker-entrypoint-initdb.d/10_conference_settings.sql'

Legacy conferences retain their membership, default to five papers per author and reviewer,
and have no camera-ready cutoff or custom criteria until configured. New requests require
positive limits, unique nonblank criteria, and submission < review < camera-ready < start (UTC).

Auth, conference management and admin always use the backend. Academic sessions carry academic
roles only. Choose Admin at sign-in for administrator permissions. Switch roles in the navbar
for the seeded chair and reviewer.

1. An admin can create areas. A chair gets options via GET /api/conferences/areas and GET /api/conferences/reviewers.
2. POST /api/conferences uses future UTC deadlines without an offset. The session identifies
   the chair. Conference, tracks, criteria and pending invitations are committed together. Optional areaId references
   a research area and reviewerIds references existing reviewers.

```json
{"name":"Systems 2030","locationCity":"Ankara","locationCountry":"TR",
 "startDate":"2030-06-01","endDate":"2030-06-03",
 "submissionDeadline":"2030-02-01T12:00","reviewDeadline":"2030-04-01T12:00",
 "cameraReadyDeadline":"2030-05-15T12:00","maxSubmissionsPerAuthor":5,"maxPapersPerReviewer":5,
 "reviewCriteria":["Originality","Clarity"],
 "registrationDeadline":"2030-05-01T12:00","tracks":[{"name":"Storage","description":"Storage engines"}],
 "reviewerIds":[]}
```

3. Approve as admin. Only approved conferences before the cutoff appear in OpenConferences.
   GET /api/conferences/invitations lists pending invitations for the session reviewer until the review deadline.
   PATCH /api/conferences/{id}/invitation accepts {"decision":"Accepted"} or {"decision":"Declined"}.
   Only acceptance creates a Serves_On membership. Repeat responses return 409.
   Conference summaries return reviewCriteria as [{criterionId,name}] and both limits.
4. Responses include numeric conferenceId, chairId and tracks[{trackId,name,description,submissions}].
   Use activeChairId or activeReviewerId from ConferenceContext for API calls.
5. GET /api/conferences/author?email=... looks up an author by exact registered email.
   Submission passes conferenceId and trackId to the paper module, which handles PDF storage.

## 3. Papers — Author (`/api/papers`)

İstek yapan kullanıcı oturumdan (`/api/auth/login`) alınır ve `Author` rolüne sahip olmalıdır. Kullanıcı yalnızca yazarı olduğu makaleleri görür; diğerleri için `404` döner. Açık konferans listesi `GET /api/conferences/open`, ortak yazar araması `GET /api/conferences/author` üzerindendir.

| Method | Endpoint | Açıklama | İlgili Tablolar / View'lar / Trigger'lar |
|---|---|---|---|
| `GET` | `/api/papers/mine` | Yazarın kendi makaleleri ve versiyon/camera-ready yetkileri | `AuthorPaperStatus` (View) |
| `POST` | `/api/papers` | Yeni makale gönderimi (`multipart/form-data`: `metadata` JSON + PDF `file`) | `Paper`, `PaperKeyword`, `PaperVersion`, `Writes` · Trigger: `check_paper_submission`, `require_published_conference`, `check_author_quota` (maks 5 makale/konferans) |
| `GET` | `/api/papers/{paperId}/versions` | Versiyon arşivi: numara, yükleme tarihi, not | `PaperVersion` |
| `POST` | `/api/papers/{paperId}/versions` | Revizyon veya camera-ready PDF yükler (`multipart/form-data`: `file`, `revisionNote`) | `PaperVersion` · Trigger: `check_version_upload` |
| `GET` | `/api/papers/{paperId}/versions/{versionNo}/file` | PDF indirir; yazarlar, karar veren chair ve atanmış hakemler erişebilir | `PaperVersion`, `Writes`, `Assigned` |
| `GET` | `/api/papers/{paperId}/reviews` | Karar sonrası anonimleştirilmiş hakem değerlendirmeleri, karardan önce `409` | `AuthorVisibleReviews` (View), `PaperScoreSummary` (View) |

`POST /api/papers` için `metadata` (`authorIds` yazar sırasındadır ve gönderen kullanıcıyı içermelidir):

```json
{
  "trackId": 1,
  "title": "Adaptive Indexing for Streaming Data",
  "abstractText": "...",
  "keywords": ["indexing", "streams"],
  "authorIds": [101, 102]
}
```

PDF en fazla 20 MB olabilir (`413`). Deadline, kota ve versiyon trigger'larının reddettiği istekler `409` döner. Kabul edilen makaleye yüklenen versiyonun `revision_note` alanı `Camera-ready version` ile başlar.

---

## 4. Bidding, COI & Reviews — Reviewer (`/api/papers`, `/api/conferences`)

| Method | Endpoint | Açıklama | İlgili Tablolar / View'lar / Trigger'lar |
|---|---|---|---|
| `PUT` | `/api/papers/{paperId}/bids` | Tercih gönder/güncelle (`{ preference: 0 \| 1 \| 2 }`) | `Bids` · Trigger: `check_bid_eligibility` |
| `POST` | `/api/papers/{paperId}/conflicts` | Çıkar çatışması (COI) bildir (`{ reason }`) | `DeclaresConflict`, `ReviewerConflicts` (View) |
| `DELETE` | `/api/papers/{paperId}/conflicts` | Bildirilen COI kaydını kaldırır | `DeclaresConflict` |
| `GET` | `/api/conferences/{conferenceId}/reviewer/assignments` | Hakeme atanan makaleler ve taslak/tamamlanma durumu | `Assigned`, `Review`, `ReviewDraft` |
| `PUT` | `/api/papers/{paperId}/reviews/draft` | Değerlendirme taslağını kaydeder | `ReviewDraft` |
| `POST` | `/api/papers/{paperId}/reviews` | Kesin hakem değerlendirmesini gönderir (1–5 skorlar) | `Review` · Trigger: `check_review_deadline` |

---

## 5. Chair Operations (`/api/papers`, `/api/conferences`, `/api/awards`)

| Method | Endpoint | Açıklama | İlgili Tablolar / View'lar / Trigger'lar |
|---|---|---|---|
| `GET` | `/api/conferences/{conferenceId}/reviewer-suggestions` | Çakışmasız, yük limiti altında (<5) önerilen hakemler | `ReviewerSuggestions` (View), `ReviewerWorkload` (View) |
| `POST` | `/api/papers/{paperId}/assignments` | Makaleye hakem ata (`{ reviewerId }`) | `Assigned` · Trigger: `check_assignment` |
| `DELETE` | `/api/papers/{paperId}/assignments/{reviewerId}` | Hakem atamasını kaldırır | `Assigned` |
| `PATCH` | `/api/papers/{paperId}/decision` | Kabul / ret kararı (`{ status: "Accepted" \| "Rejected" \| "Under Review" }`) | `Paper` (`status`, `decision_chair_id`, `decision_date`) |
| `GET` | `/api/conferences/{conferenceId}/sessions` | Konferans oturumları, salonlar ve atanmış makaleler | `Session`, `Venue`, `Paper` |
| `POST` | `/api/conferences/{conferenceId}/sessions` | Yeni oturum oluşturur | `Session`, `Venue` |
| `PATCH` | `/api/papers/{paperId}/session` | Kabul edilen makaleyi oturuma atar (`{ sessionId }`) | `Paper` (`session_id`) |
| `POST` | `/api/awards` | Track ödülü oluşturur ve sponsor fonlamasını bağlar | `Award`, `Funds` · Trigger: `check_award_per_track` |

---

## 6. Sponsorships (`/api/sponsorships`)

| Method | Endpoint | Açıklama | İlgili Tablolar / View'lar / Trigger'lar |
|---|---|---|---|
| `GET` | `/api/conferences/sponsorable` | Approved conferences through their end date, including tracks and conferences without packages | `Conference`, `Track` |
| `GET` | `/api/sponsors/me` | Signed-in sponsor's profile and contact addresses | Sponsor session |
| `DELETE` | `/api/sponsorships/mine/{sponsorshipId}` | Withdraw an owned pending application. Only one pending offer per sponsor and conference is allowed across packages. | Sponsor session |
| `GET` | `/api/sponsorships/mine` | Signed-in sponsor's summary and application history | `SponsorshipOverview` |
| `GET` | `/api/sponsorships/packages/{packageId}/tracks` | Package tracks and naming-rights availability | `Track`, `SponsorshipOverview` |
| `POST` | `/api/sponsorships/conferences/{conferenceId}/offers` | Submit a positive offer when no package exists. Creates a General package on first submission. Same fields as a package application except packageId. | Sponsor session, `Sponsorship_Package`, `Sponsorship` |
| `GET` | `/api/sponsorships/packages` | Paket kataloğu ve kalan kontenjan (`?conferenceId=`) | `PackageCatalog` (View) |
| `POST` | `/api/sponsorships/packages` | Chair yeni sponsorluk paketi tanımlar | `Sponsorship_Package`, `Benefit`, `Includes` |
| `GET` | `/api/sponsorships` | Sponsorluk başvuruları (`?conferenceId=`) | `SponsorshipOverview` (View) |
| `POST` | `/api/sponsorships` | Sponsor başvuru oluşturur (`preferredTrackIds` dahil) | `Sponsorship`, `SponsorshipPreferredTrack` · Trigger: `check_sponsorship_application` |
| `PATCH` | `/api/sponsorships/{sponsorshipId}/status` | Chair onay/red + track ataması (`{ status, assignedTrackId }`) | `Sponsorship` · Trigger: `check_sponsorship_approval` |

---

## 7. Admin (`/api/admin`)

| Method | Endpoint | Açıklama | İlgili Tablolar |
|---|---|---|---|
| `GET` | `/api/admin/users` | Tüm kullanıcıları listeler | `User`, `UserPhoneNumber` |
| `DELETE` | `/api/admin/users/{userId}` | Kullanıcı siler | `User` |
| `PATCH` | `/api/admin/users/{userId}/admin` | Admin yetkisini aç/kapat (`{ isAdmin }`) | `User`, `Admin` |
| `GET` | `/api/admin/reports/conferences/{conferenceId}` | Konferans istatistik raporu | `Report`, `PaperScoreSummary`, `SponsorshipOverview` |
| `POST` | `/api/admin/reports/conferences/{conferenceId}` | Konferans için yeni rapor kaydı üretir | `Report` |

---

### Administration and statistics

| Method | Endpoint | Behavior |
|---|---|---|
| PUT | `/api/admin/users/{id}/roles/{role}` | Grant Chair or Reviewer |
| GET, POST | `/api/admin/areas` | List activity counts or add an area with name and description |
| DELETE | `/api/admin/areas/{id}` | Delete an unused research area; reject if linked to a conference |
| GET | `/api/admin/conferences` | List all conferences and approval status |
| POST | `/api/admin/conferences` | Create and approve a conference using `{chairId, conference}`, where conference is the existing create payload |
| DELETE | `/api/admin/conferences/{id}` | Delete a conference and its tracks, reviewer memberships and generated report; reject if linked data would be lost |
| PATCH | `/api/admin/conferences/{id}` | Set pending status to Approved or Rejected using the status field |
| GET | `/api/admin/reports/conferences` | Live statistics across all conferences |

The per-conference GET returns live statistics with last-generation metadata. POST inserts or
refreshes one Report row per conference. Generate twice to verify the same ID. The schema stores
generation metadata only. Acceptance rate is accepted papers divided by all submissions.
Workload includes committee members with zero assignments. Turnaround excludes assignments
with no recorded start time. Author counts include coauthors. Foreign keys protect existing
reports and conference ownership when deleting users or revoking admin access.

## Hata Yanıt Formatı

[GlobalExceptionHandler.java](../backend/src/main/java/com/convene/core/GlobalExceptionHandler.java) üzerinden tüm hataların aşağıdaki JSON formatında dönmesi beklenir:

```json
{
  "error": "BAD_REQUEST",
  "message": "Reviewer has a declared conflict of interest with this paper."
}
```
