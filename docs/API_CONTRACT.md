# Convene REST API Contract

Bu doküman **Frontend (React + TypeScript)** ve **Backend (Java Spring Boot + MySQL)** ekiplerinin birbirini beklemeden paralel çalışabilmesi için ortak sözleşmedir.

- **Base URL:** `http://localhost:8080/api`
- **Frontend Mock Modu:** `frontend/.env` içinde `VITE_USE_MOCK=true` (varsayılan) iken tüm `frontend/src/api/*.ts` fonksiyonları mock veri döndürür. Backend endpoint'leri hazır oldukça `VITE_USE_MOCK=false` yapılarak canlı API'ye geçilir.
- **Veritabanı Referansı:** `db/01_schema.sql`, `db/02_views.sql`, `db/03_triggers.sql`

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

## 2. Conferences (`/api/conferences`)

| Method | Endpoint | Açıklama | İlgili Tablolar / View'lar |
|---|---|---|---|
| `GET` | `/api/conferences/open` | Başvuru süresi devam eden konferansları listeler | `OpenConferences` (View) |
| `GET` | `/api/conferences/chair` | Giriş yapan Chair'ın yönettiği konferanslar | `Conference`, `Chair` |
| `GET` | `/api/conferences/reviewer` | Giriş yapan Reviewer'ın PC üyesi olduğu konferanslar | `Conference`, `Serves_On` |
| `POST` | `/api/conferences` | Yeni konferans + track listesi oluşturur | `Conference`, `Track` |
| `GET` | `/api/conferences/{conferenceId}/papers` | Konferansa gönderilen makaleler ve skor özetleri | `Paper`, `Track`, `PaperScoreSummary` (View) |

---

## 3. Papers — Author (`/api/papers`)

İstek yapan kullanıcı, login tamamlanana kadar `X-User-Id` header'ından alınır. Kullanıcı yalnızca yazarı olduğu makaleleri görür; diğerleri için `404` döner.

| Method | Endpoint | Açıklama | İlgili Tablolar / View'lar / Trigger'lar |
|---|---|---|---|
| `GET` | `/api/papers/open-conferences` | Açık konferanslar, track'leri (`trackId` ile) ve kullanıcının kota kullanımı | `OpenConferences` (View), `Track`, `Writes` |
| `GET` | `/api/papers/submission-context` | Gönderim penceresinin başlığı: konferans, track, kalan süre, kota (`?trackId=`) | `Track`, `Conference`, `Writes` |
| `GET` | `/api/papers/co-authors` | Ortak yazarı e-posta ile bulur, kayıtlı değilse `404` (`?email=`) | `User` |
| `GET` | `/api/papers/mine` | Yazarın kendi makaleleri ve versiyon/camera-ready yetkileri | `AuthorPaperStatus` (View) |
| `POST` | `/api/papers` | Yeni makale gönderimi (`multipart/form-data`: `metadata` JSON + PDF `file`) | `Paper`, `PaperKeyword`, `PaperVersion`, `Writes` · Trigger: `check_paper_submission`, `check_author_quota` (maks 5 makale/konferans) |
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
| `GET` | `/api/sponsorships/packages` | Paket kataloğu ve kalan kontenjan (`?conferenceId=`) | `PackageCatalog` (View) |
| `POST` | `/api/sponsorships/packages` | Chair yeni sponsorluk paketi tanımlar | `Sponsorship_Package`, `Benefit`, `Includes` |
| `GET` | `/api/sponsorships` | Sponsorluk başvuruları (`?conferenceId=`) | `SponsorshipOverview` (View) |
| `POST` | `/api/sponsorships` | Sponsor başvuru oluşturur (`preferredTracks` dahil) | `Sponsorship`, `SponsorshipPreferredTrack` · Trigger: `check_sponsorship_application` |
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

## Hata Yanıt Formatı

[GlobalExceptionHandler.java](file:///Users/arda/Desktop/convene/backend/src/main/java/com/convene/core/GlobalExceptionHandler.java) üzerinden tüm hataların aşağıdaki JSON formatında dönmesi beklenir:

```json
{
  "error": "BAD_REQUEST",
  "message": "Reviewer has a declared conflict of interest with this paper."
}
```
