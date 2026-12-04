# User Flows – Portfolio cá nhân

Đầu vào: `ideation/intent-capture/intent-statement.md` (người dùng, tiêu chí thành công), `ideation/scope-definition/scope-document.md` (value stream), `ideation/scope-definition/intent-backlog.md`, `wireframes.md`, `rough-mockups-questions.md`.

## Luồng chính (value stream)

```mermaid
flowchart LR
    A["Chủ site sửa nội dung song ngữ trong admin"] --> B["Lưu: trang public cập nhật trong 10 giây"]
    B --> C["Gửi CV kèm link UTM theo công ty"]
    C --> D["Recruiter / Tech lead mở link"]
    D --> E["Đọc case study, CV, blog"]
    E --> F["Tải CV PDF"]
    E --> G["Gửi tin nhắn liên hệ"]
    D --> H["Dashboard ghi nhận công ty, lượt xem, lượt tải"]
```

<!-- Text fallback: Chủ site sửa nội dung song ngữ trong admin và lưu, trang public cập nhật trong 10 giây; chủ site gửi CV kèm link UTM theo công ty; recruiter hoặc tech lead mở link, đọc case study, CV, blog, có thể tải CV PDF hoặc gửi tin nhắn; dashboard ghi nhận công ty, lượt xem, lượt tải. -->

## F1. Recruiter xem nhanh và tải CV

```
Flow: Xem nhanh CV
Persona: Recruiter / HR
Trigger: Mở link UTM gửi kèm CV (vd. ?utm_source=cv&utm_campaign=<cong-ty>)
Steps:
  1. Trang chu (ngon ngu mac dinh EN) -> doc Hero -> thay nut Tai CV PDF
  2. (Tuy chon) bam [EN|VI] -> trang chu tieng Viet o /vi
  3. Bam Tai CV PDF -> tai ban theo ngon ngu dang xem
Success outcome: Co file CV PDF dung ngon ngu trong 1 click tu trang chu
Error paths:
  - Vuot gioi han tai theo IP -> thong bao thu lai sau -> doi roi tai lai
  - Tao PDF loi -> thong bao loi -> bam tai lai
```

## F2. Tech lead đọc case study

```
Flow: Danh gia nang luc qua case study
Persona: Tech lead / CTO
Trigger: Mo link tu CV hoac LinkedIn
Steps:
  1. Trang chu -> khoi Du an noi bat -> bam mot case study
  2. Chi tiet du an -> doc boi canh, quy mo, so do, trade-off, ket qua
  3. Quay lai trang chu -> khoi "Site nay la he thong production" -> doc case study ve chinh site
  4. (Tuy chon) Blog -> doc bai ky thuat
Success outcome: Thay so lieu, kien truc va trade-off cua it nhat mot du an
Error paths:
  - Slug khong ton tai -> trang 404 song ngu -> link ve danh sach du an
```

## F3. Gửi tin nhắn liên hệ

```
Flow: Lien he
Persona: Recruiter hoac Tech lead
Trigger: Bam [Lien he] o Hero hoac footer
Steps:
  1. Trang Contact -> dien Ten, Email, Noi dung
  2. Turnstile xac minh -> bam Gui
  3. He thong luu tin nhan vao inbox admin -> hien thong bao cam on tai cho
Success outcome: Tin nhan nam trong inbox admin
Error paths:
  - Thieu/sai truong -> loi duoi o, giu noi dung -> sua va gui lai
  - Turnstile khong qua -> thong bao -> thu lai
  - Vuot rate limit -> thong bao thu lai sau
  - Bam Gui hai lan -> chi mot tin nhan duoc tao
```

## F4. Chủ site sửa và xuất bản case study

```
Flow: Cap nhat noi dung
Persona: Chu site
Trigger: Muon them hoac sua case study
Steps:
  1. Mo portfolio-admin -> Cloudflare Access -> dang nhap -> ma 2FA -> Dashboard
  2. Du an -> [+ Tao moi] hoac chon du an
  3. Dien tab English va tab Tieng Viet, xem preview, chon anh bia tu Media
  4. Bam Xuat ban -> thong bao da luu
  5. Mo trang public -> noi dung moi hien trong 10 giay
Success outcome: Case study moi hien tren ca / va /vi khong can deploy
Error paths:
  - Mot tab chua dien du -> nut Xuat ban bi chan, tab co dau ! -> dien not
  - Luu loi -> giu noi dung, hien loi -> Thu lai
  - Roi trang khi chua luu -> hoi xac nhan
  - Sai mat khau nhieu lan -> khoa tam -> doi roi dang nhap lai
```

## F5. Chủ site xem công ty nào đã mở portfolio

```
Flow: Theo doi UTM
Persona: Chu site
Trigger: Da gui CV kem link UTM cho cac cong ty
Steps:
  1. Admin -> Dashboard
  2. Bang UTM theo cong ty -> xem cong ty, lan mo dau, so lan xem, da tai CV chua
Success outcome: Biet cong ty nao da mo link va co tai CV hay khong
Error paths:
  - Chua co du lieu -> "Chua co luot truy cap"
  - Nguon so lieu loi -> giu so cu kem thoi diem cap nhat va canh bao
```

## F6. Chủ site xử lý tin nhắn

```
Flow: Inbox
Persona: Chu site
Trigger: Thay so tin nhan chua doc tren sidebar
Steps:
  1. Tin nhan -> chon tin -> doc (tu danh dau da doc)
  2. Tra loi qua email ca nhan, hoac xoa neu la spam (co xac nhan)
Success outcome: Inbox khong con tin chua doc
Error paths:
  - Xoa nham -> hop xac nhan neu ten nguoi gui truoc khi xoa
```

## Assumptions & Open Questions

- Email báo tin nhắn mới để sau ra mắt (scope-document), nên ở bản đầu chủ site phải tự vào admin để thấy tin nhắn mới (F6).
