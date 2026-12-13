# 506 trắc nghiệm PPLT TDTU 501042

**[Vào ôn thi ngay](https://nguyenminhhieu19nht.github.io/506-trac-nghiem-pplt-tdtu-501042/)** · [Tải ZIP ngoại tuyến](https://nguyenminhhieu19nht.github.io/506-trac-nghiem-pplt-tdtu-501042/PPLT-506.zip) · [Hướng dẫn có hình](docs/huong-dan.md) · [English](docs/README.en.md)

Ứng dụng ôn tập **Phương pháp lập trình (C)** của Trường Đại học Tôn Đức Thắng — mã học phần **501042**. Do **Nguyễn Minh Hiếu – Hệ thống Thông tin** biên soạn với sự đồng hành của **Astra 6.3 High**.

Gửi các bạn khóa sau, nếu chỉ còn một buổi để ôn, hãy bắt đầu với **Ôn nhanh 20 câu**. Khi gặp đoạn C khó, thử ghi kết quả ra giấy rồi dùng **Chạy C** để tìm dòng đầu tiên mà máy chạy khác với dự đoán của bạn.

## Mở ứng dụng

- **Trực tuyến** — Mở [trang ôn thi](https://nguyenminhhieu19nht.github.io/506-trac-nghiem-pplt-tdtu-501042/) bằng điện thoại hoặc máy tính. Không cần tài khoản. GitHub Pages phục vụ trang ngay cả khi máy của người biên soạn đã tắt.
- **Ngoại tuyến** — [Tải PPLT-506.zip](https://nguyenminhhieu19nht.github.io/506-trac-nghiem-pplt-tdtu-501042/PPLT-506.zip), giải nén đầy đủ, rồi mở `PPLT.html` bằng Chrome hoặc Edge. Giữ nguyên ba PDF trong cùng thư mục để dùng các liên kết tài liệu bên trong.
- **Chỉ đọc PDF** — [Ôn nhanh · 4 trang](OnThi/OnNhanh.pdf) · [Báo cáo 506 câu · 185 trang](OnThi/BaoCao-506.pdf) · [Đối chiếu · 43 trang](OnThi/DoiChieu.pdf).

## Có gì trong ứng dụng?

- **506 câu hỏi** từ 9 tệp bài tập, kèm đề cương 10 chủ đề. Mỗi câu giữ số câu, trang nguồn, đoạn mã và thứ tự phương án. Những câu trùng số được phân biệt theo vị trí trong tài liệu.
- **Chọn đáp án là xem kết quả ngay:** lời giải, ví dụ gần gũi, đáp án có đánh dấu trong tài liệu và ghi chú riêng khi cần đối chiếu. Tiến độ, dấu trang và câu trả lời được lưu trong trình duyệt.
- **Luyện đúng mục tiêu:** bộ ôn nhanh 20 câu, trộn câu trọng tâm, làm theo từng tệp, lọc 5 mức độ và luyện lại câu sai. 44 câu tự tính có lựa chọn bổ sung để người học có thể tự kiểm tra.
- **Trình chạy C/WebAssembly** — Nhập dữ liệu cho `scanf`, sửa mã và chạy chương trình ngay trong trình duyệt. Trình biên dịch nằm trong bản HTML và dùng hệ thống tệp ảo.
- **Giải thích compiler có thể bật hoặc tắt:** chọn **Nhẹ**, **Bình thường** hoặc **Cao**; xem chú thích từng dòng, trạng thái biến, kết quả từng lần in và điều kiện lặp. Dùng mục **Từng bước**, thanh trượt, hoặc nhấn vào phần kết quả để lần tới lệnh tương ứng.
- **Cửa sổ compiler nổi:** kéo để di chuyển; kéo góc dưới phải để đổi cỡ; thu nhỏ, phóng to hoặc đóng bằng ×. Dùng tốt trên điện thoại lẫn máy tính.
- **Chế độ sáng/tối**, điều hướng thân thiện với màn hình cảm ứng và phím tắt khi có bàn phím.

## Cách ôn đề xuất

1. Xem **OnNhanh.pdf** để rà lại quy tắc trước.
2. Làm 20 câu trọng tâm rồi đọc ngay phần giải thích cho từng câu sai.
3. Ưu tiên **cấu trúc điều khiển/vòng lặp** và **con trỏ/mảng một chiều**. Đây là các phần đề cương học phần đánh dấu trọng tâm Cao.
4. Đọc code bằng cách lần lượt ghi giá trị biến trước lượt, điều kiện, lệnh chạy, bước cập nhật và kết quả in.
5. Lọc theo tệp hoặc mức trong **Báo cáo**, rồi dùng **DoiChieu.pdf** để rà trường hợp đề lỗi hay đáp án nguồn khác kết luận theo C chuẩn.

Mức *Có thể bỏ qua / Thấp / Trung bình / Cao / Đáng lưu tâm* là gợi ý ưu tiên khi ôn trong thời gian ngắn, không phải dự đoán chính xác nội dung kỳ thi.

## Quy ước đáp án và giới hạn của trình chạy

- Thứ tự đánh giá dựa trên C17. Các lời giải nêu rõ giả định hệ thống khi câu hỏi phụ thuộc kích thước kiểu, mã ASCII, `conio.h` hoặc hành vi khác môi trường.
- `X` là lựa chọn bổ sung cho câu thiếu dữ kiện, không có lựa chọn đúng hoàn toàn, hoặc có hành vi không xác định mà phương án gốc bỏ sót. Một số câu có nhiều đáp án hợp lý được chấm nhận nhiều lựa chọn.
- Bộ giải thích cú pháp không phải trình phân tích luồng thực thi hoàn chỉnh. Dấu vết chạy là quan sát trên **một lần chạy cụ thể**: mã theo dõi chạy trên bản sao, và chỉ hiện khi đầu ra cùng mã thoát trùng với lần chạy gốc. Một số biểu thức, macro, cấu trúc lạ hoặc cách dùng bộ nhớ có thể không được theo dõi. Bản phân tích ghi tối đa 800 sự kiện và tự dừng chương trình sau 5 giây.
- Chú thích cú pháp có thể xuất hiện cho nhánh không chạy. Dấu vết động chỉ bao gồm các thao tác được nhận diện. Không dùng kết quả chạy để suy ra rằng hành vi không xác định là an toàn hoặc đúng chuẩn.
- Tài liệu nguồn có các nhãn cũ, lỗi chữ và cách đánh số trùng nhau. Trang **Đối chiếu** tách riêng những trường hợp kết luận cần điều kiện hoặc khác đáp án nguồn.

## Nội dung các tệp

| Tệp | Dùng để |
|---|---|
| `index.html` | Trang đích cho GitHub Pages. |
| `OnThi/PPLT.html` | Bản HTML độc lập, có thể mở offline. |
| `PPLT-506.zip` | Ứng dụng offline, 3 PDF và hướng dẫn. |
| `OnThi/OnNhanh.pdf` | Tài liệu ôn cấp tốc, 4 trang. |
| `OnThi/BaoCao-506.pdf` | Phân tích 506 câu, lời giải, ví dụ và mức ưu tiên. |
| `OnThi/DoiChieu.pdf` | 43 trang đối chiếu 112 câu cần xem lại. |
| `src/ready.json` | Bộ dữ liệu đã biên tập cho ứng dụng; gồm 506 câu, lựa chọn, lời giải và ví dụ. |
| `src/` | Mã tạo ứng dụng, biên dịch WebAssembly, phân tích cú pháp, kiểm định và dàn PDF. |

## Kiểm tra và cập nhật

Tài liệu được tạo từ gói bài tập do người biên soạn cung cấp. `src/check_calculations.py` kiểm định riêng 44 câu tự tính mà không thực thi mã không tin cậy từ đề; kết quả lần rà soát: **44 câu, 0 lỗi phép tính**. Bản web được thử trên Chrome ở kích thước desktop, điện thoại và chế độ offline.

[Hướng dẫn tạo lại web, PDF và ZIP](docs/huong-dan.md#tao-ban-moi) dành cho các bạn muốn cập nhật nội dung. Bản ZIP kèm [hướng dẫn đọc nhanh](src/guide.txt). Khi phát hiện câu cần sửa, hãy [gửi góp ý](https://github.com/nguyenminhhieu19nht/506-trac-nghiem-pplt-tdtu-501042/issues) kèm tên bộ đề, số câu, trang và lý do.

Ứng dụng dùng [Framework7](https://github.com/framework7io/framework7), [Framework7 Icons](https://github.com/framework7io/framework7-icons), [fflate](https://github.com/101arrowz/fflate), [browser_wasi_shim](https://github.com/bjorn3/browser_wasi_shim), [XCC](https://github.com/tyfkda/xcc) và [Lezer C++](https://github.com/lezer-parser/cpp). Xem **Báo cáo → Công nghệ và giấy phép** và [ghi chú bản quyền](LICENSE.txt).

**Chúc các bạn ôn tập hiệu quả, bình tĩnh đọc từng dòng code và may mắn trong kỳ thi!**

*Nguyễn Minh Hiếu – Hệ thống Thông tin · Astra 6.3 High hân hạnh đồng hành cùng chương trình.*
