const mongoose = require('mongoose');

/**
 * @swagger
 * components:
 *   schemas:
 *     RescueTeam:
 *       type: object
 *       required:
 *         - name
 *         - type
 *         - contactPhone
 *         - coverage
 *       properties:
 *         id:
 *           type: string
 *           description: Auto-generated ID
 *         name:
 *           type: string
 *           description: Tên đội cứu trợ
 *         type:
 *           type: string
 *           enum: [GOVERNMENT, NGO, VOLUNTEER, MEDICAL, FIREFIGHTER]
 *           description: Loại đội cứu trợ
 *         contactPhone:
 *           type: string
 *           description: Số điện thoại liên hệ
 *         contactEmail:
 *           type: string
 *           description: Email liên hệ
 *         coverage:
 *           type: object
 *           properties:
 *             provinces:
 *               type: array
 *               items:
 *                 type: string
 *             districts:
 *               type: array
 *               items:
 *                 type: string
 *             radius:
 *               type: number
 *               description: Bán kính hoạt động (km)
 *         capabilities:
 *           type: array
 *           items:
 *             type: string
 *             enum: [EVACUATION, MEDICAL, FOOD_DISTRIBUTION, WATER_SUPPLY, SEARCH_RESCUE, LOGISTICS]
 *         resources:
 *           type: object
 *           properties:
 *             vehicles:
 *               type: number
 *             boats:
 *               type: number
 *             personnel:
 *               type: number
 *             medicalEquipment:
 *               type: boolean
 *         status:
 *           type: string
 *           enum: [ACTIVE, BUSY, OFFLINE]
 *           default: ACTIVE
 *         isVerified:
 *           type: boolean
 *           description: Đã được xác thực bởi admin
 *         currentLocation:
 *           type: object
 *           properties:
 *             type:
 *               type: string
 *               enum: [Point]
 *             coordinates:
 *               type: array
 *               items:
 *                 type: number
 *         assignedRequests:
 *           type: array
 *           items:
 *             type: string
 *           description: Danh sách ID các yêu cầu đang xử lý
 *         completedRequests:
 *           type: number
 *           description: Số yêu cầu đã hoàn thành
 *         rating:
 *           type: number
 *           minimum: 1
 *           maximum: 5
 *           description: Đánh giá trung bình
 *         createdAt:
 *           type: string
 *           format: date-time
 */

const rescueTeamSchema = new mongoose.Schema({
    // Thông tin cơ bản
    name: {
        type: String,
        required: [true, 'Team name is required'],
        trim: true,
        maxlength: [100, 'Team name cannot exceed 100 characters']
    },

    // Loại đội cứu trợ
    type: {
        type: String,
        enum: {
            values: ['GOVERNMENT', 'NGO', 'VOLUNTEER', 'MEDICAL', 'FIREFIGHTER'],
            message: 'Invalid team type'
        },
        required: [true, 'Team type is required']
    },

    // Thông tin liên hệ
    contactPhone: {
        type: String,
        required: [true, 'Contact phone is required'],
        validate: {
            validator: function(phone) {
                return /^(\+84|0)[1-9][0-9]{8,9}$/.test(phone);
            },
            message: 'Invalid Vietnamese phone number format'
        }
    },

    contactEmail: {
        type: String,
        validate: {
            validator: function(email) {
                if (!email) return true;
                return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
            },
            message: 'Invalid email format'
        }
    },

    // Khu vực hoạt động
    coverage: {
        provinces: [{
            type: String,
            trim: true
        }],
        districts: [{
            type: String,
            trim: true
        }],
        radius: {
            type: Number,
            min: [1, 'Coverage radius must be at least 1 km'],
            max: [500, 'Coverage radius cannot exceed 500 km'],
            default: 50
        }
    },

    // Khả năng/chuyên môn
    capabilities: [{
        type: String,
        enum: {
            values: ['EVACUATION', 'MEDICAL', 'FOOD_DISTRIBUTION', 'WATER_SUPPLY', 'SEARCH_RESCUE', 'LOGISTICS'],
            message: 'Invalid capability'
        }
    }],

    // Tài nguyên
    resources: {
        vehicles: {
            type: Number,
            min: [0, 'Vehicles count cannot be negative'],
            default: 0
        },
        boats: {
            type: Number,
            min: [0, 'Boats count cannot be negative'],
            default: 0
        },
        personnel: {
            type: Number,
            min: [1, 'Personnel count must be at least 1'],
            required: [true, 'Personnel count is required']
        },
        medicalEquipment: {
            type: Boolean,
            default: false
        }
    },

    // Trạng thái hiện tại
    status: {
        type: String,
        enum: {
            values: ['ACTIVE', 'BUSY', 'OFFLINE'],
            message: 'Invalid status'
        },
        default: 'ACTIVE'
    },

    // Xác thực
    isVerified: {
        type: Boolean,
        default: false
    },

    verifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },

    verifiedAt: {
        type: Date
    },

    // Vị trí hiện tại
    currentLocation: {
        type: {
            type: String,
            enum: ['Point'],
            default: 'Point'
        },
        coordinates: {
            type: [Number], // [longitude, latitude]
            validate: {
                validator: function(coordinates) {
                    if (!coordinates || coordinates.length === 0) return true;
                    return coordinates.length === 2 && 
                           coordinates[0] >= -180 && coordinates[0] <= 180 && 
                           coordinates[1] >= -90 && coordinates[1] <= 90;
                },
                message: 'Invalid coordinates format'
            }
        }
    },

    // Quản lý yêu cầu
    assignedRequests: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'RescueRequest'
    }],

    completedRequests: {
        type: Number,
        min: [0, 'Completed requests cannot be negative'],
        default: 0
    },

    // Đánh giá
    rating: {
        type: Number,
        min: [1, 'Rating must be at least 1'],
        max: [5, 'Rating cannot exceed 5'],
        default: 5
    },

    totalRatings: {
        type: Number,
        default: 0
    },

    ratingSum: {
        type: Number,
        default: 0
    },

    // Mô tả
    description: {
        type: String,
        trim: true,
        maxlength: [500, 'Description cannot exceed 500 characters']
    },

    // Thành viên
    members: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        role: {
            type: String,
            enum: ['LEADER', 'MEMBER', 'SPECIALIST'],
            default: 'MEMBER'
        },
        joinedAt: {
            type: Date,
            default: Date.now
        }
    }],

    // Thống kê hoạt động
    statistics: {
        responseTime: {
            type: Number, // average response time in minutes
            default: 0
        },
        successRate: {
            type: Number, // percentage
            min: 0,
            max: 100,
            default: 100
        }
    }

}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Index
rescueTeamSchema.index({ currentLocation: '2dsphere' });
rescueTeamSchema.index({ type: 1, status: 1, isVerified: 1 });
rescueTeamSchema.index({ 'coverage.provinces': 1, 'coverage.districts': 1 });
rescueTeamSchema.index({ capabilities: 1 });

