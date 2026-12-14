# Nhật ký dự án · PPLT TDTU 501042

## Cập nhật sau buổi thi ngày 14/12/2026

Trong Báo cáo trên web, người học nhấn Nhật ký để mở nội dung và nhấn lại để thu gọn. Nhật ký cũng nằm ở trang 250 của bản PDF tổng hợp lưu riêng trên máy. Nhận xét về độ khó và tỷ lệ câu hỏi thuộc trải nghiệm của lớp tác giả trong học kỳ I năm học 2026–2027. Hai ví dụ Charge và Hold lấy từ các mẫu 02 và 06 ở trang 9 của đề ELIT.

Đã cập nhật dòng ghi công trong ứng dụng, ba PDF và gói ZIP. `src/check_release.py` kiểm tra được đường dẫn mở nhật ký trên màn hình rộng 390 px và đối chiếu đủ 540 câu cùng 127 mục cần xem lại. Bản tổng hợp dùng một phông Times New Roman, chữ đen, đã so nội dung với cả ba PDF.

## Bản phát hành trước khi thêm nhật ký

Mốc chốt ứng dụng: **14/12/2026 · `a93027a167685bb1256c64aed7112c5d76eff11f`**. [Trang học](https://nguyenminhhieu19nht.github.io/506-trac-nghiem-pplt-tdtu-501042/) · [Bản nguồn đúng mốc](https://github.com/nguyenminhhieu19nht/506-trac-nghiem-pplt-tdtu-501042/tree/a93027a) · [Bàn giao](BAN-GIAO.md) · [Quy trình và dữ liệu](CAM-NANG-WEB-TRAC-NGHIEM.md).

Đây là nhật ký kỹ thuật tổng hợp từ lịch sử Git, thông tin bàn giao từ các phiên trước và phép đo của lần phát hành. Thời gian Git tính theo UTC+7, giờ Pages ghi UTC nếu có chữ Z. Các phiên cũ chỉ còn một phần nội dung; không có bản ghi nguyên văn của mọi lệnh, kết quả GCC hay mọi lần dịch vụ gián đoạn. Không dùng kết quả được kể lại để thay cho kiểm định hiện tại.

## 1. Tiến trình, quyết định và nguyên nhân

| Mốc | Việc thực hiện | Bằng chứng hoặc giới hạn |
|---|---|---|
| Chuẩn bị bản nền | Tập hợp bài tập, đáp án trên ảnh/PDF, đề cương; biên tập câu hỏi, ví dụ, mức ôn. Thiết kế học tức thời, lọc, ghi nhớ, bảng giải thích và trình chạy ngoại tuyến. | `raw.json`, `course.json`, `review.txt`, `study.txt`, `examplesA–F`, `build.py`. Nguồn thô cá nhân không phải phụ thuộc build. |
| 00:29 · `bb45b43` | Phát hành 506 câu bằng Pages thay cho địa chỉ phụ thuộc máy cá nhân. HTML độc lập, 3 PDF và ZIP. | Phiên trước ghi 44 bài tự tính, 112 câu đối chiếu, PDF 4/185/43 trang. Đây là số liệu lịch sử. |
| 00:47 · `cb56bb1` | Sửa thụt dòng kiểm thử giao diện. | Git và Pages đều ghi bản này trước đợt công bố 540. |
| 01:27 · bàn giao | Bổ sung hai PDF; kiểm tra câu dễ nhầm, mã C, khóa chấm, nguồn và phân loại. | Phiên trước ghi kiểm chéo 17 đoạn bằng GCC. Không chạy lại GCC trong đợt chốt. Có chạy lại 20 demo của đề 01 trên WebAssembly. |
| 01:51 · bàn giao | Yêu cầu dùng Final 13 làm mẫu cho người mới, giải thích tác dụng phụ kể cả khi điều kiện sai. | Bảng 7 hàng viết riêng, bảng theo dõi động trong Chạy C, suy luận cho lý thuyết. Đã xử lý bố cục tiêu đề trên màn hình hẹp. |
| 02:18 · `80d66da` | Thêm 30 câu và 4 biến thể, ánh xạ đề tổng hợp, bảng chạy tay cho ứng dụng và compiler. | Commit cục bộ chưa có trên `origin/main` khi bắt đầu đợt chốt. |
| 02:36–04:38 · bàn giao | Ưu tiên nguồn mới, bổ sung điều kiện trước khi chọn, bộ ôn 193 câu và gợi ý lỗi Việt hóa. Sửa so sánh dãy số với PDF, xét chú thích cuối dòng và đưa kiểm thử về Soạn mã sau khi chạy. | Nhiều lần gián đoạn dịch vụ. Kiểm thử và một phần mã chưa commit. Không suy ra web đã cập nhật từ việc có file trên ổ đĩa. |
| 11:25 · bàn giao | Báo bản cục bộ đã đạt, còn xuất bản. | Kiểm tra ban đầu: `main` đi trước 1 commit, 13 tệp theo dõi đã đổi, 2 tệp mới `diagnostics.js`, `check_diagnostics.py`. Pages vẫn `cb56bb1`. Không có kế hoạch/todo trong bảng dự án khi kiểm tra. |
| Đợt chốt · `a93027a` | Trích lại 291 lượt, so sánh nền, kiểm tra tệp và chức năng, sửa khôi phục, bổ sung kiểm thử, hướng dẫn trong ZIP và README song ngữ. | Xem mục 2–5. Đổi mô tả kho sang 540. Kho tắt Issues nên liên kết đóng góp chuyển tới Pull requests. Không đổi thiết lập Issues. |
| 05:24:26Z · 12:24:26 UTC+7 | Pages báo `built`, `error.message=null` cho `a93027a`. | Đã kiểm tra HTTPS, chuyển trang, dữ liệu, URL tải, công cụ C, bộ ưu tiên, bảng Final 13 và từng byte các tệp. |
| Bàn giao sau khi xuất bản | Viết cẩm nang độc lập có bản chụp dữ liệu, bộ xuất Markdown, nhật ký và hướng dẫn tiếp quản. | Tài liệu đi sau commit sản phẩm để ghi được SHA thật. Dùng `git log -- docs` để xem lịch sử sau mốc. |

## 2. Đối chiếu nguồn và ngân hàng

Đã gọi trực tiếp `pages`, `selected`, `review` của `src/import_pdfs.py` với hai PDF gốc. So sánh toàn bộ đối tượng trích xuất với `src/supplement.json`: **bằng nhau**. Đây là kiểm tra tái lập dữ liệu và quy tắc trong bộ trích. Một số khóa văn xuôi được chuẩn hóa theo ID, không phải mọi lời giải PDF đều được chép nguyên văn.

| PDF gốc | Trang | Lượt | SHA-256 |
|---|---:|---:|---|
| `01_De_on_tap_30_cau_PPLT_kem_dap_an.pdf` | 18 | 30 | `06ce84882494511e26c800854f08ebea7abdd25f9cc0b2007ca1122c58cdd9a1` |
| `02_Tong_hop_tat_ca_de_review_PPLT_co_dap_an.pdf` | 78 | 261 | `caf457858032518b694b0a5601166a3b821daf7cb22a7cc1f8cd1c497c643c5f` |

So `git show cb56bb1:src/ready.json` với 506 phần tử đầu hiện tại: không đổi `id`, `n`, `f`, `p`, `t`, `o`, `a`, `l`, `example`. Trường thay đổi theo số câu: `review` 257, `note` 257, `sourceText` 106, `method` 106, `k` 101, `ask` 15, `diff` 13, `why` 1 (`7-13`). Không cộng các số này vì cùng câu có thể đổi nhiều trường.

| f · Bộ | Tổng | Đáng lưu tâm | Cao | TB | Thấp | Có thể bỏ qua | Cần xem lại |
|---|---:|---:|---:|---:|---:|---:|---:|
| 0 · Nhập môn | 20 | 1 | 7 | 8 | 0 | 4 | 1 |
| 1 · Vòng lặp | 40 | 14 | 21 | 5 | 0 | 0 | 4 |
| 2 · Hàm và con trỏ | 40 | 10 | 17 | 12 | 1 | 0 | 3 |
| 3 · Mảng | 40 | 12 | 12 | 12 | 4 | 0 | 9 |
| 4 · Chuỗi | 20 | 5 | 8 | 7 | 0 | 0 | 5 |
| 5 · Tìm kiếm và sắp xếp | 21 | 1 | 18 | 2 | 0 | 0 | 4 |
| 6 · Tệp và struct | 40 | 0 | 4 | 21 | 15 | 0 | 6 |
| 7 · Final | 40 | 21 | 15 | 4 | 0 | 0 | 9 |
| 8 · Lý thuyết | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 9 · Studocu | 245 | 20 | 80 | 66 | 28 | 51 | 75 |
| 10 · Đề 01 | 30 | 10 | 17 | 3 | 0 | 0 | 7 |
| 11 · Bốn biến thể đề 02 | 4 | 0 | 4 | 0 | 0 | 0 | 4 |
| **Toàn ngân hàng** | **540** | **94** | **203** | **140** | **48** | **55** | **127** |

Hai PDF tính riêng: 74 + 119 + 74 + 20 + 4 = 291. Trong đó 193 câu thuộc hai mức đầu. Toàn kho có 297 câu thuộc hai mức đầu. Hai số phục vụ hai bộ khác nhau. Đề 02 là 257 ID dùng lại và 4 ID riêng; tổng ngân hàng = 506 + 30 + 4.

- 537 câu có 4 phương án gốc/biên soạn, mỗi nhóm 2/3/5 phương án có 1 câu. Không thấy phương án lặp nguyên chuỗi trong cùng câu. `X` được giao diện bổ sung riêng.
- 485 câu nhận đúng một chữ A–D, 22 câu nhận một trong nhiều chữ, 33 câu chấm X. 48 câu tự tính. 533 câu có `k` hoặc `sourceText`. Bảy câu không có hai trường đó: `5-12` … `5-15`, `9-18`, `9-79`, `9-98` (vẫn có đáp án chấm).
- 413 câu không gắn cờ. 127 câu có cờ: khác đáp án 58, cần điều kiện 41, bổ sung lựa chọn 19, đề mơ hồ 4, biến thể dữ liệu 4, đính chính lời giải 1. Không đồng nhất 127 với số câu nguồn sai.
- 23 trường hợp có quy tắc đối chiếu riêng trong `check_supplement.py`: `1-5 D`, `1-15 A`, `2-17 X`, `2-29 B`, `3-6 X`, `3-8 BD`, `3-34 D`, `3-40 C`, `4-10 C`, `4-16 X`, `5-1 B`, `6-4 CD`, `6-6 BCD`, `6-19 A`, `6-31 ABCD`, `6-39 AD`, `7-13 X`, `7-22 X`, `7-25 X`, `7-26 X`, `7-31 X`, `7-32 A`, `10-19 X`.

## 3. Sự cố thực tế và cách xử lý

1. Danh sách lưu có `old` không tồn tại làm `cur()` trả `undefined`, lỗi đọc `id`, số phần tử `.question` bằng 0. Thay nạp toàn bộ trạng thái bằng `restore()` kiểm từng phần, loại mã không tồn tại/trùng, giữ câu hiện tại theo ID, bỏ lựa chọn ngoài phạm vi và dùng bộ nhanh khi rỗng. Thử lại bằng dữ liệu lỗi lẫn dữ liệu 506 hợp lệ. Đồng bộ `aria-pressed` với dấu trang.
2. Tài liệu ghi 52 trang đối chiếu. PyMuPDF thực đo 53 sau bổ sung giả định. Sửa README Việt/Anh, hướng dẫn ưu tiên, thao tác khôi phục và gợi ý lỗi; kiểm cả 127 khóa in.
3. Mốc giờ của tệp làm ZIP khác giữa các lần dựng. Chuyển sang `ZipInfo` cố định thuộc tính và thứ tự. Tạo clone Git sạch, `npm.cmd ci --prefix src --offline --no-audit --no-fund` từ bộ nhớ đệm npm và `python -X utf8 src/build.py`: `ready.json`, HTML, ZIP trùng byte. Phép thử này **dùng PDF đã commit**. In lại bằng Chrome có thể đổi metadata, phông và phân trang.
4. Chạy bốn bộ Chrome song song: `check_diagnostics.py` gặp `KeyError: verified` và `check_walkthrough.py` có 128 bảng động, `fallback=['0-14']`. Tái hiện một mình ca thiếu `;`: báo dòng 4, đích dòng 3, offset 49, `verified=True`. Chạy tuần tự đạt cả hai. Không khẳng định nguyên nhân duy nhất; không tăng thời gian dừng hay bỏ điều kiện kiểm thử.
5. Kiểm thử mới không tìm được `Kết quả` do biểu tượng nằm trong nút. Chuyển sang tìm theo vai trò button và tên truy cập. Đã kiểm tra ôn lại câu sai, 100% đúng sau khi trả lời lại. Kiểm thử chẩn đoán được mở rộng từ 17 ca trên di động sang chạy đủ 17 ca ở cả hai kích thước.

## 4. Kết quả kiểm tra đợt chốt

Môi trường đo: Windows, Python 3.13.17, Playwright 1.65.3, PyMuPDF 2.2, Chrome 158.0.8127.108, Node 26.15.0, npm 11.21.3. `npm ci` thêm 16 gói; npm cảnh báo về khai báo `allowScripts` của esbuild, quá trình bundle vẫn thành công. Chạy trong Chrome với viewport, không phải thử máy iOS/Android vật lý.

| Lệnh từ thư mục gốc (`python -X utf8` trước tên tệp) | Kết quả cuối |
|---|---|
| `src/build.py --pdf` | 540 câu, 3 PDF, HTML và ZIP tạo thành công. |
| `src/check_calculations.py` | 48 câu, 0 lỗi đối chiếu, 0 cần rà soát theo mô hình. |
| `src/check.py` | Offline 1330×910 và 390×844, đúng/sai, tải lại, tìm `scanf` ra 23, lọc đối chiếu 127, tổng 15, chuyển mã từ đề, lỗi mẫu, hiển thị và giải thích 540 câu. |
| `src/check_supplement.py` | 5 thành viên ZIP trùng byte, dữ liệu nhúng trùng JSON, tiến độ cũ, 291 lượt khóa và ngoại lệ, bộ 193 thứ tự 74/119, 261 ID, 34 đáp án chọn trên UI, tải lại, lọc, 20 demo C. |
| `src/check_walkthrough.py` | `total=540, observed=129, failures=[], fallback=[]`. 411 bảng còn lại gồm bảng biên tập riêng, suy luận và tính tay. Final 13: 7 hàng, `break`, ba lệnh in `1 3 4`, lần so sai `j:2→3`. Kiểm thêm `--x`, tắt giải thích. |
| `src/check_diagnostics.py` | 17 ca × 2 kích thước 390×844 và 1280×900, thêm kịch bản đến dòng, áp dụng, hoàn tác, áp dụng lại và chạy ra `7`. Ở desktop tắt giải thích. |
| `src/check_release.py` | Đúng thứ tự ID và đáp án chấm 540/540 + 127/127 trên PDF. Có ghi công từng trang. Khôi phục, phím, dấu trang, giao diện, ôn sai, kết quả, trộn 30, xem thêm 58 câu chấm khác, thu/phóng/đóng C. |
| `src/check_release.py --live` | Kiểm lại phần trên và tải 7 URL HTTP 200. Khớp byte với tệp địa phương, chuyển trang, ngân hàng khớp, link tài liệu, bộ ưu tiên, liên kết Final 13 không mất bộ đang học, biên dịch mẫu và hiện nút sửa đã xác minh. |

17 nhóm ca: thiếu `stdio.h`, sai `prinft`, thiếu `]`, thiếu biểu thức, trùng định nghĩa, tên chưa khai báo, `break` sai chỗ, chú thích chưa đóng, thiếu đối số, thiếu `main`, `conio.h`, nhiều lỗi, thừa phần tử mảng, gọi biến như hàm, dùng chỉ số trên số nguyên, `return` thiếu giá trị, `===`. Các kết quả cụ thể và điều kiện có nút sửa nằm tại `src/check_diagnostics.py`.

## 5. Dấu vân tay bản công khai

Đọc trực tiếp URL chuẩn, không cần máy chủ cá nhân. Dùng `python -X utf8 src/check_release.py --live` từ đúng checkout để kiểm chứng. Dấu vân tay bên dưới áp dụng cho sản phẩm ở `a93027a`.

| Tệp | Byte | SHA-256 |
|---|---:|---|
| `/` và `index.html` | 592 | `e1694ecd7a3bd9d6cca83a7773b39fa91518435b3fe8415fdf459a67acf33abd` |
| `OnThi/PPLT.html` | 1275680 | `43ded655984cbb816c757ad856a4f5241b95d6de3f68d85a647e31a8d44b836b` |
| `OnThi/OnNhanh.pdf` | 158023 | `ce7183a840eb7d694bcc43a04111c818b728897464bd1191d1ff577babaa9f02` |
| `OnThi/BaoCao-506.pdf` | 4436530 | `23521ca3178df98131dfa8f26a1157ede1c9674dcebc539cf217a5f418012c7c` |
| `OnThi/DoiChieu.pdf` | 1181687 | `7278c35bb666052bed9b4b87b74714dc86d02fad7f26b2d4b8629c2082297f83` |
| `PPLT-506.zip` | 3797975 | `18c9c5fdc8555c151d25f34cd135c7fce7381466825324e3d5132fb86bc57369` |
| `src/ready.json` (đầu ra cục bộ; `Q` đối chiếu qua web) | 420605 | `aa19bb8bb2f657751b590545c187b1616f461fdd0e03d3ecbbf8f4025061488a` |

## 6. Phạm vi và log cho lần tiếp theo

Không có lỗi chặn phát hành còn tái hiện khi chạy tuần tự. Kiểm tra giao diện toàn bộ không đồng nghĩa giải độc lập từng câu lý thuyết hoặc đọc lại mọi trang PDF bằng mắt. Phép tính độc lập bao phủ 48 bài. Kiểm tra khóa nguồn căn cứ dữ liệu trích và các ngoại lệ đã biên tập. Chưa có phép đo riêng cho Safari, Edge, thiết bị thật, trình đọc màn hình hay mọi dạng lỗi C. Dữ liệu tiến độ không có đồng bộ tài khoản. Đây là giới hạn để người sau biết phạm vi, không phải các nhiệm vụ đã cam kết.

Khi nối nhật ký, giữ nguyên mốc cũ. Mỗi lần ghi: ngày/giờ, SHA trước và sau, nguồn đầu vào và quyền sử dụng, ID bị ảnh hưởng, quyết định và căn cứ, chênh số liệu, lệnh/môi trường, thất bại ban đầu và cách tái hiện, kết quả cuối, hash và URL xác minh, phần chưa kiểm, việc cần làm. Không ghi thông tin đăng nhập hoặc dữ liệu học cá nhân.
