---
name: Kiến trúc sư UI/UX Modern SaaS (Data Bridge Style with Dark Glassmorphism)
description: Hướng dẫn xây dựng và duy trì giao diện Dark Theme Glassmorphism kết hợp Vanta.js/Video Background sinh động và hỗ trợ song ngữ.
---

### Tên Skill: Kiến trúc sư UI/UX Modern SaaS (Data Bridge Style with Dark Glassmorphism)

**Mô tả:** 
Skill này chịu trách nhiệm xây dựng giao diện kết hợp giữa Video/Canvas Background sinh động (Vanta.js) và phong cách thiết kế Modern SaaS Dark-Mode Glassmorphism. Yêu cầu đảm bảo độ tương phản cao giữa text sáng màu và nền tối, sử dụng kính mờ (backdrop-blur) tinh tế cùng hiệu ứng ánh sáng gradient cao cấp.

#### 1. Quy tắc Quản lý Background & Canvas
*   **Background:** Sử dụng Vanta.js net-effect canvas hoặc video background tối làm nền dưới (`#0b1326`) để ngăn chặn việc bị lộ các cạnh trắng khi người dùng thực hiện thu phóng (zoom out).
*   **Dark Overlay & Glassmorphism:** Các khối giao diện, card và bảng điều khiển phải sử dụng nền kính mờ tối màu (`background: rgba(15, 23, 42, 0.6)`) kèm lớp phủ `backdrop-filter: blur(12px)`.
*   Độ dày viền (border): Sử dụng các viền siêu mảnh, trong suốt (`border: 1px solid rgba(255, 255, 255, 0.1)`) để tăng hiệu ứng chiều sâu 3D trên nền tối.

#### 2. Hệ thống Typography Cốt lõi (Data Bridge Dark Theme)
*   **Font Families:** Sử dụng phông chữ **Inter** đồng nhất trên toàn bộ website để tạo sự tinh gọn, chuyên nghiệp và dễ đọc.
*   **Màu sắc Text:** 
    *   Text chính (Headline/Active): Màu trắng sáng (`#ffffff` hoặc `#e7efff`).
    *   Text phụ (Labels/Descriptions): Màu xanh nhạt/xám mờ (`#9fb0cf` hoặc `#c4d0ea`).
    *   Text mờ (Muted/Disabled): Màu xanh xám tối (`rgba(255, 255, 255, 0.4)` hoặc `#64748b`).
*   **Headline & Tracking:** Font-size lớn (64px+), font-weight siêu đậm (800), khoảng cách chữ hẹp (`letter-spacing: -2px`) và line-height chặt chẽ (`1.1`).

#### 3. Quy tắc Layout & Khoảng cách
*   **Floating Navbar:** Thanh điều hướng không kéo dài toàn màn hình (full-width) mà là dạng **Floating Pill** (bo tròn `9999px`), có nền tối kính mờ `rgba(15, 23, 42, 0.8)` và border mảnh.
*   **Bilingual Toggle:** NavBar tích hợp nút chuyển đổi ngôn ngữ song ngữ (`🌐 VI / EN`) với hiệu ứng hover gradient nhẹ và lưu trạng thái vào `localStorage`.
*   **Bố cục Hero Content:** Căn giữa, giới hạn `max-width: 1000px`. Các thẻ Badge (Huy hiệu) dùng nền tối mờ và viền phát sáng nhẹ.

#### 4. Quy tắc UI/UX & Component (Chatbox / Search Box)
*   **Multiline Textarea Input (Search Box):**
    *   Không sử dụng thẻ `<input type="text">` cho khung nhập câu hỏi để tránh lỗi tràn chữ khi nhập câu hỏi dài.
    *   Thay thế hoàn toàn bằng thẻ `<textarea>` tự động co giãn chiều cao theo nội dung (`min-height: 40px`, `max-height: 160px`).
    *   Thiết lập thuộc tính `word-break: break-word; white-space: pre-wrap;` kết hợp ẩn thanh cuộn bằng `scrollbar-width: none` và `::-webkit-scrollbar { display: none; }`.
    *   Phím tắt: Bấm `Enter` để thực hiện gửi câu hỏi, bấm `Shift + Enter` để xuống dòng trong textarea.
*   **Hệ thống Nút bấm:**
    *   *Primary Action:* Nút bấm chính (Submit, Login) sử dụng gradient màu xanh dương nổi bật (`#2563eb` tới `#4f46e5`), có bóng đổ phát sáng nhẹ (glow shadow).
    *   *Secondary Action (Nút đổi ngôn ngữ):* Viền mờ (`1px solid rgba(255, 255, 255, 0.12)`), nền trong suốt (`rgba(255, 255, 255, 0.05)`), chữ in hoa, hover phát sáng và co giãn scale nhẹ (`0.96` khi active).

#### 5. Cấu trúc Song ngữ & Dịch tự động
*   Sử dụng `LanguageContext` để quản lý trạng thái ngôn ngữ toàn cục.
*   Tất cả văn bản hiển thị trên UI (NavBar, Hero, Login, Footer) phải được xuất ra qua hàm dịch `t('key')`.
*   **Đồng bộ đầu ra của AI:** Khi thực hiện gửi câu hỏi (`askQuestion`), tự động đính kèm `prompt_lang_hint` ẩn vào câu hỏi (Ví dụ: `(Vui lòng giải thích và trả lời bằng Tiếng Việt)` hoặc `(Please explain and respond in English)`) để AI trả lời đúng ngôn ngữ mà người dùng đang chọn trên giao diện.

#### 6. Cấu trúc Component
Mọi trang và component phải tuân thủ phân tách:
1.  `<VideoBackground/>` hoặc canvas nền tối nằm dưới cùng.
2.  `<NavBar/>` chứa Floating Pill layout và nút Languages toggle.
3.  `<HeroSearchInput/>` chứa khung chatbox textarea tự động co giãn và nút gửi.
4.  `<Footer/>` chứa thông tin bản quyền và link được bản địa hóa động theo ngôn ngữ đã chọn.