// Virtual để tính số yêu cầu đang xử lý
rescueTeamSchema.virtual('activeRequestsCount').get(function() {
    return this.assignedRequests ? this.assignedRequests.length : 0;
});

// Virtual để tính khả năng sẵn sàng
rescueTeamSchema.virtual('availability').get(function() {
    if (this.status === 'OFFLINE') return 0;
    if (this.status === 'BUSY') return 25;
    
    const maxCapacity = this.resources.personnel * 2; // Giả định mỗi người có thể xử lý 2 yêu cầu
    const currentLoad = this.activeRequestsCount;
    
    return Math.max(0, Math.min(100, ((maxCapacity - currentLoad) / maxCapacity) * 100));
});

// Method để cập nhật rating
rescueTeamSchema.methods.updateRating = function(newRating) {
    this.totalRatings += 1;
    this.ratingSum += newRating;
    this.rating = this.ratingSum / this.totalRatings;
    return this.rating;
};

// Method để kiểm tra khả năng xử lý yêu cầu
rescueTeamSchema.methods.canHandle = function(rescueRequest) {
    // Kiểm tra trạng thái
    if (this.status === 'OFFLINE' || !this.isVerified) {
        return false;
    }
    
    // Kiểm tra khả năng chuyên môn
    const hasRequiredCapability = rescueRequest.needs.some(need => {
        const capabilityMap = {
            'EVACUATION': 'EVACUATION',
            'MEDICAL': 'MEDICAL',
            'FOOD': 'FOOD_DISTRIBUTION',
            'WATER': 'WATER_SUPPLY'
        };
        return this.capabilities.includes(capabilityMap[need]);
    });
    
    if (!hasRequiredCapability) {
        return false;
    }
    
    // Kiểm tra khu vực hoạt động
    const inCoverage = this.coverage.provinces.includes(rescueRequest.location.province) ||
                      this.coverage.districts.includes(rescueRequest.location.district);
    
    return inCoverage;
};

// Method để tính khoảng cách đến yêu cầu cứu trợ
rescueTeamSchema.methods.distanceTo = function(rescueRequest) {
    if (!this.currentLocation || !this.currentLocation.coordinates || 
        !rescueRequest.location || !rescueRequest.location.coordinates) {
        return Infinity;
    }
    
    // Haversine formula for distance calculation
    const R = 6371; // Earth's radius in km
    const lat1 = this.currentLocation.coordinates[1] * Math.PI / 180;
    const lat2 = rescueRequest.location.coordinates[1] * Math.PI / 180;
    const deltaLat = (rescueRequest.location.coordinates[1] - this.currentLocation.coordinates[1]) * Math.PI / 180;
    const deltaLng = (rescueRequest.location.coordinates[0] - this.currentLocation.coordinates[0]) * Math.PI / 180;
    
    const a = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
              Math.cos(lat1) * Math.cos(lat2) *
              Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    
    return R * c; // Distance in km
};

// Static method để tìm đội phù hợp
rescueTeamSchema.statics.findSuitableTeams = function(rescueRequest, maxDistance = 50) {
    return this.find({
        status: { $in: ['ACTIVE', 'BUSY'] },
        isVerified: true,
        $or: [
            { 'coverage.provinces': rescueRequest.location.province },
            { 'coverage.districts': rescueRequest.location.district }
        ],
        capabilities: { $in: rescueRequest.needs }
    }).sort({ rating: -1, completedRequests: -1 });
};

// Static method để lấy thống kê
rescueTeamSchema.statics.getStatistics = function() {
    return this.aggregate([
        {
            $group: {
                _id: '$type',
                count: { $sum: 1 },
                avgRating: { $avg: '$rating' },
                totalCompleted: { $sum: '$completedRequests' }
            }
        }
    ]);
};

module.exports = mongoose.model('RescueTeam', rescueTeamSchema);