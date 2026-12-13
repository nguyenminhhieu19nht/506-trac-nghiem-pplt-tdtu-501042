# Hướng dẫn ôn PPLT 501042

[Mở ứng dụng](https://nguyenminhhieu19nht.github.io/506-trac-nghiem-pplt-tdtu-501042/) · [English guide](README.en.md#try-the-c-runner) · [Về trang dự án](../README.md)

## Bắt đầu một lượt ôn

1. Mở **Luyện tập** và thử bộ **Ôn nhanh 20 câu**. Chọn đáp án để xem lời giải và ví dụ thực tế. Bấm dấu trang để lưu câu cần xem lại.
2. Mở **Bộ đề** để tìm theo từ khóa như `scanf` hoặc `continue`, lọc mức độ, đổi bộ và làm lại câu sai. Nếu ít thời gian, ưu tiên vòng lặp, con trỏ và mảng một chiều.
3. Trong **Báo cáo**, xem tiến độ và chọn **Cần xem lại** để đối chiếu 112 câu có ghi chú. Với câu mơ hồ, đọc giả định trước khi ghi nhớ đáp án.

Tiến độ được lưu trên trình duyệt đang dùng. Bản ngoại tuyến và bản web có thể lưu riêng. Xóa dữ liệu trang cũng xóa tiến độ trên trình duyệt đó.

## Dò một chương trình C

1. Bấm **Chạy C** rồi **Nạp ví dụ**. Mẫu tính tổng từ 1 đến `n`. Để `5` ở ô dữ liệu vào, bật **Giải thích** và chọn **Chạy mã**.
2. Kết quả là `Tong = 15`. Trong **Chú thích**, bấm vào phần kết quả dưới **Vì sao có kết quả này?** để đến lệnh `printf` ở dòng 10.
3. Chọn **Từng bước**. Kéo thanh trượt về trước để thấy `sum` lần lượt nhận `1`, `3`, `6`, `10`, `15`. Nút **Xem trong mã** đưa bạn về dòng đang xét.
4. Chọn **Soạn mã**, đổi đầu vào thành `3`, dự đoán rồi chạy lại. Khi đó `1 + 2 + 3 = 6`. Thử tiếp với **Chạy thử** cạnh một đoạn mã trong đề.

<img src="guide-screen.png" width="300" alt="Bấm vào kết quả Tong = 15 trong Chú thích"> <img src="step-screen.png" width="300" alt="Từng bước hiển thị lệnh printf ở dòng 10">

Chọn **Nhẹ** để đọc ý chính, **Bình thường** để theo dõi dữ liệu và điều kiện, **Cao** để xem kỹ kiểu, toán tử và định dạng. Có thể đổi mức sau khi chạy. Nếu trước đó đã tắt **Giải thích**, hãy bật lại và chạy mã để ghi các bước.

Kéo tiêu đề để di chuyển, kéo góc dưới phải để đổi cỡ cửa sổ. Các nút trên cùng dùng để thu nhỏ, phóng to và đóng. Chương trình tự dừng sau 5 giây. Một số thư viện cũ như `conio.h` không có trên WebAssembly.

<a id="tao-ban-moi"></a>
## Tạo lại web, PDF và ZIP

Chỉ cần các bước này khi sửa dự án. Dùng Python 3.11 trở lên, Node.js 20 trở lên và npm. Chạy từ thư mục gốc của bản sao GitHub. Lệnh mặc định dùng lại ba PDF có sẵn.

```bash
npm ci --prefix src
python -X utf8 src/build.py
python -X utf8 src/check_calculations.py
```

Khi sửa nội dung, dùng `src/raw.json` cho đề, `src/course.json` cho đề cương, `src/review.txt`, `src/study.txt` và `src/build.py` cho đáp án, `src/examplesA.txt` đến `src/examplesF.txt` cho ví dụ. `src/ready.json` được tạo tự động. Muốn cập nhật cả PDF và kiểm tra trong trình duyệt, cài Google Chrome và các gói npm ở trên rồi chạy các lệnh dưới đây.

```bash
python -m pip install playwright
python -X utf8 src/build.py --pdf
python -X utf8 src/check_calculations.py
python -X utf8 src/check.py
```

Kiểm tra dàn trang khi máy dùng phông chữ khác. Bản gốc dùng Segoe UI và Consolas trên Windows. GitHub Pages phục vụ thư mục gốc của nhánh `main`. Khi cập nhật, đưa cả tệp nguồn đã sửa, `src/ready.json`, các tệp đầu ra trong `OnThi/` và `PPLT-506.zip` lên cùng một phiên bản.
