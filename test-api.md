# Test API Endpoints

## 1. Test Root Endpoint
curl http://localhost:3000/

## 2. Test Health Check
curl http://localhost:3000/api/health

## 3. Test Tạo Rescue Request
curl -X POST http://localhost:3000/api/rescue-requests \
  -H "Content-Type: application/json" \
  -d '{
    "location": {
      "coordinates": [105.8542, 21.0285],
      "address": "123 Phố Huế, Hai Bà Trưng",
      "province": "Hà Nội",
      "district": "Hai Bà Trưng",
      "ward": "Phố Huế"
    },
    "urgencyLevel": "HIGH",
    "peopleCount": {
      "adults": 2,
      "children": 1,
      "elderly": 1,
      "disabled": 0
    },
    "floodLevel": "KNEE",
    "needs": ["EVACUATION", "MEDICAL", "FOOD"],
    "description": "Nước ngập đến đầu gối, có người già bệnh tim cần sơ cứu khẩn cấp",
    "contactPhone": "0987654321",
    "emergencyContact": "0123456789"
  }'

## 4. Test Lấy danh sách Rescue Requests
curl http://localhost:3000/api/rescue-requests

## 5. Test Lấy Rescue Requests theo vị trí
curl "http://localhost:3000/api/rescue-requests?lat=21.0285&lng=105.8542&radius=5000"

## 6. Test Tạo User
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "0987654321",
    "name": "Nguyễn Văn A",
    "role": "VICTIM"
  }'

## 7. Test Tạo Rescue Team
curl -X POST http://localhost:3000/api/teams \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Đội Cứu Hộ Hà Nội",
    "teamType": "GOVERNMENT",
    "contactPhone": "0911223344",
    "email": "rescue.hanoi@gov.vn",
    "location": {
      "coordinates": [105.8409, 21.0244],
      "address": "Số 1 Phố Đinh Tiên Hoàng, Hoàn Kiếm",
      "province": "Hà Nội",
      "district": "Hoàn Kiếm"
    },
    "capacity": {
      "members": 10,
      "vehicles": 3,
      "equipment": ["BOAT", "MEDICAL_KIT", "RADIO"],
      "specialties": ["WATER_RESCUE", "MEDICAL_AID"]
    },
    "description": "Đội cứu hộ chuyên nghiệp của thành phố Hà Nội"
  }'

## 8. Test API Documentation
curl http://localhost:3000/api-docs