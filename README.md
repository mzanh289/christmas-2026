# Merry Christmas — Our Little Story

Website Giáng sinh dành riêng cho hai người. Tự nạp 25 ảnh JPG từ `assets/images/` vào các tấm thiệp đóng quanh cây thông và trong bộ sưu tập; mỗi thiệp mở ảnh gốc cùng lời nhắn riêng được biên tập trong `src/App.jsx`. Cây thông SVG có đèn, quả châu và ngôi sao tương tác.

Playlist dùng toàn bộ 4 MP3 có sẵn trong `assets/mp3/`, phát bằng HTML5 Audio. Thứ tự playlist và các tệp nhạc người dùng thêm được lưu cục bộ trong IndexedDB của trình duyệt này; chưa có dịch vụ backend để đồng bộ hay chia sẻ qua thiết bị khác.

## Chạy local

```sh
npm install
npm run dev
```

## Build production

```sh
npm run build
```
