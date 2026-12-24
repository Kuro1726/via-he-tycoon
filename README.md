# Vỉa Hè Tycoon

Game idle tycoon trên web, không cần cài gì: mở `index.html` là chơi.

- `js/core.js`: số liệu và luật kinh tế (không đụng DOM). Chỉnh giá, thu nhập, nhiệm vụ ở đây.
- `js/scene.js`: vẽ con phố, khách, sự kiện. `js/ui.js`: bảng điều khiển, lưu game, vòng lặp. `js/audio.js`: âm thanh.
- `node tools/sim.js [phút] [khách mời/giây]`: bot chơi thử để xem nhịp game sau khi chỉnh số liệu.
- Thử nhanh: chạy `python -m http.server 8137 --bind 127.0.0.1`, mở console rồi sửa `dbg.S` (ví dụ `dbg.S.cash = 1e9`).

Tiến độ lưu trong localStorage của từng trình duyệt.
