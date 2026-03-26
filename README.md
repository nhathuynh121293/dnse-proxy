# DNSE Proxy — Vercel Singapore

CORS proxy cho DNSE REST API, deploy trên Vercel region Singapore (sin1).

## Deploy

### Cách 1: Vercel CLI (nhanh nhất)

```bash
# 1. Cài Vercel CLI
npm i -g vercel

# 2. Vào thư mục project
cd dnse-proxy-vercel

# 3. Deploy
vercel --prod

# Lần đầu sẽ hỏi:
# - Set up and deploy? → Y
# - Which scope? → chọn account của bạn
# - Link to existing project? → N
# - Project name? → dnse-proxy (hoặc tên khác)
# - In which directory is your code located? → ./
# - Override settings? → N
```

### Cách 2: GitHub (tự động deploy khi push)

1. Tạo repo mới trên GitHub, push code lên
2. Vào vercel.com → New Project → Import repo đó
3. Deploy settings giữ mặc định → Deploy

## Test

Sau khi deploy xong, Vercel cho URL dạng:
`https://dnse-proxy-xxxx.vercel.app`

Test: mở browser:
```
https://dnse-proxy-xxxx.vercel.app/api/test/HPG
```

Nếu thấy `"status": 200` hoặc `"status": 401` → proxy kết nối được DNSE ✓
Nếu thấy `"error": "timeout"` → Singapore cũng bị block ✗

## Cập nhật index.html

Sau khi có URL Vercel, sửa `proxyUrl` trong index.html:

```javascript
proxyUrl: 'https://dnse-proxy-xxxx.vercel.app/api',
```
