# 540 C practice questions for TDTU 501042

**[Start studying](https://nguyenminhhieu19nht.github.io/506-trac-nghiem-pplt-tdtu-501042/)** · [Download the offline ZIP](https://nguyenminhhieu19nht.github.io/506-trac-nghiem-pplt-tdtu-501042/PPLT-506.zip) · [Tiếng Việt](../README.md)

Nguyễn Minh Hiếu – Information Systems prepared this Vietnamese study app for the Programming Methodology course at Ton Duc Thang University with support from Astra 6.3 High. GitHub Pages hosts the app independently of the author's computer. No account is required.

## Study online or offline

Open the site on a phone or computer. To work offline, extract the entire ZIP and open `PPLT.html` in Chrome or Edge. Keep the three PDFs beside the HTML file. Both quizzes and the C runner work offline. Answers, bookmarks and progress stay in the current browser. The offline and online copies may have separate progress.

1. Read the [four-page quick review](../OnThi/OnNhanh.pdf). Start with **Ôn nhanh 20 câu** and select an answer to see feedback and an everyday example. Bookmark questions to revisit.
2. Focus first on control flow, loops, pointers and one-dimensional arrays. Predict the output on paper before running code. Track the starting value, condition, body, update and output for each iteration.
3. Open **Bộ đề** to search for `scanf`, shuffle priority questions, practice by source or retry mistakes. The five priorities range from skippable to worth special attention. They guide revision time and do not predict exam questions.
4. Open **Báo cáo** to review progress and compare answers. See the [214-page report](../OnThi/BaoCao-506.pdf) for all questions, choices, examples, priorities and solutions. The [53-page review](../OnThi/DoiChieu.pdf) covers the 127 questions that need extra context. The interface supports light and dark themes, touch and keyboard shortcuts.

## Practice the 34 additions

Choose **Bộ đề → Ôn 193 câu ưu tiên** for 74 questions worth special attention followed by 119 high-priority questions across the two supplemental PDFs. Retrying mistakes clears those incorrect selections. Resetting a set after confirmation clears its answers in all lists. Bookmarks remain available.

Choose **Bộ đề → Luyện 34 câu mới**. PDF 01 has 30 questions across ten topics with a suggested time of 45 minutes. PDF 02 shares 257 questions and their progress with the original sets. Its solutions to exercises 12–15 in section 6 treat 12 as a sixth array element. In the original, 12 was the question number. Compare `11-12` through `11-15` against the five-element exercises `5-12` through `5-15`. The repository, ZIP and report retain `506` in their names to preserve shared links.

Search **Báo cáo** by ID. `10-3` explains the change to `f()` in C23. `10-11` limits the demo to six iterations. `10-12` assumes eight-byte pointers, while the WebAssembly demo uses four. `10-14` corrects the precedence of postfix increment. `10-19` accepts X because pointer addition goes beyond the first row. Its demo uses valid row and column indices. `10-23` uses a writable array in the demo to avoid modifying a string literal.

## Try the C runner

[Open the worked example for Final 13](https://nguyenminhhieu19nht.github.io/506-trac-nghiem-pplt-tdtu-501042/OnThi/PPLT.html#7-13). When `i` is 1, `i++ == 1` succeeds and `i` becomes 2. `break` skips the print. The next `do` iteration resets only `j`. The inner loop prints 3 and 4 before the outer condition is tested again.

Each solution has an expandable walkthrough. Supported snippets show observed steps. Theory and ambiguous cases use a reasoning table based on the explanation. For your own code, enable **Giải thích**, run it and choose **Chạy tay**. Tap a step number to inspect the line. Run again after editing. Complex tests may show only the branch outcome.

Choose **Chạy C** and **Nạp ví dụ**. Enter `5` for `scanf`, enable **Giải thích** and press **Chạy mã**. The program prints `Tong = 15`. In **Chú thích**, click the output to jump to `printf` on line 10. In **Từng bước**, use the slider or the previous and next buttons to see `sum` take the values 1, 3, 6, 10 and 15. Return to **Soạn mã**, change the input to `3` and check that the sum becomes 6. **Chạy thử** opens a snippet from a question.

<img src="guide-screen.png" width="300" alt="Annotated C output"> <img src="step-screen.png" width="300" alt="Step view of the print statement">

Choose **Nhẹ** for a brief description, **Bình thường** for conditions and values, or **Cao** for types, operators and formatting. You can change levels after a run. If explanations were off, enable them and run again. Drag the title bar to move the window or its lower-right corner to resize. Use the title bar buttons to minimize, maximize or close it.

The embedded WebAssembly compiler uses a worker and a virtual file system with a five-second time limit. Some older libraries such as `conio.h` are unavailable. The app shows up to 800 trace events from an instrumented copy only when its output and exit status match the original. Annotations can include branches that never ran. Macros, pointers and complex expressions may leave gaps. A run cannot establish that undefined behavior is safe or portable.

### Understand a compilation error

Paste the [missing semicolon example](huong-dan.md#sua-loi) into **Soạn mã** and run it. Open **Thông báo gốc** to see why XCC flags `printf` on line 4. **Đến dòng 3** places the cursor after `7`, before the comment. Insert `;` there. The app offers **Áp dụng gợi ý** only when a separate trial compilation succeeds without diagnostics. Select **Hoàn tác** immediately to undo the edit or run again to check for `7`. Fix the first problem and retry if there are several. Hints work even with explanations turned off. Some errors only have a message. Successful compilation still requires checking program behavior.

## Answer conventions

The 540 questions come from eleven exercise files with a ten-topic syllabus. Original numbering, pages and option order are preserved. Position distinguishes repeated numbers. The 48 calculation exercises have added options. The explanations use C17 and state assumptions such as type sizes and ASCII. Source markings can differ from the accepted answers. Select any accepted option on questions with multiple valid answers. Choose `X` when information is missing or no original option is fully correct, including some cases of undefined behavior.

## Build and check

Vietnamese maintainer resources: [handoff and file map](BAN-GIAO.md), [release log and hashes](NHAT-KY.md), [reusable quiz project handbook with the full bank](CAM-NANG-WEB-TRAC-NGHIEM.md). After editing the bank, run `python -X utf8 src/export_handbook.py` after the build to refresh the handbook appendix.

`index.html` opens `OnThi/PPLT.html`. The three PDFs live in `OnThi/`. The root ZIP contains those four files and the [quick guide](../src/guide.txt). Use Python 3.11+, Node.js 20+ and npm from the repository root. The default build reuses existing PDFs.

```bash
npm ci --prefix src
python -X utf8 src/build.py
python -X utf8 src/check_calculations.py
```

Edit `src/raw.json` for questions, `src/course.json` for the syllabus, `src/review.txt`, `src/study.txt` and `src/build.py` for answers, and `src/examplesA.txt` through `src/examplesF.txt` for examples. The build generates `src/ready.json`. For content changes, install Google Chrome and rebuild the PDFs as well.

```bash
python -m pip install playwright pymupdf
python -X utf8 src/build.py --pdf
python -X utf8 src/check_calculations.py
python -X utf8 src/check.py
python -X utf8 src/check_supplement.py
python -X utf8 src/check_walkthrough.py
python -X utf8 src/check_diagnostics.py
python -X utf8 src/check_release.py
```

The supplemental data lives in `src/supplement.json`, explanations in `src/selected.txt` and merge rules in `src/supplement.py`. To regenerate the extracted data with both original PDFs available, install PyMuPDF and run `python -X utf8 src/import_pdfs.py "folder containing both PDFs"` before building.

Check pagination if Segoe UI and Consolas are unavailable. Publish the edited sources, generated data, `OnThi/` outputs and ZIP together. GitHub Pages serves the root of `main`. After deployment run `python -X utf8 src/check_release.py --live` to compare public downloads with the local files and exercise the public app. The calculation checker verified all 48 exercises without running their C snippets. Propose corrections in [pull requests](https://github.com/nguyenminhhieu19nht/506-trac-nghiem-pplt-tdtu-501042/pulls) with the source, page, question number and reasoning.

The app uses Framework7, Framework7 Icons, fflate, browser_wasi_shim, XCC and Lezer C++. See **Báo cáo → Công nghệ và giấy phép** for third-party notices and [LICENSE.txt](../LICENSE.txt) for attribution.

Good luck with your exam! Take your time and trace the code one line at a time.
