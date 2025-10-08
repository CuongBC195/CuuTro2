# 🚨 API Hệ thống Cứu trợ Thiên tai

API hoàn chỉnh cho hệ thống hỗ trợ cứu trợ thiên tai tại Việt Nam. Được thiết kế để kết nối người dân cần cứu trợ với các đội cứu hộ một cách nhanh chóng và hiệu quả.

## 🎯 Tính năng chính

### 👥 Dành cho người cần cứu trợ:
- ✅ Form yêu cầu cứu trợ đơn giản, dễ sử dụng trên mobile
- 📍 Định vị GPS tự động với tọa độ chính xác
- 🚨 Phân loại mức độ khẩn cấp (CRITICAL, HIGH, MEDIUM, LOW)
- 📊 Thông tin chi tiết về số người và nhu cầu cứu trợ
- 📱 Upload ảnh tình hình thực tế
- ☎️ Hệ thống liên hệ với số dự phòng

### 🚁 Dành cho đội cứu trợ:
- 🗺️ Bản đồ tương tác real-time với GeoJSON
- 📋 Danh sách yêu cầu cứu trợ có bộ lọc thông minh
- 🎯 Hệ thống "Nhận hỗ trợ" tránh trùng lặp
- 📈 Thống kê và báo cáo hiệu quả
- 🔍 Tìm kiếm theo vị trí địa lý
- ⚡ Cập nhật trạng thái real-time

## 🚀 Cài đặt và Chạy

### Yêu cầu hệ thống:
- Node.js 16+ 
- MongoDB Atlas account
- npm hoặc yarn

### Bước 1: Clone và cài đặt
```bash
git clone <repository-url>
cd CuuTro
npm install
```

### Bước 2: Cấu hình môi trường
Copy file `.env` và cập nhật các giá trị:
```bash
cp .env.example .env
```

### Bước 3: Chạy ứng dụng
```bash
# Development mode
npm run dev

# Production mode
npm start
```

Server sẽ chạy tại: `http://localhost:3000`

## 📚 API Documentation

Khi server đã chạy, truy cập các URL sau:

- **API Documentation**: http://localhost:3000/api-docs
- **Health Check**: http://localhost:3000/api/health
- **Root Info**: http://localhost:3000/

## 🛠️ Các API Endpoints chính

### 📍 Rescue Requests (Yêu cầu cứu trợ)
```
POST   /api/rescue-requests          # Tạo yêu cầu cứu trợ mới
GET    /api/rescue-requests          # Lấy danh sách yêu cầu
GET    /api/rescue-requests/:id      # Lấy chi tiết yêu cầu
PUT    /api/rescue-requests/:id      # Cập nhật yêu cầu
DELETE /api/rescue-requests/:id      # Xóa yêu cầu
GET    /api/rescue-requests/nearby   # Tìm yêu cầu gần vị trí
GET    /api/rescue-requests/stats    # Thống kê tổng quan
```

### 👤 Users (Người dùng)
```
POST   /api/users                    # Đăng ký người dùng
GET    /api/users/:id               # Thông tin người dùng
PUT    /api/users/:id               # Cập nhật thông tin
POST   /api/users/verify-otp        # Xác thực OTP
```

### 🚁 Teams (Đội cứu trợ)
```
POST   /api/teams                   # Đăng ký đội cứu trợ
GET    /api/teams                   # Danh sách đội cứu trợ
GET    /api/teams/:id              # Chi tiết đội cứu trợ
PUT    /api/teams/:id              # Cập nhật thông tin đội
GET    /api/teams/nearby           # Tìm đội gần vị trí
POST   /api/teams/:id/assign       # Nhận nhiệm vụ cứu trợ
```

## 🗄️ Cấu trúc Database

### RescueRequest (Yêu cầu cứu trợ)
- Thông tin vị trí với GeoJSON
- Mức độ khẩn cấp và ưu tiên tự động
- Số lượng người cần cứu trợ (phân loại)
- Nhu cầu cụ thể (di tản, y tế, lương thực...)
- Trạng thái xử lý và đội được phân công

### User (Người dùng)
- Xác thực qua số điện thoại + OTP
- Phân quyền: VICTIM, RESCUER, ADMIN
- Thông tin liên hệ khẩn cấp

### RescueTeam (Đội cứu trợ)
- Loại đội: Chính phủ, NGO, Tình nguyện...
- Năng lực: Số thành viên, phương tiện, trang thiết bị
- Chuyên môn: Cứu hộ nước, y tế, di tản...
- Trạng thái và xác thực

## 🔧 Tính năng kỹ thuật

### Bảo mật
- Rate limiting để chống spam
- CORS configured cho production
- Validation dữ liệu đầu vào với Joi
- Helmet.js cho security headers

### Performance  
- MongoDB indexes cho truy vấn nhanh
- Geospatial queries cho tìm kiếm vị trí
- Pagination cho danh sách lớn
- File upload với size limits

### Monitoring
- Health check endpoint
- Error logging và handling
- Request logging với Morgan

## 📦 Upload Files

Hỗ trợ upload ảnh tình hình:
- Formats: JPG, JPEG, PNG, GIF
- Max size: 5MB per file
- Max files: 5 files per request
- Storage: Local filesystem (/uploads)

Example:
```bash
curl -X POST http://localhost:3000/api/rescue-requests \
  -F "images=@photo1.jpg" \
  -F "images=@photo2.jpg" \
  -F "data={...json_data...}"
```

## 🧪 Testing

File `test-api.md` chứa các example curl commands để test tất cả endpoints.

## 🔄 Scripts NPM

- `npm start`: Chạy production server
- `npm run dev`: Development với nodemon hot-reload
- `npm test`: Chạy test suite (chưa implement)

## 📁 Cấu trúc Project

```
src/
├── config/          # Database & Swagger config
├── controllers/     # Business logic
├── middleware/      # Validation, upload, auth
├── models/          # Mongoose schemas
├── routes/          # API routes
└── server.js        # Entry point

uploads/             # Uploaded images
test-api.md         # API testing examples
```

## 🌟 Roadmap

### Phase 1 (MVP - ✅ Completed):
- [x] API cơ bản cho tạo và quản lý yêu cầu cứu trợ
- [x] Hệ thống đội cứu trợ và phân công
- [x] Upload ảnh và validation
- [x] Documentation và testing

### Phase 2 (Next):
- [ ] WebSocket cho real-time updates
- [ ] SMS/OTP integration
- [ ] Admin dashboard
- [ ] Mobile push notifications
- [ ] Advanced analytics

### Phase 3 (Future):
- [ ] AI-powered priority scoring
- [ ] Integration với weather APIs
- [ ] Multi-language support
- [ ] Mobile app development

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

## 📞 Support

- **API Documentation**: http://localhost:3000/api-docs
- **Issues**: Create GitHub issue
- **Email**: cuong@example.com

---

**🚨 Hệ thống này được thiết kế để hỗ trợ trong các tình huống khẩn cấp. Đảm bảo server luôn ổn định và có backup plan!**