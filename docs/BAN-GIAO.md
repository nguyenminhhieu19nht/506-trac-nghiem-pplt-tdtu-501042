# Bàn giao PPLT 501042 · bản 540 câu

**Trạng thái ngày 14/12/2026:** đã phát hành và xác minh trên [GitHub Pages](https://nguyenminhhieu19nht.github.io/506-trac-nghiem-pplt-tdtu-501042/). Bản ứng dụng đã kiểm tra: [`a93027a`](https://github.com/nguyenminhhieu19nht/506-trac-nghiem-pplt-tdtu-501042/commit/a93027a167685bb1256c64aed7112c5d76eff11f). Các commit chỉ cập nhật tài liệu sau mốc này có thể có SHA khác. Không còn bước đẩy bản 540 bị treo.

Đọc [nhật ký và kết quả đo](NHAT-KY.md) khi cần kiểm toán, [cẩm nang có dữ liệu mẫu đầy đủ](CAM-NANG-WEB-TRAC-NGHIEM.md) để làm môn mới, [hướng dẫn có ảnh](huong-dan.md) để biết thao tác của sinh viên. Các đường dẫn trong nội dung tính từ thư mục gốc của kho nếu không ghi khác.

## 1. Khởi động từ máy khác

```bash
git clone https://github.com/nguyenminhhieu19nht/506-trac-nghiem-pplt-tdtu-501042.git
cd 506-trac-nghiem-pplt-tdtu-501042
git status -sb
git log -5 --oneline --decorate
```

Nếu đã có checkout, kiểm tra `git remote -v`, `git fetch origin main`, `git status -sb`, `git diff --stat`, `git diff --cached --stat`. Đọc phần chưa commit trước khi thay đổi. Không thay thế thư mục có việc dở bằng bản tải mới. `git pull --ff-only` chỉ khi đang ở đúng nhánh và có thể tiến thẳng. Mọi lệnh Python bên dưới dùng thư mục gốc, bật UTF-8, không dùng `-O` vì có kiểm tra bằng `assert`.

Chỉ học: mở `OnThi/PPLT.html` trực tiếp. Muốn kiểm thử bản đã phát hành, dùng Python 3.11+, Chrome cài sẵn (Playwright dùng `channel='chrome'`), rồi `python -m pip install playwright pymupdf`. Có thể chạy ngay các kiểm thử ở mục 5 trước khi tạo lại tệp. Muốn dựng HTML cần thêm Node 20+ và npm. Trên Windows nếu `npm.ps1` bị chặn, dùng `npm.cmd`.

## 2. Bản đồ tệp và nơi sửa

Ghi công Nguyễn Minh Hiếu - Hệ thống Thông tin trên web, tài liệu và gói ngoại tuyến. Trên web, căn giữa dòng “Môn: Phương pháp Lập trình (C)” ngay dưới tên tác giả. Nhật ký trong `#projectInfo` ở `src/app.html` là mục riêng trong Báo cáo. Luôn hiển thị tiêu đề và mặc định thu gọn nội dung cho đến khi người học nhấn vào tiêu đề. Khi dàn bản PDF tổng hợp để tác giả tự chia sẻ, dùng cùng nội dung ở trang cuối và giữ lưu ý về phạm vi học kỳ.

| Phạm vi | Đọc/sửa | Vai trò và lưu ý |
|---|---|---|
| Web công khai | `index.html`, `.nojekyll` | Chuyển tới `OnThi/PPLT.html`. Pages phục vụ `main:/`. Không đổi tên kho, tệp ZIP, báo cáo, đường dẫn HTML để giữ link cũ. |
| Phạm vi công bố | `.gitignore`, `.gitattributes`, `LICENSE.txt` | Danh sách cho phép ở gốc và `src/`; cần khai báo tệp mới. Ảnh, PDF thô, DOCX cá nhân và thư mục thử nghiệm ngoài danh sách không cần để build. `docs/` có thể được đưa lên công khai. |
| 506 câu nền | `src/raw.json`, `src/review.txt`, `src/study.txt`, `src/examplesA.txt` … `examplesF.txt` | `review.txt` chia theo `@f`; `study.txt` cho nhóm 9. Lời giải gắn theo vị trí, ví dụ theo ID. Đừng sắp xếp lại các dòng đáp án. |
| Nguồn và quy tắc | `src/course.json`, `src/build.py` | Đề cương, tệp, mức, khóa ảnh, đính chính `fixes`, phép tính và lựa chọn bổ sung. Đọc phần ghi đè theo ID nếu sửa tệp văn bản mà web vẫn chấm như cũ. |
| 291 lượt từ hai PDF | `src/import_pdfs.py`, `src/supplement.json`, `src/selected.txt`, `src/supplement.py` | Trích tùy chọn; bản đã trích có trong Git. Ghép 30 + 257 tham chiếu + 4 biến thể. `NOTES`, `ASSUMPTIONS`, `selected`, `variants`, `extend` chịu trách nhiệm biên tập. |
| Ứng dụng | `src/app.html` | Mẫu HTML/CSS, dữ liệu học, `restore`, `quiz`, `library`, `finder`, `refresh`, `report`, `programFor`, `openSolution` và điều khiển cửa sổ. |
| Cửa sổ C | `src/lab.css`, `src/lab.js` | Soạn mã, stdin, trạng thái, worker, ba mức, bốn tab, điều hướng và hoàn tác. |
| Phân tích | `src/runner.js`, `src/instrument.js`, `src/teaching.js`, `src/walkthrough.js`, `src/diagnostics.js` | Chạy gốc, chèn theo dõi vào bản sao, chú thích cú pháp, bảng động/giấy, chẩn đoán lỗi đầu và đề xuất chỉnh sửa. |
| Phụ thuộc | `src/package.json`, `src/package-lock.json`, `src/wcc.zip`, `src/xcc.LICENSE` | Khóa npm, esbuild, Framework7, icons, Lezer, WASI, fflate, bộ dịch XCC. Giữ giấy phép khi đóng gói. |
| Bản in và hướng dẫn | `src/printdocs.py`, `src/guide.txt` | PDF do Chrome in. `guide.txt` vào ZIP dưới tên `DOC-TRUOC.txt`. |
| Sản phẩm sinh tự động | `src/ready.json`, `OnThi/PPLT.html`, `OnThi/*.pdf`, `PPLT-506.zip` | Được phát hành đồng bộ; sửa đầu vào rồi tạo lại. `src/run.min.js`, `node_modules` và ảnh do `check.py` chụp không cần commit. |
| Tài liệu | `README.md`, `docs/README.en.md`, `docs/huong-dan.md`, `docs/guide-screen.png`, `docs/step-screen.png` | Hướng dẫn sản phẩm, số câu, trang, cách sử dụng và hình minh họa. Cập nhật tiếng Việt và tiếng Anh cùng nhau. |

## 3. Luồng dữ liệu cần bảo toàn

1. `build.py` đọc ngân hàng nền và khóa. Ví dụ `BC3 ...` nghĩa là nhận B **hoặc** C, mức 3. Ở các bài tự tính, phần sau dấu `|` cung cấp lựa chọn. `selected.txt` lại dùng `số_câu đáp_án_mức giải_thích|ví_dụ` cho 30 câu đề 01. Đừng dùng chung bộ tách cho hai định dạng.
2. `extend()` ghép nguồn. Vị trí `f=8` dành cho lý thuyết. Mã `2-24` vẫn là `2-24` dù bản gốc in 42. Các câu 20, 91, 97, 99 lặp số trong Studocu được phân biệt theo vị trí. `q.n` không phải khóa duy nhất.
3. `ready.json` là kết quả biên tập. `Q` chứa từng câu, `S` nhãn ngắn, `F` tên tệp, `L` tên mức, `D` nguồn đề cương, `topics` và `outline` trình bày nội dung ôn. `k`/`orig`/`sourceText` ghi nguồn; `a` quyết định chấm. `review` lưu liên kết câu dùng chung ở PDF 02. `ask` đặt điều kiện **trước** lựa chọn, `note` để đối chiếu **sau** khi chọn.
4. `--pdf` in lại từ dữ liệu vừa tạo. `npm run build` trong `src` gói worker. Python nhúng dữ liệu, worker, phông, CSS, giấy phép và công cụ WASM vào mẫu. Mỗi dấu giữ chỗ phải xuất hiện đúng một lần. ZIP chứa đúng 5 tệp ở gốc. Bản dựng thường tái sử dụng ba PDF nên **không đủ khi thay nội dung**.
5. Lưu cục bộ với khóa `pplt:hieu:506:1`: `picks`, `stars`, `list`, `pos`, `title`, `dark`, `explain`, `density`. `restore()` lọc ID, lựa chọn và cấu hình không hợp lệ, giữ phần còn dùng được. Một ID dùng một kết quả qua mọi danh sách. `wrong()` xóa lựa chọn sai để làm lại, `clearSet()` hỏi trước khi xóa cả bộ. Tiến độ không đồng bộ giữa thiết bị, hồ sơ trình duyệt hay các bản mở qua `file:`. Không xóa dữ liệu trang để thử cập nhật trên hồ sơ đang học.
6. Liên kết `OnThi/PPLT.html#7-13` mở lời giải trong Báo cáo, không ghi đè bộ ôn. Tìm `10-19` theo mã, tìm số đơn theo số in. Khi lọc PDF 02, tra số theo `review.n` nếu có. Xóa lọc trước khi kết luận thiếu câu.

## 4. Sửa theo tình huống

**Có góp ý về một câu.** Trích bản hiện tại, đọc nguyên văn, đáp án nguồn, đáp án chấm, giả định và nơi ghi đè. Giải độc lập rồi sửa đầu vào. Kiểm tra lại cả bảng, PDF, demo và các bộ dùng chung. Ví dụ tra cứu:

```bash
python -X utf8 -c "import json; d=json.load(open('src/ready.json',encoding='utf8')); print(next(q for q in d['Q'] if q['id']=='10-19'))"
```

**Có đúng hai PDF cũ và cần trích lại.** Xem tên và SHA-256 trong Nhật ký. Chạy `python -X utf8 src/import_pdfs.py "thư mục chứa cả hai PDF"` rồi `git diff -- src/supplement.json`. Lệnh này ghi đè bản trích; chỉ chạy trên bản làm việc an toàn. Bộ nhập phụ thuộc 18/78 trang, thứ tự cụ thể, có ngoại lệ bằng ID. Không dùng nó để nhập đề khác bố cục.

**Thêm PDF mới.** Tạo bộ nhập và file ánh xạ mới. Giữ 506 câu nền và phép kiểm riêng của hai PDF cũ. Phân biệt cùng câu, cùng đề đổi thứ tự, biến thể dữ liệu và câu thực sự mới. Tính lại `prioritySet`, `additions`, `fullReview`, `groups`, lựa chọn `files`, điều kiện `f>=10`, `getCode()` và nhãn ghi số cố định ở `app.html`. Rà `assert` số lượng trong `supplement.py`, các `check*.py`, `index.html`, tài liệu, ZIP. Tách tập bổ sung mới khỏi tên cũ nếu không cùng phạm vi. Nếu đổi phương án, giữ ý nghĩa của câu đã lưu hoặc có quy tắc chuyển đổi cụ thể.

**Sửa C.** `programFor()` có thể chuẩn hóa nháy, thêm hàm/khai báo, giới hạn lặp hoặc thay thao tác không xác định; phải có ghi chú cho thay đổi nghĩa. `runnable` chỉ liệt kê ví dụ hữu hạn đã xét. `7-13` có bảng riêng. Các câu còn lại dùng `paperSteps` hoặc `reasoning()`. Kiểm tra đầu ra và mã thoát của bản theo dõi so với lần chạy gốc. Không đưa mã người dùng vào lệnh shell. Gợi ý sửa dùng vị trí trong chuỗi gốc, biên dịch thử bản sao, không tự áp dụng.

## 5. Tạo và kiểm định bản phát hành

```bash
npm ci --prefix src
python -m pip install playwright pymupdf
python -X utf8 src/build.py --pdf
python -X utf8 src/check_calculations.py
python -X utf8 src/check.py
python -X utf8 src/check_supplement.py
python -X utf8 src/check_walkthrough.py
python -X utf8 src/check_diagnostics.py
python -X utf8 src/check_release.py
python -X utf8 src/export_handbook.py
git diff --check
git status -sb
```

Chạy lần lượt. Không tải thêm nhiều phiên Chrome kiểm thử cùng lúc. Thời gian xử lý worker có giới hạn; nếu gặp `fallback` hay thiếu `verified`, giữ log, tái hiện riêng trước khi đổi quy tắc. Xem bảng kết quả kỳ vọng trong nhật ký. Chạy `python -X utf8 src/build.py` thay cho `--pdf` khi chỉ sửa giao diện và muốn giữ nguyên bản in. Chỉ sửa Markdown thì không cần tạo lại sản phẩm.

**Công bố:** kiểm tra nhánh và diff, chỉ `git add` những tệp cần phát hành. `git diff --cached --stat`, `git diff --cached --check`, commit, `git push origin main` khi được giao xuất bản. Kiểm tra bằng:

```bash
git rev-parse HEAD
gh api repos/nguyenminhhieu19nht/506-trac-nghiem-pplt-tdtu-501042/pages/builds/latest --jq '{commit,status,error}'
python -X utf8 src/check_release.py --live
```

Chỉ xác nhận khi đúng SHA triển khai, trạng thái `built` và so khớp nội dung. Nếu 200 nhưng sai hash, kiểm tra đúng kho/nhánh, bản được triển khai, bộ nhớ đệm và kết quả dựng trên máy. Không đổi URL để lách phiên bản cũ. Nếu cần quay lui trên nhánh dùng chung, tạo nhánh sửa, `git revert` commit gây lỗi, kiểm tra lại mã nguồn lẫn sản phẩm rồi phát hành commit sửa. Không ép ghi đè lịch sử. Bản trước có thể không hiểu các ID mới trong dữ liệu đã lưu; ưu tiên vá tiến về trước khi có rủi ro mất tiến độ.

## 6. Câu lệnh bàn giao cho AI khác

```text
Bạn đang tiếp quản web ôn PPLT TDTU 501042. Đọc docs/BAN-GIAO.md, docs/NHAT-KY.md,
README.md rồi kiểm tra git status, log và remote thực tế. Mốc web 540 câu: a93027a.
Nhiệm vụ mới: [điền]. Bảo toàn công việc chưa commit, ID, khóa tiến độ, link cũ, ghi công,
nguồn và đáp án chấm riêng. Kiểm tra nguồn mới theo Đáng lưu tâm → Cao → Trung bình
→ Thấp → Có thể bỏ qua. Sửa file đầu vào, tạo lại sản phẩm cần thiết, kiểm thử lần lượt,
ghi rõ điều đã xác minh và phần chưa có bằng chứng. Nếu giao xuất bản, kiểm tra Pages
và so tải công khai bằng check_release.py --live. Cập nhật nhật ký, tài liệu và phụ lục
dữ liệu trước khi bàn giao. Trả lời bằng tiếng Việt, ưu tiên đường dẫn và kết quả đo.
```
